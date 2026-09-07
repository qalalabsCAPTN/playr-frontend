/**
 * Synchronization Services for Unicommerce (PlayR).
 * Simplified vs StreetPlayR — no orchestration / StreetPlayR-only product helpers.
 */

import { createAdminClient } from '@/lib/supabase/admin';
import { UnicommerceLogger } from './logging';
import { UnicommerceProductService } from './products';
import { UnicommerceInventoryService } from './inventory';
import { UnicommerceOrderService } from './orders';
import { UnicommerceReturnService } from './returns';
import { UnicommerceShipmentService } from './shipments';
import { getUnicommerceConfig } from './config';
import { soapRequest } from './soapClient';
import { filterPlayrUnicommerceItems, isPlayrCatalogMetadata, isPlayrUnicommerceBrand } from './playr-brand';
import { sizeFromSku, variantAttributesFromUniware } from './variant-attributes';
import { mapUnicommerceStatusToInternal } from './webhooks';
import type { NormalizedProduct } from './types';

export class UnicommerceSyncService {
  private productService: UnicommerceProductService;
  private inventoryService: UnicommerceInventoryService;
  private orderService: UnicommerceOrderService;
  private returnService: UnicommerceReturnService;
  private shipmentService: UnicommerceShipmentService;

  constructor() {
    this.productService = new UnicommerceProductService();
    this.inventoryService = new UnicommerceInventoryService();
    this.orderService = new UnicommerceOrderService();
    this.returnService = new UnicommerceReturnService();
    this.shipmentService = new UnicommerceShipmentService();
  }

  async syncProducts(): Promise<{
    success: boolean;
    processed: number;
    errors: number;
    unicommerceReceived: number;
    playrReceived: number;
    skippedOtherBrands: number;
  }> {
    let processed = 0;
    let errors = 0;
    let unicommerceReceived = 0;
    let playrReceived = 0;
    let skippedOtherBrandCount = 0;

    try {
      await UnicommerceLogger.info('sync.products_start', 'Starting PlayR product synchronization job');

      const config = getUnicommerceConfig();
      const admin = createAdminClient();

      let normalizedProducts: NormalizedProduct[] = [];
      const importedParentSlugs = new Set<string>();

      if (config.isDemoMode) {
        await UnicommerceLogger.info(
          'sync.products_demo',
          'DEMO_INVENTORY_MODE=true — skipping live product sync'
        );
        return {
          success: true,
          processed: 0,
          errors: 0,
          unicommerceReceived: 0,
          playrReceived: 0,
          skippedOtherBrands: 0,
        };
      }

      if (config.transportMode === 'SOAP') {
        let start = 0;
        let hasMore = true;
        const allItemTypes: Array<{ skuCode: string; brand?: string; enabled?: boolean }> = [];
        while (hasMore) {
          try {
            const searchRes = await soapRequest<{
              successful: boolean;
              itemTypes: Array<{ skuCode: string; brand?: string; enabled?: boolean }>;
            }>(
              'SearchItemTypesRequest',
              `<ser:SearchItemTypesRequest>
              <ser:SearchOptions>
                <ser:DisplayStart>${start}</ser:DisplayStart>
                <ser:DisplayLength>100</ser:DisplayLength>
              </ser:SearchOptions>
            </ser:SearchItemTypesRequest>`
            );
            if (searchRes.successful && searchRes.itemTypes && searchRes.itemTypes.length > 0) {
              allItemTypes.push(...searchRes.itemTypes);
              start += 100;
              if (searchRes.itemTypes.length < 100) hasMore = false;
            } else {
              hasMore = false;
            }
          } catch (pageErr) {
            errors++;
            await UnicommerceLogger.error(
              'sync.products_page_failed',
              `SearchItemTypes page failed at start=${start}; continuing with ${allItemTypes.length} items`,
              pageErr
            );
            hasMore = false;
          }
        }

        const allowlistStr = process.env.UNICOMMERCE_SYNC_ALLOWLIST || '';
        const allowedPatterns = allowlistStr
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);

        const { kept: playrItems, skipped: skippedOtherBrands } =
          filterPlayrUnicommerceItems(allItemTypes);
        unicommerceReceived = allItemTypes.length;
        playrReceived = playrItems.length;
        skippedOtherBrandCount = skippedOtherBrands;

        const brandFilterMsg = `UniCommerce items ${allItemTypes.length}; PlayR brand ${playrItems.length}; skipped other brands ${skippedOtherBrands}`;
        await UnicommerceLogger.info('sync.products_brand_filter', brandFilterMsg);

        const candidates = playrItems.filter((it) => {
          if (!allowedPatterns.length) return true;
          const skuLower = (it.skuCode || '').toLowerCase();
          return allowedPatterns.some((pattern) => skuLower.includes(pattern));
        });

        const chunkArray = <T>(arr: T[], size: number): T[][] =>
          Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
            arr.slice(i * size, i * size + size)
          );

        for (const candidateChunk of chunkArray(candidates, 5)) {
          await Promise.all(
            candidateChunk.map(async (it) => {
              try {
                const detailRes = await this.productService.getProductBySku(it.skuCode);
                if (detailRes && detailRes.enabled && isPlayrUnicommerceBrand(detailRes.brand)) {
                  normalizedProducts.push(detailRes);
                }
              } catch (err) {
                await UnicommerceLogger.error(
                  'sync.product_detail_failed',
                  `Failed to fetch detail for candidate SKU: ${it.skuCode}`,
                  err
                );
              }
            })
          );
        }
      } else {
        const allowlistStr = process.env.UNICOMMERCE_SYNC_ALLOWLIST || '';
        const skusToSync = allowlistStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (skusToSync.length === 0) {
          await UnicommerceLogger.warn(
            'sync.products_no_allowlist',
            'REST product sync requires UNICOMMERCE_SYNC_ALLOWLIST (comma-separated SKUs)'
          );
        } else {
          const restProducts = await this.productService.getProductsBySkus(skusToSync);
          const restFiltered = filterPlayrUnicommerceItems(restProducts);
          unicommerceReceived = restProducts.length;
          playrReceived = restFiltered.kept.length;
          skippedOtherBrandCount = restFiltered.skipped;
          normalizedProducts = restFiltered.kept;
        }
      }

