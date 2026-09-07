/**
 * Unit tests for server-authoritative GST/shipping totals.
 * Run: pnpm --filter playr test
 */
import { describe, expect, it } from 'vitest';
import { quoteTotals, splitInclusiveMrp, calcShipping } from '../lib/commerce/totals';

describe('quoteTotals — MRP-inclusive GST split + shipping', () => {
  it('₹3,499 MRP at 18% extracts GST; does not add GST on top', () => {
    const t = quoteTotals({ subtotal: 3499, discount: 0, country: 'IN', taxPercent: 18 });
    expect(t.shipping).toBe(0);
    expect(t.grandTotal).toBe(3499);
    expect(t.subtotal + t.shipping + t.tax).toBe(t.grandTotal);
  });

  it('₹800 MRP charges ₹200 domestic shipping', () => {
    const t = quoteTotals({ subtotal: 800, discount: 0, country: 'IN', taxPercent: 18 });
    expect(t.shipping).toBe(200);
    expect(t.grandTotal).toBe(800 + 200);
  });

  it('₹1000 MRP is FREE shipping', () => {
    const t = quoteTotals({ subtotal: 1000, discount: 0, country: 'IN', taxPercent: 5 });
    expect(t.shipping).toBe(0);
    expect(t.grandTotal).toBe(1000);
  });

  it('₹999 still pays shipping; ₹1000 is free', () => {
    expect(calcShipping(999, 'IN').shipping).toBe(200);
    expect(calcShipping(1000, 'IN').shipping).toBe(0);
  });

  it('splitInclusiveMrp never exceeds MRP', () => {
    const { basic, tax } = splitInclusiveMrp(999, 5);
    expect(basic + tax).toBe(999);
  });

  it('international shipping default ₹1499 and zero GST', () => {
    const t = quoteTotals({ subtotal: 2000, discount: 0, country: 'US', taxPercent: 18 });
    expect(t.tax).toBe(0);
    expect(t.shipping).toBe(1499);
    expect(t.grandTotal).toBe(2000 + 1499);
  });
});
