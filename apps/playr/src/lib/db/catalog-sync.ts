import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPlayrBrandId, ORG_ID } from './brand';
import { logEvent } from '@/lib/logger';

type ShopifyProduct = {
  id?: number | string;
  handle: string;
  title: string;
  body_html?: string;
  images?: Array<{ src: string }>;
  variants?: Array<{
    id?: number | string;
    sku?: string;
    title?: string;
    price?: string;
    compare_at_price?: string | null;
    available?: boolean;
    option1?: string;
    option2?: string;
  }>;
};

/**
 * Upsert PlayR catalog from live Shopify JSON into Supabase (brand_id = playr).
 * Never touches streetplayr brand rows.
 */
export async function syncShopifyCatalogToPlayr(limit = 100): Promise<{
  products: number;
  variants: number;
}> {
  const brandId = await getPlayrBrandId();
  const admin = createAdminClient();

  const url = `https://playr.in/products.json?limit=${limit}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Shopify fetch failed: ${res.status}`);
  const json = (await res.json()) as { products: ShopifyProduct[] };
  const products = json.products || [];

  let productCount = 0;
  let variantCount = 0;

  for (const p of products) {
    const image = p.images?.[0]?.src || null;
    const { data: existing } = await admin
      .from('products')
      .select('id')
      .eq('brand_id', brandId)
      .eq('slug', p.handle)
      .maybeSingle();

    let productId = existing?.id as string | undefined;
    if (productId) {
      await admin
        .from('products')
        .update({
          title: p.title,
          description: p.body_html || null,
          status: 'active',
          featured_image_url: image,
          updated_at: new Date().toISOString(),
        })
        .eq('id', productId);
    } else {
      const { data: inserted, error } = await admin
        .from('products')
        .insert({
          organization_id: ORG_ID,
          brand_id: brandId,
          title: p.title,
          slug: p.handle,
          description: p.body_html || null,
          status: 'active',
          featured_image_url: image,
          metadata: { source: 'shopify', shopify_id: p.id },
        })
        .select('id')
        .single();
      if (error) {
        logEvent('error', 'catalog.sync.product_failed', { slug: p.handle, error: error.message });
        continue;
      }
      productId = inserted.id;
    }
    productCount += 1;

    for (const v of p.variants || []) {
      const sku =
        (v.sku && String(v.sku).trim()) ||
        `PLAYR-${p.handle}-${v.option1 || v.title || 'OS'}`.toUpperCase().replace(/\s+/g, '-');
      const price = Number(v.price) || 0;
      const compare = v.compare_at_price ? Number(v.compare_at_price) : null;

      const { data: existingVar } = await admin
        .from('product_variants')
        .select('id')
        .eq('sku', sku)
        .maybeSingle();

      let variantId = existingVar?.id as string | undefined;
      if (variantId) {
        await admin
          .from('product_variants')
          .update({
            product_id: productId,
            title: v.title || v.option1 || 'Default',
            price,
            compare_at_price: compare,
            is_active: v.available !== false,
            attributes: { size: v.option1 || null, color: v.option2 || null },
            updated_at: new Date().toISOString(),
          })
          .eq('id', variantId);
      } else {
        const { data: insertedVar, error: vErr } = await admin
          .from('product_variants')
          .insert({
            product_id: productId,
            sku,
            title: v.title || v.option1 || 'Default',
            price,
            compare_at_price: compare,
            currency: 'INR',
            is_active: v.available !== false,
            attributes: { size: v.option1 || null, color: v.option2 || null },
          })
          .select('id')
          .single();
        if (vErr) {
          logEvent('error', 'catalog.sync.variant_failed', { sku, error: vErr.message });
          continue;
        }
        variantId = insertedVar.id;
      }

      const { data: inv } = await admin
        .from('inventory')
        .select('*')
        .eq('variant_id', variantId)
        .maybeSingle();

      if (v.available === false) {
          if (inv) {
            const q = admin.from('inventory').update({
              quantity: 0,
              updated_at: new Date().toISOString(),
            });
            if (inv.id) await q.eq('id', inv.id);
            else await q.eq('variant_id', variantId);
          } else {
            await admin.from('inventory').insert({
              variant_id: variantId,
              quantity: 0,
              reserved_quantity: 0,
            });
          }
      }
      // Available + existing row: never overwrite real UniCommerce/on-hand counts.
      // Available + no row: omit insert so checkout treats missing inventory as sellable.
      variantCount += 1;
    }
  }

  logEvent('info', 'catalog.sync.complete', { productCount, variantCount, brand: 'playr' });
  return { products: productCount, variants: variantCount };
}
