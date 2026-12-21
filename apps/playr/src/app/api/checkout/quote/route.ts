import { NextResponse } from 'next/server';
import { quoteTotals, cartGstPercent } from '@/lib/commerce/totals';
import { resolveCouponDiscount } from '@/lib/commerce/coupons';
import { logEvent } from '@/lib/logger';

export const runtime = 'nodejs';

type QuoteLine = {
  price: number;
  quantity: number;
  gstPercent?: number | null;
};

/**
 * POST /api/checkout/quote
 * Server-authoritative totals. Client amounts are ignored for GST/shipping/grand total.
 * Merchandise prices are treated as GST-inclusive MRP (UniWare style).
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const lines: QuoteLine[] = Array.isArray(body?.lines) ? body.lines : [];
    const country = String(body?.country || 'IN').toUpperCase();
    const gstin = body?.gstin ? String(body.gstin) : undefined;

    if (!lines.length) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    const mrpSubtotal = lines.reduce((sum, line) => {
      const price = Number(line.price) || 0;
      const qty = Math.max(0, Math.floor(Number(line.quantity) || 0));
      return sum + price * qty;
    }, 0);

    const coupon = await resolveCouponDiscount(body?.couponCode, mrpSubtotal);
    const discount = coupon.discount;
    const taxPercent = cartGstPercent(
      lines.map((line) => ({
        amount: (Number(line.price) || 0) * Math.max(0, Math.floor(Number(line.quantity) || 0)),
        gstPercent: line.gstPercent,
      }))
    );

    const totals = quoteTotals({
      subtotal: mrpSubtotal,
      discount,
      country,
      gstin,
      taxPercent,
    });

    logEvent('info', 'checkout.quote', {
      mrpSubtotal,
      discount,
      country,
      grandTotal: totals.grandTotal,
      shipping: totals.shipping,
      tax: totals.tax,
    });

    return NextResponse.json({
      platform: 'playr',
      brandId: process.env.NEXT_PUBLIC_BRAND_ID || 'playr',
      mrpSubtotal,
      taxPercent,
      ...totals,
      breakdown: {
        basicAmount: totals.subtotal,
        gst: totals.tax,
        shipping: totals.shipping,
        grandTotal: totals.grandTotal,
        note: 'GST extracted from inclusive MRP — not added on top',
      },
    });
  } catch (err) {
    logEvent('error', 'checkout.quote.failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return NextResponse.json({ error: 'Quote failed' }, { status: 500 });
  }
}
