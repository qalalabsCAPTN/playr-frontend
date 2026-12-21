import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPlayrBrandId, getPlayrSiteId, ORG_ID, isGcrDatabaseConfigured } from './brand';
import { logEvent } from '@/lib/logger';
import type { TotalsResult } from '@/lib/commerce/totals';

export type CreatePlayrOrderInput = {
  userId: string;
  email: string;
  totals: TotalsResult;
  mrpSubtotal: number;
  discount: number;
  paymentMethod: string;
  paymentIntentId: string;
  shippingAddress: Record<string, unknown>;
  items: Array<{
    productId?: string;
    variantId?: string;
    sku?: string;
    title: string;
    quantity: number;
    price: number;
    metadata?: Record<string, unknown>;
  }>;
};

function safeParseNotes(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'object') return raw as Record<string, unknown>;
  try {
    return JSON.parse(String(raw));
  } catch {
    return {};
  }
}

export async function createPlayrOrder(input: CreatePlayrOrderInput) {
  if (!isGcrDatabaseConfigured()) {
    throw new Error('Supabase not configured');
  }

  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  const siteId = await getPlayrSiteId().catch(() => null);
  const displayId = `PR-${Math.floor(100000 + Math.random() * 900000)}`;

  const { data: order, error } = await admin
    .from('orders')
    .insert({
      organization_id: ORG_ID,
      brand_id: brandId,
      order_number: displayId,
      customer_id: input.userId,
      status: 'pending',
      fulfillment_status: 'unfulfilled',
      payment_status: input.paymentMethod === 'cod' ? 'pending' : 'awaiting_payment',
      subtotal: input.totals.subtotal,
      shipping_total: input.totals.shipping,
      tax_total: input.totals.tax,
      discount_total: input.discount,
      grand_total: input.totals.grandTotal,
      shipping_cost: input.totals.shipping,
      tax_amount: input.totals.tax,
      currency: 'INR',
      source: 'playr-storefront',
      shipping_address: input.shippingAddress,
      billing_address: input.shippingAddress,
      payment_intent_id: input.paymentIntentId,
      notes: JSON.stringify({
        email: input.email,
        paymentMethod: input.paymentMethod,
        siteId,
        platform: 'playr',
        mrpSubtotal: input.mrpSubtotal,
        nectarEmitted: false,
        nectarOutbox: null,
      }),
      placed_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) {
    logEvent('error', 'order.create.failed', { error: error.message });
    throw error;
  }

  const itemRows = input.items.map((item) => ({
    order_id: order.id,
    product_id: item.productId || null,
    variant_id: item.variantId || null,
    sku: item.sku || null,
    product_title: item.title,
    variant_title: item.sku || null,
    quantity: item.quantity,
    unit_price: item.price,
    total_price: item.price * item.quantity,
    metadata: item.metadata || {},
  }));

  const { error: itemErr } = await admin.from('order_items').insert(itemRows);
  if (itemErr) {
    logEvent('warn', 'order.items.insert_failed', { error: itemErr.message, orderId: order.id });
  }

  return {
    id: order.id as string,
    displayId,
    order,
  };
}

export async function getPlayrOrderByPaymentIntent(txnid: string) {
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  const { data } = await admin
    .from('orders')
    .select('*')
    .eq('brand_id', brandId)
    .eq('payment_intent_id', txnid)
    .maybeSingle();
  return data;
}

export async function getPlayrOrderById(orderId: string) {
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  const { data } = await admin
    .from('orders')
    .select('*')
    .eq('brand_id', brandId)
    .or(`id.eq.${orderId},order_number.eq.${orderId}`)
    .maybeSingle();
  return data;
}

export async function countPaidOrdersForCustomer(userId: string): Promise<number> {
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  const { count } = await admin
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('brand_id', brandId)
    .eq('customer_id', userId)
    .eq('payment_status', 'paid');
  return count || 0;
}

export async function markPlayrOrderPaid(orderId: string, easepayId?: string) {
  const admin = createAdminClient();
  const { data: existing } = await admin.from('orders').select('*').eq('id', orderId).maybeSingle();
  if (!existing) return null;
  if (existing.payment_status === 'paid' || existing.status === 'confirmed') {
    return { order: existing, alreadyPaid: true };
  }

  const notes = safeParseNotes(existing.notes);
  const { data, error } = await admin
    .from('orders')
    .update({
      payment_status: 'paid',
      status: 'confirmed',
      updated_at: new Date().toISOString(),
      notes: JSON.stringify({
        ...notes,
        easepayId: easepayId || null,
        paidAt: new Date().toISOString(),
      }),
    })
    .eq('id', orderId)
    .neq('payment_status', 'paid')
    .select('*')
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    const { data: again } = await admin.from('orders').select('*').eq('id', orderId).maybeSingle();
    return { order: again, alreadyPaid: true };
  }
  return { order: data, alreadyPaid: false };
}

