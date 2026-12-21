export type CouponLike = {
  code?: string;
  discountType?: string;
  discountValue?: number;
  isActive?: boolean;
};

/** Server-side coupon math. Client-supplied rupee amounts are never trusted. */
export function discountFromCoupon(
  coupon: CouponLike | null | undefined,
  mrpSubtotal: number
): number {
  if (!coupon || coupon.isActive === false) return 0;
  const value = Number(coupon.discountValue);
  if (!Number.isFinite(value) || value <= 0) return 0;
  const cap = Math.max(0, Number(mrpSubtotal) || 0);
  if (coupon.discountType === 'percentage') {
    return Math.min(cap, Math.round((cap * value) / 100));
  }
  return Math.min(cap, Math.round(value));
}

export async function resolveCouponDiscount(
  code: string | null | undefined,
  mrpSubtotal: number
): Promise<{ discount: number; code: string | null }> {
  const trimmed = String(code || '').trim();
  if (!trimmed) return { discount: 0, code: null };
  try {
    const { getDbCouponByCode } = await import('@playr/nectar-core');
    const coupon = (await getDbCouponByCode(trimmed)) as CouponLike | null;
    if (!coupon) return { discount: 0, code: null };
    return {
      discount: discountFromCoupon(coupon, mrpSubtotal),
      code: String(coupon.code || trimmed).toUpperCase(),
    };
  } catch {
    return { discount: 0, code: null };
  }
}
