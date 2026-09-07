import type { UniwareOverlay, UniwarePriceRow } from './types';
import staticOverlay from './price-overlay.json';

const EMPTY_OVERLAY: UniwareOverlay = {
  syncedAt: '',
  facility: '',
  catalogCount: 0,
  playrCount: 0,
  matched: 0,
  unmatched: [],
  byHandle: {},
  byProductId: {},
};

export type PricedProduct = {
  handle: string;
  price: number;
  compareAt: number | null;
  sku?: string;
  gstRate?: number | null;
  gstTaxTypeCode?: string;
  hsnCode?: string;
};

export function emptyUniwareOverlay(): UniwareOverlay {
  return {
    ...EMPTY_OVERLAY,
    unmatched: [],
    byHandle: {},
    byProductId: {},
  };
}

export function getStaticUniwareOverlay(): UniwareOverlay {
  const overlay = staticOverlay as UniwareOverlay;
  return {
    ...EMPTY_OVERLAY,
    ...overlay,
    byHandle: overlay.byHandle || {},
    byProductId: overlay.byProductId || {},
    unmatched: overlay.unmatched || [],
  };
}

export function applyPriceRow<T extends { price: number; compareAt?: number | null }>(
  product: T,
  row?: UniwarePriceRow
): T & {
  sku?: string;
  gstRate?: number | null;
  gstTaxTypeCode?: string;
  hsnCode?: string;
} {
  if (!row || !row.price) return product;
  const compareAt = row.mrp > row.price ? row.mrp : null;
  return {
    ...product,
    price: row.price,
    compareAt,
    sku: row.sku,
    gstRate: row.gstRate,
    gstTaxTypeCode: row.gstTaxTypeCode,
    hsnCode: row.hsnCode,
  };
}

export function applyHandleOverlay<T extends PricedProduct>(
  product: T,
  overlay: UniwareOverlay = getStaticUniwareOverlay()
): T {
  return applyPriceRow(product, overlay.byHandle[product.handle]) as T;
}