      const brandSlug = process.env.NEXT_PUBLIC_BRAND_ID || 'playr';
      const { data: brandData } = await admin.from('brands').select('id').eq('slug', brandSlug).maybeSingle();

      if (!brandData) {
        throw new Error(`Sync aborted: Brand record "${brandSlug}" not found in the database.`);
      }

      const { data: sampleProduct } = await admin.from('products').select('organization_id').limit(1).maybeSingle();

      const orgId = sampleProduct?.organization_id || '00000000-0000-0000-0000-000000000001';
      const brandId = brandData.id as string;

      for (const normProd of normalizedProducts) {
        try {
          const brandVal = (normProd.brand || '').trim();
          if (!isPlayrUnicommerceBrand(brandVal)) {
            await UnicommerceLogger.info(
              'sync.product_skip',
              `Skipped: ${normProd.sku} (${brandVal || 'Unknown Brand'}) - not PlayR UniCommerce brand`
            );
            continue;
          }

          const lastDashIndex = normProd.sku.lastIndexOf('-');
          const parentSlug = lastDashIndex > 0 ? normProd.sku.substring(0, lastDashIndex) : normProd.sku;
          const size = sizeFromSku(normProd.sku);

          let { data: dbProduct } = await admin
            .from('products')
            .select('id')
            .eq('slug', parentSlug)
            .eq('brand_id', brandId)
            .maybeSingle();

          if (!dbProduct) {
            const { data: newProd, error: createError } = await admin
              .from('products')
              .insert({
                organization_id: orgId,
                brand_id: brandId,
                title: normProd.name.replace(/ - [A-Z0-9]+$/i, ''),
                slug: parentSlug,
                description: normProd.description || 'Synced from Unicommerce',
                featured_image_url: normProd.imageUrl || null,
                status: normProd.enabled ? 'active' : 'draft',
                metadata: {
                  brand: brandVal,
                  ...(normProd.category ? { category: normProd.category } : {}),
                },
              })
              .select('id')
              .single();

            if (createError || !newProd) {
              throw new Error(`Failed to create parent product ${parentSlug}: ${createError?.message}`);
            }
            dbProduct = newProd;
          }

          const { data: existingVariant, error: checkError } = await admin
            .from('product_variants')
            .select('id, sku, price')
            .eq('sku', normProd.sku)
            .maybeSingle();

          if (checkError) {
            throw new Error(`Failed to check variant for SKU ${normProd.sku}: ${checkError.message}`);
          }

          const attributes = variantAttributesFromUniware({
            sku: normProd.sku,
            color: normProd.color,
            size: normProd.size || size,
            ean: normProd.ean,
            hsn: normProd.hsn,
            gstTaxTypeCode: normProd.gstTaxTypeCode,
          });

          const uniPrice = Math.round(Number(normProd.price) || 0);
          const price = uniPrice > 0 ? uniPrice : Math.round(Number(existingVariant?.price) || 0);

          if (existingVariant) {
            const { error: variantError } = await admin
              .from('product_variants')
              .update({
                title: attributes.size,
                price,
                attributes,
                updated_at: new Date().toISOString(),
              })
              .eq('id', existingVariant.id)
              .eq('sku', normProd.sku);

            if (variantError) {
              throw new Error(`Failed to update variant ${normProd.sku}: ${variantError.message}`);
            }
          } else {
            const { error: variantError } = await admin.from('product_variants').insert({
              product_id: dbProduct.id,
              sku: normProd.sku,
              title: attributes.size,
              price,
              attributes,
              updated_at: new Date().toISOString(),
            });

            if (variantError) {
              throw new Error(`Failed to insert variant ${normProd.sku}: ${variantError.message}`);
            }
          }

          processed++;
          importedParentSlugs.add(parentSlug);
        } catch (err: unknown) {
          errors++;
          await UnicommerceLogger.error(
            'sync.product_item_failed',
            `Failed syncing product SKU ${normProd.sku}`,
            err,
            normProd.sku
          );
        }
      }

