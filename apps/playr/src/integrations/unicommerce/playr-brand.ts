/**
 * PlayR brand isolation at the UniCommerce catalog boundary.
 *
 * Include: any brand that contains "playR" (case-insensitive).
 * Exclude: "playR STREET" / StreetPlayR variants — those stay on StreetPlayR.
 * Optional UNICOMMERCE_BRAND_FILTER (comma-separated): exact-match allowlist override.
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

/** StreetPlayR catalog — never sync onto playR storefront. */
function isStreetPlayrBrand(n: string): boolean {
  if (!n) return false;
  if (n === 'streetplayr' || n === 'street playr') return true;
  // "playR STREET", "playR STREETWEAR", etc.
  if (n.includes('playr street')) return true;
  return false;
}

/**
 * True for PlayR UniCommerce brand values.
 * Optional UNICOMMERCE_BRAND_FILTER (comma-separated exact names) overrides the default matchers.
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

  if (isStreetPlayrBrand(n)) return false;
  // Any brand containing "playR" (after street exclusion)
  return n.includes('playr');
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
