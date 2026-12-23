import { describe, expect, it } from 'vitest';
import { discountFromCoupon } from '../lib/commerce/coupons';

describe('server coupon discount', () => {
  it('percentage is computed from MRP and capped', () => {
    expect(discountFromCoupon({ discountType: 'percentage', discountValue: 10 }, 1000)).toBe(100);
    expect(discountFromCoupon({ discountType: 'percentage', discountValue: 50 }, 200)).toBe(100);
  });

  it('fixed amount cannot exceed MRP', () => {
    expect(discountFromCoupon({ discountType: 'fixed', discountValue: 500 }, 200)).toBe(200);
    expect(discountFromCoupon({ discountType: 'fixed', discountValue: 80 }, 200)).toBe(80);
  });

  it('inactive or missing coupon is zero', () => {
    expect(discountFromCoupon(null, 1000)).toBe(0);
    expect(discountFromCoupon({ isActive: false, discountType: 'fixed', discountValue: 50 }, 1000)).toBe(0);
  });
});
