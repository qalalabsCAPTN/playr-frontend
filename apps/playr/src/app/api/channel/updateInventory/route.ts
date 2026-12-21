import { NextResponse } from 'next/server';
import { UnicommerceWebhookService } from '@/integrations/unicommerce/webhooks';
import { verifyChannelAccessToken } from '@/lib/uniware/channel-auth';
import { claimWebhookEvent, completeWebhookEvent } from '@/lib/webhooks/idempotency';
import { logEvent } from '@/lib/logger';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Uniware custom-channel inventory push.
 * Requires Bearer token from /api/channel/authToken.
 */
export async function POST(req: Request) {
  const auth =
    req.headers.get('authorization') ||
    req.headers.get('accessToken') ||
    req.headers.get('x-access-token') ||
    '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : auth;

  if (!verifyChannelAccessToken(token)) {
    logEvent('warn', 'channel.updateInventory.unauthorized', {});
    return NextResponse.json({ successful: false, message: 'Unauthorized' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ successful: false, message: 'Invalid JSON' }, { status: 400 });
  }

  const rawItems = (body.inventoryList ||
    body.items ||
    body.inventorySnapshot ||
    body.payload ||
    []) as unknown;
  const list = Array.isArray(rawItems) ? rawItems : [];
  const payload = list
    .map((item) => {
      const row = item as Record<string, unknown>;
      return {
        sku: String(row.skuCode || row.sku || row.itemSku || ''),
        stock: Number(row.quantity ?? row.inventory ?? row.stock ?? 0) || 0,
        facilityCode: String(row.facilityCode || row.facility || ''),
      };
    })
    .filter((r) => r.sku);

  if (payload.length === 0) {
    return NextResponse.json({ successful: true, updated: 0 }, { status: 200 });
  }

  const eventKey = `channel-inv:${crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex')
    .slice(0, 32)}`;

  const claim = await claimWebhookEvent({
    provider: 'unicommerce-channel',
    eventKey,
    payload,
  });
  if (claim === 'duplicate') {
    return NextResponse.json({ successful: true, status: 'duplicate' }, { status: 200 });
  }

  try {
    const service = new UnicommerceWebhookService();
    await service.processWebhook({ type: 'inventory.updated', payload });
    await completeWebhookEvent({
      provider: 'unicommerce-channel',
      eventKey,
      status: 'processed',
    });
    logEvent('info', 'channel.updateInventory.ok', { count: payload.length });
    return NextResponse.json({ successful: true, updated: payload.length }, { status: 200 });
  } catch (err) {
    await completeWebhookEvent({
      provider: 'unicommerce-channel',
      eventKey,
      status: 'failed',
      errorMessage: err instanceof Error ? err.message : 'unknown',
    });
    logEvent('error', 'channel.updateInventory.failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return NextResponse.json({ successful: false, message: 'Update failed' }, { status: 500 });
  }
}
