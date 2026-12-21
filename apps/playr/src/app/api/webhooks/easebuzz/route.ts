import { NextResponse } from 'next/server';
import { mapEasebuzzStatus, verifyResponseHash } from '@/lib/easebuzz/client';
import {
  getPlayrOrderById,
  getPlayrOrderByPaymentIntent,
  markPlayrOrderPaid,
  enqueueNectarPurchase,
  scheduleNectarOutboxFlush,
  countPaidOrdersForCustomer,
} from '@/lib/db/orders';
import { convertReservationsForOrder } from '@/lib/db/cart';
import { isUnicommerceLiveConfigured, createSaleOrder } from '@/integrations/unicommerce';
import { sendOrderConfirmationEmail, sendPaymentFailedEmail } from '@/lib/email/smtp';
import { logEvent } from '@/lib/logger';
import * as Sentry from '@/lib/observability/sentry';
import { getPublicSiteUrl } from '@/lib/site-url';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

function parseCallbackData(req: Request, formData?: FormData): Record<string, string> {
  const data: Record<string, string> = {};
  if (formData) {
    formData.forEach((val, key) => {
      data[key] = val.toString();
    });
    return data;
  }
  const url = new URL(req.url);
  url.searchParams.forEach((val, key) => {
    data[key] = val;
  });
  return data;
}

function safeParseNotes(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'object') return raw as Record<string, unknown>;
  try {
    return JSON.parse(String(raw));
  } catch {
    return {};
  }
}

