import fs from 'node:fs';
import path from 'node:path';
import { getDbProducts, updateDbProduct } from '@playr/nectar-core';
import { products as storefrontProducts } from '../bluorng-data';
import { getUniwareConfig, isUniwareConfigured } from './config';
import { parseGstTaxTypeCode } from './gst';
import { matchCatalogItems, loadSkuMap } from './match';
import { getItemType, getItemTypesChunked, searchAllItemTypes } from './soap';
import type { UniwareOverlay, UniwarePriceRow, UniwareSyncResult } from './types';

function overlayFilePath(): string {
  const fromCwd = path.join(process.cwd(), 'src/lib/uniware/price-overlay.json');
  if (fs.existsSync(fromCwd) || process.cwd().endsWith('playr')) return fromCwd;
  return path.join(process.cwd(), 'apps/playr/src/lib/uniware/price-overlay.json');
}

function gstCodeFor(
  itemGst: string,
  detailGst: string,
  catalogName: string,
  hsn: string,
  catalog: { name: string; gstTaxTypeCode: string; hsnCode?: string }[]
): string {
  if (detailGst) return detailGst;
  if (itemGst) return itemGst;
  const nameSibling = catalog.find((row) => row.name === catalogName && row.gstTaxTypeCode);
  if (nameSibling?.gstTaxTypeCode) return nameSibling.gstTaxTypeCode;
  if (!hsn) return '';
  const hsnRates = catalog
    .filter((row) => row.hsnCode === hsn && row.gstTaxTypeCode)
    .map((row) => parseGstTaxTypeCode(row.gstTaxTypeCode))
    .filter((rate): rate is number => rate != null);
  const unique = Array.from(new Set(hsnRates));
  if (unique.length === 1) {
    const hit = catalog.find((row) => row.hsnCode === hsn && parseGstTaxTypeCode(row.gstTaxTypeCode) === unique[0]);
    return hit?.gstTaxTypeCode || '';
  }
  return '';
}

function toPriceRow(args: {
  sku: string;
  name: string;
  brand: string;
  mrp: number;
  gstTaxTypeCode: string;
  hsnCode: string;
  matchedBy: 'sku-map' | 'name';
}): UniwarePriceRow | null {
  const price = Math.round(args.mrp);
  if (!price) return null;
  return {
    sku: args.sku,
    name: args.name,
    brand: args.brand,
    price,
    mrp: price,
    gstRate: parseGstTaxTypeCode(args.gstTaxTypeCode),
    gstTaxTypeCode: args.gstTaxTypeCode,
    hsnCode: args.hsnCode,
    matchedBy: args.matchedBy,
  };
}

