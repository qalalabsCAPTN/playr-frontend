import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { UnicommerceWebhookService, type UnicommerceWebhookEvent } from '@/integrations/unicommerce/webhooks';
import { claimWebhookEvent, completeWebhookEvent } from '@/lib/webhooks/idempotency';
import { logEvent } from '@/lib/logger';
import * as Sentry from '@/lib/observability/sentry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function normalizeEvent(body: unknown): UnicommerceWebhookEvent | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const type = String(b.type || b.eventType || b.event || '').trim();

  if (type === 'order.shipped' || type === 'ORDER_SHIPPED') {
    const payload = (b.payload || b.data || b) as Record<string, unknown>;
    const orderCode = String(payload.orderCode || payload.saleOrderCode || payload.code || '');
    if (!orderCode) return null;
    return {
      type: 'order.shipped',
      payload: {
        orderCode,
        trackingNumber: String(payload.trackingNumber || payload.tracking || ''),
        waybill: String(payload.waybill || payload.awb || ''),
        courier: String(payload.courier || payload.shippingProvider || ''),
      },
    };
  }

  if (type === 'order.delivered' || type === 'ORDER_DELIVERED') {
    const payload = (b.payload || b.data || b) as Record<string, unknown>;
    const orderCode = String(payload.orderCode || payload.saleOrderCode || payload.code || '');
    if (!orderCode) return null;
    return {
      type: 'order.delivered',
      payload: {
        orderCode,
        deliveredAt: String(payload.deliveredAt || payload.deliveryDate || new Date().toISOString()),
      },
    };
  }

  if (type === 'inventory.updated' || type === 'INVENTORY_UPDATE' || type === 'updateInventory') {
    const raw = (b.payload || b.items || b.inventoryList || b.data) as unknown;
    const list = Array.isArray(raw) ? raw : [];
    const payload = list
      .map((item) => {
        const row = item as Record<string, unknown>;
        return {
          sku: String(row.sku || row.skuCode || row.itemSku || ''),
          stock: Number(row.stock ?? row.quantity ?? row.inventory ?? 0) || 0,
          facilityCode: String(row.facilityCode || row.facility || ''),
        };
      })
      .filter((r) => r.sku);
    return { type: 'inventory.updated', payload };
  }

  return null;
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature =
    req.headers.get('x-unicommerce-signature') ||
    req.headers.get('x-uniware-signature') ||
    req.headers.get('x-signature') ||
    '';
  const timestamp =
    req.headers.get('x-unicommerce-timestamp') ||
    req.headers.get('x-uniware-timestamp') ||
    req.headers.get('x-timestamp');

  if (!UnicommerceWebhookService.verifySignature(rawBody, signature, timestamp)) {
    logEvent('error', 'unicommerce.webhook.invalid_signature', {});
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody || '{}');
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const event = normalizeEvent(parsed);
  if (!event) {
    logEvent('warn', 'unicommerce.webhook.unrecognized', {
      keys: parsed && typeof parsed === 'object' ? Object.keys(parsed as object) : [],
    });
    return NextResponse.json({ status: 'ignored' }, { status: 202 });
  }

  const eventKey =
    event.type === 'inventory.updated'
      ? `inv:${cryptoHash(rawBody)}`
      : `${event.type}:${(event.payload as { orderCode: string }).orderCode}:${cryptoHash(rawBody).slice(0, 16)}`;

  const claim = await claimWebhookEvent({
    provider: 'unicommerce',
    eventKey,
    payload: event,
  });

  if (claim === 'duplicate') {
    logEvent('info', 'unicommerce.webhook.idempotent', { eventKey, type: event.type });
    return NextResponse.json({ status: 'duplicate' }, { status: 200 });
  }

  try {
    const service = new UnicommerceWebhookService();
    await service.processWebhook(event);
    await completeWebhookEvent({
      provider: 'unicommerce',
      eventKey,
      status: 'processed',
    });
    return NextResponse.json({ status: 'ok' }, { status: 200 });
  } catch (err) {
    Sentry.captureException(err, { tags: { integration: 'unicommerce-webhook' } });
    await completeWebhookEvent({
      provider: 'unicommerce',
      eventKey,
      status: 'failed',
      errorMessage: err instanceof Error ? err.message : 'unknown',
    });
    logEvent('error', 'unicommerce.webhook.failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }
}

function cryptoHash(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}