export async function enqueueNectarPurchase(params: {
  orderId: string;
  userId: string | null;
  orderTotal: number;
  isFirstOrder: boolean;
  email?: string | null;
}) {
  if (!params.userId) return { skipped: 'guest' as const };

  // Prefer NECTAR universal id as actorUserId; never throw into checkout.
  let actorUserId = params.userId;
  try {
    const { ensureNectarActorUserId } = await import('@/lib/nectar/identity');
    actorUserId = await ensureNectarActorUserId({
      playrUserId: params.userId,
      email: params.email,
    });
  } catch {
    actorUserId = params.userId;
  }

  const admin = createAdminClient();
  const { toAmountPaise } = await import('@/lib/nectar/purchase-event');
  const amountPaise = toAmountPaise(params.orderTotal);
  const payload = {
    eventId: params.orderId,
    eventType: 'purchase.completed',
    version: 1,
    timestamp: new Date().toISOString(),
    actorUserId,
    platform: 'playr',
    payload: {
      orderId: params.orderId,
      orderTotal: params.orderTotal,
      amount_paise: amountPaise,
      amountPaise,
      currency: 'INR',
      isFirstOrder: params.isFirstOrder,
      siteId: 'playr',
      playrUserId: params.userId,
    },
  };

  // Prefer dedicated outbox table when present.
  const { error: tableErr } = await admin.from('nectar_outbox').upsert(
    {
      event_id: params.orderId,
      event_type: 'purchase.completed',
      platform: 'playr',
      payload,
      status: 'pending',
      attempts: 0,
    },
    { onConflict: 'event_id' }
  );

  if (!tableErr) {
    return { enqueued: true as const, via: 'nectar_outbox' as const };
  }

  // Durable fallback: embed outbox on the order notes (existing schema).
  const { data: order } = await admin.from('orders').select('notes').eq('id', params.orderId).maybeSingle();
  const notes = safeParseNotes(order?.notes);
  if (notes.nectarEmitted === true) {
    return { skipped: 'already_emitted' as const };
  }
  const existingOutbox = notes.nectarOutbox as { status?: string } | null;
  if (existingOutbox?.status === 'pending' || existingOutbox?.status === 'sent') {
    return { enqueued: true as const, via: 'order_notes' as const };
  }

  await admin
    .from('orders')
    .update({
      notes: JSON.stringify({
        ...notes,
        nectarOutbox: {
          status: 'pending',
          attempts: 0,
          payload,
          enqueuedAt: new Date().toISOString(),
        },
      }),
      updated_at: new Date().toISOString(),
    })
    .eq('id', params.orderId);

  logEvent('info', 'nectar.outbox.enqueued_notes', { orderId: params.orderId });
  return { enqueued: true as const, via: 'order_notes' as const };
}

/**
 * Fire-and-forget outbox flush. Must never be awaited on the checkout/webhook
 * critical path in a way that fails the order — callers should void this.
 */
