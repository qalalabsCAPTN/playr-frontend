/**
 * PlayR brand isolation at the UniCommerce catalog boundary.
 * Brand string filter is env-driven (UNICOMMERCE_BRAND_FILTER); defaults to playR.
 */

export const UNICOMMERCE_BRAND_XML_TAG = 'Brand';

/** Default UniCommerce brand string for the PlayR catalog. */
export const UNICOMMERCE_PLAYR_BRAND = 'playR';

function normalizeBrand(raw?: string | null): string {
  return (raw || '')
    .replace(/[®™]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * True for PlayR UniCommerce brand values.
 * Optional UNICOMMERCE_BRAND_FILTER (comma-separated) overrides the default matchers.
 */
export function isPlayrUnicommerceBrand(raw?: string | null): boolean {
  const n = normalizeBrand(raw);
  if (!n) return false;

  const filter = (process.env.UNICOMMERCE_BRAND_FILTER || '')
    .split(',')
    .map((s) => normalizeBrand(s))
    .filter(Boolean);

  if (filter.length > 0) {
    return filter.includes(n);
  }

  // Default: playR / playr — never treat StreetPlayR "playR STREET" as PlayR.
  if (n === 'playr street' || n === 'streetplayr' || n === 'street playr') {
    return false;
  }
  if (n === 'playr') return true;
  return false;
}

export function filterPlayrUnicommerceItems<T extends { brand?: string }>(
  items: T[]
): { kept: T[]; skipped: number } {
  const kept: T[] = [];
  let skipped = 0;
  for (const item of items) {
    if (isPlayrUnicommerceBrand(item.brand)) kept.push(item);
    else skipped++;
  }
  return { kept, skipped };
}

/** Second storefront boundary: metadata.brand when present. Missing brand defers to brand_id. */
export function isPlayrCatalogMetadata(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== 'object') return true;
  const brand = (metadata as { brand?: unknown }).brand;
  if (typeof brand !== 'string' || brand.trim() === '') return true;
  return isPlayrUnicommerceBrand(brand);
}

export function filterPlayrCatalogProducts<T extends { metadata?: unknown }>(products: T[]): T[] {
  return products.filter((p) => isPlayrCatalogMetadata(p.metadata));
}
