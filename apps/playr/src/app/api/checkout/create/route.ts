import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isGcrDatabaseConfigured } from '@/lib/db/brand';
import { ensurePlayrCustomer } from '@/lib/db/users';
import { resolvePlayrCartLines } from '@/lib/db/catalog-resolve';
import { createPlayrOrder, countPaidOrdersForCustomer } from '@/lib/db/orders';
import {
  getOrCreateUserCart,
  replaceCartItems,
  reserveLinesForCheckout,
} from '@/lib/db/cart';
import { quoteTotals, cartGstPercent } from '@/lib/commerce/totals';
import { resolveCouponDiscount } from '@/lib/commerce/coupons';
import { getPublicSiteUrl } from '@/lib/site-url';
import {
  assertEasebuzzLiveAllowed,
  getEasebuzzCredentials,
  initiatePayment,
} from '@/lib/easebuzz/client';
import { logEvent } from '@/lib/logger';

export const runtime = 'nodejs';

/**
 * POST /api/checkout/create
 * Server-authoritative totals + Supabase order + inventory reservation + Easebuzz.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sessionUserId = (session.user as { id?: string }).id;
  const email = String(session.user.email || '');
  if (!email) {
    return NextResponse.json({ error: 'Email required' }, { status: 401 });
  }

  if (!isGcrDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'Durable database not configured (Supabase)' },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const items = Array.isArray(body?.items) ? body.items : [];
    const country = String(body?.shippingAddress?.country || body?.country || 'IN').toUpperCase();
    const paymentMethod = String(body?.paymentMethod || 'easebuzz').toLowerCase();
    const phone = String(body?.shippingAddress?.phone || body?.phone || '9999999999');
    const firstName = String(
      body?.shippingAddress?.firstName || session.user.name?.split(' ')[0] || 'Customer'
    );

    if (!items.length) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    if (paymentMethod !== 'easebuzz') {
      return NextResponse.json(
        { error: 'Easebuzz is the only supported payment gateway' },
        { status: 400 }
      );
    }

    // Reject client-supplied money fields
    if (
      body?.grandTotal != null ||
      body?.total != null ||
      body?.shipping != null ||
      body?.tax != null ||
      body?.totals != null
    ) {
      logEvent('warn', 'checkout.client_totals_rejected', { userId: sessionUserId });
    }

    const customer = await ensurePlayrCustomer({
      email,
      name: session.user.name,
      sessionUserId,
    });

    let resolved;
    try {
      resolved = await resolvePlayrCartLines(items);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'resolve_failed';
      if (msg.startsWith('INSUFFICIENT_STOCK')) {
        return NextResponse.json({ error: 'Insufficient stock', detail: msg }, { status: 409 });
      }
      return NextResponse.json({ error: 'Invalid cart line', detail: msg }, { status: 400 });
    }

    const mrpSubtotal = resolved.reduce((sum, line) => sum + line.price * line.quantity, 0);
    const coupon = await resolveCouponDiscount(body?.couponCode, mrpSubtotal);
    const discount = coupon.discount;
    const taxPercent = cartGstPercent(
      resolved.map((line) => ({
        amount: line.price * line.quantity,
        gstPercent: line.gstPercent,
      }))
    );

    const totals = quoteTotals({
      subtotal: mrpSubtotal,
      discount,
      country,
      gstin: body?.gstin,
      taxPercent,
    });

    // Persist cart snapshot (server prices)
    const cart = await getOrCreateUserCart(customer.id);
    await replaceCartItems(
      cart.id,
      resolved.map((l) => ({
        variantId: l.variantId,
        quantity: l.quantity,
        unitPrice: l.price,
      }))
    );

    const txnid = `PR${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(0, 40);

    const { id: orderId, displayId } = await createPlayrOrder({
      userId: customer.id,
      email,
      totals,
      mrpSubtotal,
      discount,
      paymentMethod,
      paymentIntentId: txnid,
      shippingAddress: body.shippingAddress || {},
      items: resolved.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        sku: l.sku,
        title: l.title,
        quantity: l.quantity,
        price: l.price,
      })),
    });

    try {
      await reserveLinesForCheckout({
        userId: customer.id,
        orderId,
        lines: resolved.map((l) => ({
          variantId: l.variantId,
          productId: l.productId,
          quantity: l.quantity,
        })),
      });
    } catch (err) {
      logEvent('error', 'checkout.reserve_failed', {
        orderId,
        error: err instanceof Error ? err.message : 'unknown',
      });
      return NextResponse.json(
        { error: 'Unable to reserve inventory', orderId, displayId },
        { status: 409 }
      );
    }

    const priorPaid = await countPaidOrdersForCustomer(customer.id);
    const isFirstOrder = priorPaid === 0;

    logEvent('info', 'checkout.order_created', {
      orderId,
      displayId,
      grandTotal: totals.grandTotal,
      paymentMethod,
      txnid,
    });

    const creds = getEasebuzzCredentials();
    if (!creds) {
      logEvent('error', 'checkout.easebuzz_unconfigured', { orderId });
      return NextResponse.json(
        {
          error:
            'OWNER ACTION REQUIRED — EASEBUZZ CREDENTIALS. Set EASEBUZZ_MERCHANT_KEY, EASEBUZZ_SALT, EASEBUZZ_ENV.',
          orderId,
          displayId,
          totals,
        },
        { status: 503 }
      );
    }

    const liveBlock = assertEasebuzzLiveAllowed(creds);
    if (liveBlock) {
      return NextResponse.json({ error: liveBlock }, { status: 403 });
    }

    const site = getPublicSiteUrl();
    if (!site.url) {
      return NextResponse.json({ error: site.error, orderId, displayId, totals }, { status: 503 });
    }
    const siteUrl = site.url;
    const amount = totals.grandTotal.toFixed(1);

    const initiated = await initiatePayment(creds, {
      txnid,
      amount,
      productinfo: `playR order ${displayId}`.slice(0, 45),
      firstname: firstName.replace(/[^a-zA-Z0-9\-\s|]/g, '').slice(0, 40) || 'Customer',
      email,
      phone: phone.replace(/\D/g, '').slice(-10) || '9999999999',
      surl: `${siteUrl}/api/webhooks/easebuzz`,
      furl: `${siteUrl}/api/webhooks/easebuzz`,
      udf1: orderId,
      udf2: displayId,
      udf3: customer.id,
    });

    if (!initiated.success) {
      logEvent('error', 'checkout.easebuzz_initiate_failed', {
        orderId,
        error: initiated.error,
      });
      return NextResponse.json(
        { error: initiated.error || 'Payment initiation failed', orderId, totals },
        { status: 502 }
      );
    }

    return NextResponse.json({
      orderId,
      displayId,
      totals,
      isFirstOrder,
      payment: {
        method: 'easebuzz',
        txnid,
        paymentUrl: initiated.data.paymentUrl,
        accessKey: initiated.data.accessKey,
      },
    });
  } catch (err) {
    logEvent('error', 'checkout.create.failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return NextResponse.json({ error: 'Checkout failed' }, { status: 500 });
  }
}