export async function syncUniwarePrices(): Promise<UniwareSyncResult> {
  const config = getUniwareConfig();
  if (!isUniwareConfigured(config)) {
    return {
      ok: false,
      error: 'Uniware credentials missing. Set UNICOMMERCE_API_URL, UNICOMMERCE_USERNAME, UNICOMMERCE_PASSWORD, UNICOMMERCE_FACILITY_CODE.',
      syncedAt: '',
      facility: config.facilityCode,
      catalogCount: 0,
      playrCount: 0,
      matched: 0,
      unmatched: [],
      byHandle: {},
      byProductId: {},
      nectarUpdated: 0,
    };
  }

  const catalog = await searchAllItemTypes();
  const skuMap = loadSkuMap();
  const nectarProducts = await getDbProducts();

  const storefrontTargets = storefrontProducts.map((product) => ({
    key: product.handle,
    title: product.title,
  }));
  const storefrontMatch = matchCatalogItems(storefrontTargets, catalog, skuMap);

  const nectarUnmatched: UniwareOverlay['unmatched'] = [];
  const nectarMatches: Array<{ key: string; sku: string; matchedBy: 'sku-map' | 'name' }> = [];
  for (const product of nectarProducts as Array<{ id: string; title: string; variants?: Array<{ sku?: string }> }>) {
    const sku = product.variants?.[0]?.sku;
    if (!sku) {
      nectarUnmatched.push({ key: product.id, title: product.title, reason: 'no SKU on admin product' });
      continue;
    }
    const mapped = skuMap[product.id] || sku;
    const inCatalog = catalog.find((item) => item.skuCode === mapped);
    if (inCatalog) {
      nectarMatches.push({ key: product.id, sku: mapped, matchedBy: skuMap[product.id] ? 'sku-map' : 'name' });
      continue;
    }
    const live = await getItemType(mapped).catch(() => null);
    if (live) {
      nectarMatches.push({ key: product.id, sku: live.skuCode, matchedBy: 'sku-map' });
    } else {
      nectarUnmatched.push({
        key: product.id,
        title: product.title,
        sku,
        reason: 'admin SKU is not in Uniware — left unchanged',
      });
    }
  }

  const details = await getItemTypesChunked([
    ...storefrontMatch.matches.map((row) => row.sku),
    ...nectarMatches.map((row) => row.sku),
  ]);

  const byHandle: Record<string, UniwarePriceRow> = {};
  for (const match of storefrontMatch.matches) {
    const detail = details.get(match.sku);
    const gstTaxTypeCode = gstCodeFor(
      match.item.gstTaxTypeCode,
      detail?.gstTaxTypeCode || '',
      match.item.name,
      detail?.hsnCode || match.item.hsnCode,
      catalog
    );
    const row = toPriceRow({
      sku: match.sku,
      name: detail?.name || match.item.name,
      brand: detail?.brand || match.item.brand,
      mrp: detail?.mrp || 0,
      gstTaxTypeCode,
      hsnCode: detail?.hsnCode || match.item.hsnCode,
      matchedBy: match.matchedBy,
    });
    if (row) byHandle[match.key] = row;
  }

  const byProductId: Record<string, UniwarePriceRow> = {};
  let nectarUpdated = 0;
  for (const match of nectarMatches) {
    const detail = details.get(match.sku);
    const catalogItem = catalog.find((item) => item.skuCode === match.sku);
    const gstTaxTypeCode = gstCodeFor(
      catalogItem?.gstTaxTypeCode || '',
      detail?.gstTaxTypeCode || '',
      detail?.name || catalogItem?.name || '',
      detail?.hsnCode || catalogItem?.hsnCode || '',
      catalog
    );
    const row = toPriceRow({
      sku: match.sku,
      name: detail?.name || catalogItem?.name || match.sku,
      brand: detail?.brand || catalogItem?.brand || '',
      mrp: detail?.mrp || 0,
      gstTaxTypeCode,
      hsnCode: detail?.hsnCode || catalogItem?.hsnCode || '',
      matchedBy: match.matchedBy,
    });
    if (!row) continue;
    byProductId[match.key] = row;
    const product = nectarProducts.find((item: { id: string }) => item.id === match.key);
    const variants = Array.isArray(product?.variants)
      ? product.variants.map((variant: { sku?: string; price?: number }, index: number) =>
          index === 0 ? { ...variant, price: row.price } : variant
        )
      : product?.variants;
    await updateDbProduct(match.key, {
      price: row.price,
      gstRate: row.gstRate,
      gstTaxTypeCode: row.gstTaxTypeCode,
      hsnCode: row.hsnCode,
      uniwareSku: row.sku,
      variants,
    });
    nectarUpdated += 1;
  }

  const overlay: UniwareOverlay = {
    syncedAt: new Date().toISOString(),
    facility: config.facilityCode,
    catalogCount: catalog.length,
    playrCount: catalog.filter((item) => item.brand && item.brand !== 'playR STREET').length,
    matched: Object.keys(byHandle).length + Object.keys(byProductId).length,
    unmatched: [...storefrontMatch.unmatched, ...nectarUnmatched],
    byHandle,
    byProductId,
  };

  const overlayPath = overlayFilePath();
  fs.mkdirSync(path.dirname(overlayPath), { recursive: true });
  fs.writeFileSync(overlayPath, `${JSON.stringify(overlay, null, 2)}\n`);

  return { ...overlay, ok: true, nectarUpdated };
}
