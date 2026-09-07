import { describe, expect, it } from 'vitest';
import { quoteTotals, cartGstPercent } from '@/lib/commerce/totals';

describe('checkout totals — production rules', () => {
  it('normal domestic order: shipping ₹200, GST extracted from MRP', () => {
    const mrp = 500;
    const t = quoteTotals({ subtotal: mrp, discount: 0, country: 'IN', taxPercent: 18 });
    expect(t.shipping).toBe(200);
    expect(t.tax + t.subtotal).toBeCloseTo(mrp, 2);
    expect(t.grandTotal).toBeCloseTo(mrp + 200, 2);
    // GST not stacked on MRP
    expect(t.grandTotal).toBeLessThan(mrp * 1.18 + 200);
  });

  it('discount reduces MRP before free-shipping threshold', () => {
    const t = quoteTotals({ subtotal: 1200, discount: 300, country: 'IN', taxPercent: 18 });
    // after discount = 900 → shipping 200
    expect(t.shipping).toBe(200);
  });

  it('₹999 boundary still charges shipping', () => {
    const t = quoteTotals({ subtotal: 999, discount: 0, country: 'IN', taxPercent: 18 });
    expect(t.shipping).toBe(200);
  });

  it('₹1000+ free domestic shipping', () => {
    const t = quoteTotals({ subtotal: 1000, discount: 0, country: 'IN', taxPercent: 18 });
    expect(t.shipping).toBe(0);
    expect(t.grandTotal).toBeCloseTo(1000, 2);
  });

  it('international shipping ₹1499', () => {
    const t = quoteTotals({ subtotal: 2000, discount: 0, country: 'US', taxPercent: 18 });
    expect(t.shipping).toBe(1499);
    expect(t.grandTotal).toBeCloseTo(2000 + 1499, 2);
  });

  it('GST 5% extraction', () => {
    const mrp = 1050;
    const t = quoteTotals({ subtotal: mrp, discount: 0, country: 'IN', taxPercent: 5 });
    expect(t.tax).toBeCloseTo(mrp - mrp / 1.05, 2);
    expect(t.subtotal + t.tax).toBeCloseTo(mrp, 2);
  });

  it('GST 18% extraction', () => {
    const mrp = 1180;
    const t = quoteTotals({ subtotal: mrp, discount: 0, country: 'IN', taxPercent: 18 });
    expect(t.tax).toBeCloseTo(mrp - mrp / 1.18, 2);
  });

  it('cartGstPercent is amount-weighted average', () => {
    // (100*5 + 200*18) / 300 = 13.666...
    expect(cartGstPercent([{ amount: 100, gstPercent: 5 }, { amount: 200, gstPercent: 18 }])).toBeCloseTo(
      13.666666,
      4
    );
  });

  it('rejects stacking — grand total equals MRP-after-discount + shipping only', () => {
    const mrp = 1500;
    const t = quoteTotals({ subtotal: mrp, discount: 0, country: 'IN', taxPercent: 18 });
    expect(t.grandTotal).toBe(mrp); // free ship
    expect(t.subtotal + t.tax).toBeCloseTo(mrp, 2);
  });
});