async function fulfillPaidOrder(order: Record<string, unknown>, easepayId?: string) {
  const orderId = String(order.id);
  const displayId = String(order.order_number || order.id);
  const result = await markPlayrOrderPaid(orderId, easepayId);

  if (!result?.order) return order;
  if (result.alreadyPaid) {
    logEvent('info', 'easebuzz.webhook.idempotent', { orderId, displayId });
    return result.order;
  }

  await convertReservationsForOrder(orderId);

  const notes = safeParseNotes(result.order.notes);
  const userId = String(result.order.customer_id || '');
  const priorPaid = userId ? await countPaidOrdersForCustomer(userId) : 1;
  // After mark paid, count includes this order — first if count === 1
  const isFirstOrder = priorPaid <= 1;

  await enqueueNectarPurchase({
    orderId,
    userId: userId || null,
    orderTotal: Number(result.order.grand_total) || 0,
    isFirstOrder,
    email: String(notes.email || '') || null,
  });
  // Async Core API delivery — durable via nectar_outbox / order notes; cron retries.
  scheduleNectarOutboxFlush(10);

  if (isUnicommerceLiveConfigured()) {
    try {
      const { createAdminClient } = await import('@/lib/supabase/admin');
      const admin = createAdminClient();
      const { data: items } = await admin
        .from('order_items')
        .select('sku, product_title, quantity, unit_price')
        .eq('order_id', orderId);

      const addr = (result.order.shipping_address || {}) as Record<string, string>;
      await createSaleOrder({
        id: orderId,
        displayCode: displayId,
        createdAt: String(result.order.placed_at || new Date().toISOString()),
        currency: 'INR',
        paymentMethod: 'PREPAID',
        grandTotal: Number(result.order.grand_total) || 0,
        shippingAddress: {
          name: String(addr.firstName || addr.name || 'Customer'),
          addressLine1: String(addr.address1 || addr.line1 || addr.address || 'Address'),
          addressLine2: addr.address2 || addr.line2,
          city: String(addr.city || 'Mumbai'),
          state: String(addr.state || 'MH'),
          country: String(addr.country || 'IN'),
          pincode: String(addr.pincode || addr.zip || '400001'),
          phone: String(addr.phone || '9999999999'),
          email: String(notes.email || ''),
        },
        items: (items || []).map((it) => ({
          sku: String(it.sku || 'UNKNOWN'),
          name: String(it.product_title || 'Item'),
          price: Number(it.unit_price) || 0,
          quantity: Number(it.quantity) || 1,
        })),
      });
      logEvent('info', 'unicommerce.order_pushed', { orderId, displayId });
    } catch (err) {
      Sentry.captureException(err, { tags: { integration: 'unicommerce', orderId } });
      logEvent('error', 'unicommerce.order_push_failed', {
        orderId,
        error: err instanceof Error ? err.message : 'unknown',
      });
    }
  } else {
    logEvent('warn', 'unicommerce.skipped_unconfigured', { orderId });
  }

  const email = String(notes.email || '');
  if (email) {
    try {
      await sendOrderConfirmationEmail({
        to: email,
        orderNumber: displayId,
        grandTotal: Number(result.order.grand_total) || 0,
      });
    } catch (err) {
      logEvent('error', 'email.order_confirmation_failed', {
        orderId,
        error: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  return result.order;
}

async function recordPaymentEvent(data: Record<string, string>, orderId?: string) {
  const txnid = data.txnid || '';
  const amount = Number.parseFloat(data.amount || '0') || null;
  const status = data.status || 'unknown';
  try {
    const admin = createAdminClient();
    // Prefer PlayR-specific table (migration 00004) — txnid unique.
    const playrRow = {
      txnid,
      order_id: orderId || null,
      provider: 'easebuzz',
      status,
      amount,
      raw: data,
    };
    const primary = await admin.from('playr_payment_events').upsert(playrRow, { onConflict: 'txnid' });
    if (!primary.error) return;

    // Live shared DB may still have Stripe-shaped payment_events (no txnid column).
    // Use stripe_event_id as durable idempotency key until 00004 is applied.
    const legacy = await admin.from('payment_events').upsert(
      {
        order_id: orderId || null,
        event_type: `easebuzz.${status}`,
        stripe_event_id: txnid ? `easebuzz:${txnid}` : `easebuzz:${Date.now()}`,
        payload: data,
      },
      { onConflict: 'stripe_event_id' }
    );
    if (legacy.error) {
      logEvent('warn', 'easebuzz.payment_event_persist_failed', {
        error: legacy.error.message,
      });
    }
  } catch {
    /* order payment_status remains the SoT */
  }
}

async function handleEasebuzzCallback(data: Record<string, string>): Promise<NextResponse> {
  const site = getPublicSiteUrl();
  if (!site.url) {
    return NextResponse.json({ error: site.error }, { status: 500 });
  }
  const siteUrl = site.url;
  const salt = process.env.EASEBUZZ_SALT;

  if (!salt) {
    logEvent('error', 'easebuzz.webhook.misconfigured', {});
    return NextResponse.json(
      { error: 'OWNER ACTION REQUIRED — EASEBUZZ CREDENTIALS' },
      { status: 500 }
    );
  }

  if (!verifyResponseHash(data, salt)) {
    logEvent('error', 'easebuzz.webhook.invalid_signature', {
      txnid: data.txnid ?? null,
    });
    return NextResponse.json({ error: 'Invalid response signature' }, { status: 400 });
  }

  const txnid = data.txnid;
  const orderIdFromUdf = data.udf1;
  if (!txnid) {
    return NextResponse.json({ error: 'Missing transaction reference' }, { status: 400 });
  }

  let order =
    (await getPlayrOrderByPaymentIntent(txnid)) ||
    (orderIdFromUdf ? await getPlayrOrderById(orderIdFromUdf) : null);

  if (!order) {
    logEvent('warn', 'easebuzz.webhook.unknown_txn', { txnid });
    return NextResponse.redirect(`${siteUrl}/checkout?error=order_not_found`);
  }

  if (orderIdFromUdf && orderIdFromUdf !== order.id) {
    logEvent('error', 'easebuzz.webhook.udf_mismatch', {
      orderId: order.id,
      udf1: orderIdFromUdf,
    });
    return NextResponse.json({ error: 'Order reference mismatch' }, { status: 400 });
  }

  const eventType = mapEasebuzzStatus(data.status);
  const callbackAmount = Number.parseFloat(data.amount || '0');
  const expectedAmount = Number(order.grand_total || 0);
  const amountMatches =
    Number.isFinite(callbackAmount) && Math.abs(callbackAmount - expectedAmount) < 0.01;

  const displayId = String(order.order_number || order.id);

  if (eventType === 'payment_intent.succeeded' && !amountMatches) {
    logEvent('error', 'easebuzz.webhook.amount_mismatch', {
      orderId: order.id,
      callbackAmount,
      expectedAmount,
    });
    return NextResponse.redirect(
      `${siteUrl}/checkout?error=amount_mismatch&orderId=${displayId}`
    );
  }

  await recordPaymentEvent(data, String(order.id));

  if (eventType === 'payment_intent.succeeded') {
    await fulfillPaidOrder(order, data.easepayid);
    return NextResponse.redirect(`${siteUrl}/checkout/success?orderId=${displayId}`);
  }

  const notes = safeParseNotes(order.notes);
  const email = String(notes.email || '');
  if (email) {
    try {
      await sendPaymentFailedEmail({ to: email, orderNumber: displayId });
    } catch {
      /* non-blocking */
    }
  }

  if (eventType === 'payment_intent.canceled') {
    logEvent('info', 'easebuzz.webhook.canceled', { orderId: order.id });
    return NextResponse.redirect(
      `${siteUrl}/checkout?error=payment_cancelled&orderId=${displayId}`
    );
  }

  logEvent('warn', 'easebuzz.webhook.failed', {
    orderId: order.id,
    status: data.status,
  });
  return NextResponse.redirect(
    `${siteUrl}/checkout?error=payment_failed&orderId=${displayId}`
  );
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get('content-type') || '';
    let data: Record<string, string>;
    if (
      contentType.includes('application/x-www-form-urlencoded') ||
      contentType.includes('multipart/form-data')
    ) {
      const formData = await req.formData();
      data = parseCallbackData(req, formData);
    } else {
      try {
        const json = await req.json();
        data = Object.fromEntries(
          Object.entries(json).map(([k, v]) => [k, String(v ?? '')])
        );
      } catch {
        data = parseCallbackData(req);
      }
    }
    return handleEasebuzzCallback(data);
  } catch (err) {
    Sentry.captureException(err, { tags: { route: 'easebuzz_webhook' } });
    logEvent('error', 'easebuzz.webhook.exception', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return handleEasebuzzCallback(parseCallbackData(req));
}
