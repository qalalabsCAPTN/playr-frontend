export interface UniwareCatalogItem {
  skuCode: string;
  name: string;
  brand: string;
  gstTaxTypeCode: string;
  hsnCode: string;
  enabled: boolean;
}

export interface UniwareItemDetail extends UniwareCatalogItem {
  mrp: number;
  color: string;
  size: string;
  categoryCode: string;
}

export interface UniwarePriceRow {
  sku: string;
  name: string;
  brand: string;
  price: number;
  mrp: number;
  gstRate: number | null;
  gstTaxTypeCode: string;
  hsnCode: string;
  matchedBy: 'sku-map' | 'name';
}

export interface UniwareUnmatched {
  key: string;
  title: string;
  sku?: string;
  reason: string;
}

export interface UniwareOverlay {
  syncedAt: string;
  facility: string;
  catalogCount: number;
  playrCount: number;
  matched: number;
  unmatched: UniwareUnmatched[];
  byHandle: Record<string, UniwarePriceRow>;
  byProductId: Record<string, UniwarePriceRow>;
}

export interface UniwareSyncResult extends UniwareOverlay {
  ok: boolean;
  error?: string;
  nectarUpdated: number;
}
