const GST_SLABS = [0, 3, 5, 12, 18, 28];

/** Uniware `GstTaxTypeCode` is a slab (`18`) or a type-slab (`5-18`). */
export function parseGstTaxTypeCode(code?: string | null): number | null {
  const raw = String(code || '').trim();
  if (!raw) return null;

  if (/^\d+(\.\d+)?$/.test(raw)) {
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }

  const gstNamed = raw.match(/gst[_-]?(\d{1,2})/i);
  if (gstNamed) return Number(gstNamed[1]);

  const hyphen = raw.match(/^(\d+)[-_/](\d{1,2})$/);
  if (hyphen) {
    const a = Number(hyphen[1]);
    const b = Number(hyphen[2]);
    if (GST_SLABS.includes(b)) return b;
    if (GST_SLABS.includes(a)) return a;
    return b;
  }

  const any = raw.match(/(\d{1,2})/g);
  if (!any) return null;
  const slab = any.map(Number).find((n) => GST_SLABS.includes(n));
  return slab ?? null;
}