export function scheduleNectarOutboxFlush(limit = 10): void {
  void flushNectarOutbox(limit).catch((err) => {
    logEvent('warn', 'nectar.outbox.flush_async_failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
  });
}

async function deliverNectarPayload(payload: unknown): Promise<void> {
  const { deliverNectarEvent } = await import('@/lib/nectar/purchase-event');
  const result = await deliverNectarEvent(
    (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>
  );
  if (!result.ok) throw new Error(result.error || 'nectar_delivery_failed');
}

export async function flushNectarOutbox(limit = 20) {
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  let sent = 0;
  let failed = 0;

  // Table path
  const { data: rows, error: tableErr } = await admin
    .from('nectar_outbox')
    .select('*')
    .eq('platform', 'playr')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(limit);

  if (!tableErr && rows?.length) {
    for (const row of rows) {
      try {
        await deliverNectarPayload(row.payload);
        await admin
          .from('nectar_outbox')
          .update({
            status: 'sent',
            sent_at: new Date().toISOString(),
            attempts: (row.attempts || 0) + 1,
          })
          .eq('id', row.id);
        sent += 1;
      } catch (err) {
        await admin
          .from('nectar_outbox')
          .update({
            status: (row.attempts || 0) + 1 >= 8 ? 'failed' : 'pending',
            last_error: err instanceof Error ? err.message : 'send_failed',
            attempts: (row.attempts || 0) + 1,
          })
          .eq('id', row.id);
        failed += 1;
      }
    }
  }

  // Notes fallback path
  const { data: orders } = await admin
    .from('orders')
    .select('id, notes, payment_status, status')
    .eq('brand_id', brandId)
    .eq('payment_status', 'paid')
    .limit(100);

  for (const order of orders || []) {
    if (sent + failed >= limit) break;
    const notes = safeParseNotes(order.notes);
    const outbox = notes.nectarOutbox as
      | { status?: string; attempts?: number; payload?: unknown }
      | null
      | undefined;
    if (!outbox || outbox.status !== 'pending') continue;

    try {
      await deliverNectarPayload(outbox.payload);
      await admin
        .from('orders')
        .update({
          notes: JSON.stringify({
            ...notes,
            nectarEmitted: true,
            nectarOutbox: {
              ...outbox,
              status: 'sent',
              attempts: (outbox.attempts || 0) + 1,
              sentAt: new Date().toISOString(),
            },
          }),
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id);
      sent += 1;
    } catch (err) {
      const attempts = (outbox.attempts || 0) + 1;
      await admin
        .from('orders')
        .update({
          notes: JSON.stringify({
            ...notes,
            nectarOutbox: {
              ...outbox,
              status: attempts >= 8 ? 'failed' : 'pending',
              attempts,
              lastError: err instanceof Error ? err.message : 'send_failed',
            },
          }),
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id);
      failed += 1;
    }
  }

  return { sent, failed };
}

function mapStorefrontStatus(
  status: string | null | undefined,
  paymentStatus: string | null | undefined
): 'processing' | 'shipped' | 'delivered' | 'cancelled' {
  const s = String(status || '').toLowerCase();
  const pay = String(paymentStatus || '').toLowerCase();
  if (s.includes('cancel') || pay === 'failed' || pay === 'cancelled') return 'cancelled';
  if (s.includes('deliver')) return 'delivered';
  if (s.includes('ship') || s === 'fulfilled') return 'shipped';
  return 'processing';
}

function mapOrderItems(items: Array<Record<string, unknown>> | null | undefined) {
  return (items || []).map((item) => {
    const meta = (item.metadata || {}) as Record<string, unknown>;
    return {
      id: String(item.id || ''),
      productId: String(item.product_id || ''),
      title: String(item.product_title || 'Item'),
      imageSrc: typeof meta.imageSrc === 'string' ? meta.imageSrc : '',
      price: Number(item.unit_price || 0),
      quantity: Number(item.quantity || 1),
      colorName: typeof meta.colorName === 'string' ? meta.colorName : '',
      size: typeof meta.size === 'string' ? meta.size : String(item.variant_title || ''),
      isPersonalized: Boolean(meta.isPersonalized),
      playerName: typeof meta.playerName === 'string' ? meta.playerName : undefined,
      playerNumber: meta.playerNumber != null ? String(meta.playerNumber) : undefined,
    };
  });
}

export async function getPlayrOrderView(orderId: string) {
  const row = await getPlayrOrderById(orderId);
  if (!row) return null;
  const admin = createAdminClient();
  const { data: items } = await admin.from('order_items').select('*').eq('order_id', row.id);
  const notes = safeParseNotes(row.notes);
  const shipping = (row.shipping_address || {}) as Record<string, unknown>;
  return {
    id: row.id as string,
    displayId: String(row.order_number || row.id),
    userId: (row.customer_id as string) || null,
    email: String(notes.email || shipping.email || ''),
    date: (row.placed_at as string) || (row.created_at as string) || new Date().toISOString(),
    status: mapStorefrontStatus(row.status as string, row.payment_status as string),
    paymentStatus: String(row.payment_status || ''),
    total: Number(row.grand_total || 0),
    subtotal: Number(row.subtotal || 0),
    discountDeducted: Number(row.discount_total || 0),
    walletDeducted: 0,
    rewardsDeducted: 0,
    shippingAddress: shipping,
    items: mapOrderItems(items as Array<Record<string, unknown>>),
  };
}

export async function listPlayrOrdersForCustomer(userId: string) {
  if (!isGcrDatabaseConfigured()) return [];
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  const { data: rows } = await admin
    .from('orders')
    .select('id, order_number, status, payment_status, grand_total, placed_at, created_at')
    .eq('brand_id', brandId)
    .eq('customer_id', userId)
    .order('placed_at', { ascending: false })
    .limit(50);
  if (!rows?.length) return [];
  const { data: items } = await admin
    .from('order_items')
    .select('*')
    .in('order_id', rows.map((row) => row.id));
  const grouped = (items || []) as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: row.id as string,
    displayId: String(row.order_number || row.id),
    date: (row.placed_at as string) || (row.created_at as string) || new Date().toISOString(),
    status: mapStorefrontStatus(row.status as string, row.payment_status as string),
    paymentStatus: String(row.payment_status || ''),
    total: Number(row.grand_total || 0),
    items: mapOrderItems(grouped.filter((item) => item.order_id === row.id)),
  }));
}