      await UnicommerceLogger.info(
        'sync.products_completed',
        `Product sync completed. Processed: ${processed}, Errors: ${errors}`,
        'system',
        { processed, errors, importedParents: importedParentSlugs.size }
      );

      return {
        success: true,
        processed,
        errors,
        unicommerceReceived,
        playrReceived,
        skippedOtherBrands: skippedOtherBrandCount,
      };
    } catch (err: unknown) {
      await UnicommerceLogger.error('sync.products_error', 'Product synchronization job crashed', err);
      return {
        success: false,
        processed,
        errors,
        unicommerceReceived,
        playrReceived,
        skippedOtherBrands: skippedOtherBrandCount,
      };
    }
  }

  async syncInventory(): Promise<{
    success: boolean;
    processed: number;
    errors: number;
    matched: number;
    explicitZero: number;
    positiveStock: number;
    skippedNoSnapshot: number;
  }> {
    let processed = 0;
    let errors = 0;
    let zeroStockRows = 0;
    let positiveStock = 0;
    let skippedNoSnapshot = 0;

    try {
      await UnicommerceLogger.info('sync.inventory_start', 'Starting PlayR inventory synchronization job');

      const config = getUnicommerceConfig();
      if (config.isDemoMode) {
        await UnicommerceLogger.info(
          'sync.inventory_demo',
          'DEMO_INVENTORY_MODE=true — skipping live inventory sync'
        );
        return {
          success: true,
          processed: 0,
          errors: 0,
          matched: 0,
          explicitZero: 0,
          positiveStock: 0,
          skippedNoSnapshot: 0,
        };
      }

      const admin = createAdminClient();
      const brandSlug = process.env.NEXT_PUBLIC_BRAND_ID || 'playr';
      const { data: brandData } = await admin.from('brands').select('id').eq('slug', brandSlug).maybeSingle();

      if (!brandData?.id) {
        throw new Error(`Inventory sync aborted: brand slug "${brandSlug}" not found.`);
      }

      const { data: brandProducts, error: brandProdErr } = await admin
        .from('products')
        .select('id, metadata')
        .eq('brand_id', brandData.id)
        .eq('status', 'active');

      if (brandProdErr) {
        throw new Error(`Failed to load PlayR products: ${brandProdErr.message}`);
      }

      const productIds = (brandProducts ?? [])
        .filter((row) => isPlayrCatalogMetadata(row.metadata))
        .map((p) => p.id);

      if (productIds.length === 0) {
        await UnicommerceLogger.warn('sync.inventory_no_skus', 'No PlayR products found for inventory sync');
        return {
          success: true,
          processed: 0,
          errors: 0,
          matched: 0,
          explicitZero: 0,
          positiveStock: 0,
          skippedNoSnapshot: 0,
        };
      }

      const { data: dbVariants, error: fetchError } = await admin
        .from('product_variants')
        .select('id, sku')
        .in('product_id', productIds)
        .not('sku', 'is', null);

      if (fetchError || !dbVariants) {
        throw new Error(`Failed to load variants from database: ${fetchError?.message}`);
      }

      const skus = dbVariants.map((v) => v.sku as string);
      if (skus.length === 0) {
        return {
          success: true,
          processed: 0,
          errors: 0,
          matched: 0,
          explicitZero: 0,
          positiveStock: 0,
          skippedNoSnapshot: 0,
        };
      }

      const chunkSize = 50;
      const snapshots: Array<{ sku: string; stock: number }> = [];

      for (let i = 0; i < skus.length; i += chunkSize) {
        const chunk = skus.slice(i, i + chunkSize);
        try {
          const chunkSnapshots = await this.inventoryService.getInventorySnapshot(chunk);
          if (!chunkSnapshots.length) {
            await UnicommerceLogger.warn(
              'sync.inventory_empty_chunk',
              `Inventory snapshot returned 0 rows for chunk at offset ${i}`
            );
            continue;
          }
          snapshots.push(...chunkSnapshots);
        } catch (chunkErr) {
          errors++;
          await UnicommerceLogger.error(
            'sync.inventory_chunk_failed',
            `Inventory snapshot chunk failed at offset ${i}`,
            chunkErr
          );
        }
      }

      const snapshotMap = new Map<string, number>();
      for (const snap of snapshots) {
        snapshotMap.set(snap.sku.toLowerCase(), snap.stock);
      }

      for (const dbVariant of dbVariants) {
        const skuLower = String(dbVariant.sku).toLowerCase();
        if (!snapshotMap.has(skuLower)) {
          skippedNoSnapshot++;
          continue;
        }
        try {
          const stock = Math.max(0, snapshotMap.get(skuLower)!);
          if (stock === 0) zeroStockRows++;
          else positiveStock++;

          const { data: existingInv, error: checkError } = await admin
            .from('inventory')
            .select('id, quantity')
            .eq('variant_id', dbVariant.id)
            .maybeSingle();

          if (checkError) {
            throw new Error(`Failed to check inventory for variant ${dbVariant.id}: ${checkError.message}`);
          }

          if (existingInv) {
            if (Number(existingInv.quantity) === stock) {
              processed++;
              continue;
            }
            const { error: updateError } = await admin
              .from('inventory')
              .update({ quantity: stock, updated_at: new Date().toISOString() })
              .eq('id', existingInv.id);
            if (updateError) {
              throw new Error(`Failed to update inventory ${existingInv.id}: ${updateError.message}`);
            }
          } else {
            const { error: insertError } = await admin.from('inventory').insert({
              variant_id: dbVariant.id,
              quantity: stock,
              reserved_quantity: 0,
              low_stock_threshold: 10,
              updated_at: new Date().toISOString(),
            });
            if (insertError) {
              throw new Error(`Failed to insert inventory for variant ${dbVariant.id}: ${insertError.message}`);
            }
          }

          processed++;
        } catch (err: unknown) {
          errors++;
          await UnicommerceLogger.error(
            'sync.inventory_item_failed',
            `Failed updating stock for SKU ${dbVariant.sku}`,
            err,
            String(dbVariant.sku)
          );
        }
      }

      await UnicommerceLogger.info('sync.inventory_completed', 'Inventory sync completed', 'system', {
        catalogVariants: dbVariants.length,
        returnedSnapshots: snapshots.length,
        updatedRows: processed,
        zeroStockRows,
        positiveStock,
        skippedNoSnapshot,
        failedRows: errors,
      });

      return {
        success: processed > 0 || errors === 0,
        processed,
        errors,
        matched: processed,
        explicitZero: zeroStockRows,
        positiveStock,
        skippedNoSnapshot,
      };
    } catch (err: unknown) {
      await UnicommerceLogger.error('sync.inventory_error', 'Inventory synchronization job crashed', err);
      return {
        success: false,
        processed: 0,
        errors: 1,
        matched: 0,
        explicitZero: 0,
        positiveStock: 0,
        skippedNoSnapshot: 0,
      };
    }
  }

  /**
   * Pull order status from Unicommerce and update the local orders row.
   */
  async syncOrderStatus(orderCode: string): Promise<{
    success: boolean;
    status?: string;
    error?: string;
  }> {
    try {
      const remote = await this.orderService.getOrder(orderCode);
      if (!remote) {
        return { success: false, error: `Order ${orderCode} not found in Unicommerce` };
      }

      const internalStatus = mapUnicommerceStatusToInternal(remote.status || 'PROCESSING');
      const admin = createAdminClient();

      const { data: bySource } = await admin
        .from('orders')
        .select('id')
        .eq('source_order_id', orderCode)
        .maybeSingle();
      const { data: byNumber } = bySource
        ? { data: null }
        : await admin.from('orders').select('id').eq('order_number', orderCode).maybeSingle();

      const order = bySource || byNumber;
      if (order?.id) {
        const shipments = await this.shipmentService.getShipmentsByOrder(orderCode);
        const primary = shipments[0];
        await admin
          .from('orders')
          .update({
            status: internalStatus,
            ...(primary?.trackingNumber ? { tracking_number: primary.trackingNumber } : {}),
            ...(primary?.courierName ? { carrier: primary.courierName } : {}),
            updated_at: new Date().toISOString(),
          })
          .eq('id', order.id);
      }

      await UnicommerceLogger.info(
        'sync.order_status',
        `Synced order ${orderCode} → ${internalStatus}`,
        orderCode,
        { remoteStatus: remote.status }
      );

      return { success: true, status: internalStatus };
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : String(err);
      await UnicommerceLogger.error('sync.order_status_error', `Failed syncing order status for ${orderCode}`, err, orderCode);
      return { success: false, error };
    }
  }

  /**
   * Sync reverse-pickup / return details into local returns table when present.
   */
  async syncReturns(reversePickupCode: string): Promise<{
    success: boolean;
    status?: string;
    error?: string;
  }> {
    try {
      const details = await this.returnService.getReturnDetails(reversePickupCode);
      if (!details) {
        return { success: false, error: `Return ${reversePickupCode} not found` };
      }

      const admin = createAdminClient();
      const { data: existing } = await admin
        .from('returns')
        .select('id')
        .eq('reverse_pickup_code', reversePickupCode)
        .maybeSingle();

      if (existing?.id) {
        await admin
          .from('returns')
          .update({
            status: details.status,
            tracking_number: details.trackingNumber || null,
            carrier: details.courierName || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id);
      } else {
        await admin.from('returns').insert({
          reverse_pickup_code: reversePickupCode,
          sale_order_code: details.saleOrderCode,
          status: details.status,
          tracking_number: details.trackingNumber || null,
          carrier: details.courierName || null,
          items: details.items,
          created_at: details.createdAt,
          updated_at: new Date().toISOString(),
        });
      }

      await UnicommerceLogger.info(
        'sync.returns',
        `Synced return ${reversePickupCode} → ${details.status}`,
        reversePickupCode
      );

      return { success: true, status: details.status };
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : String(err);
      await UnicommerceLogger.error(
        'sync.returns_error',
        `Failed syncing return ${reversePickupCode}`,
        err,
        reversePickupCode
      );
      return { success: false, error };
    }
  }
}
