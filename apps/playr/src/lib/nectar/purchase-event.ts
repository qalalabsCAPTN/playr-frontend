/**
 * NECTAR event bridge for platform `playr`.
 * POST /v1/events with HMAC — NECTAR outage must never fail the order.
 */
import { createHmac } from 'crypto';
import { logEvent } from '@/lib/logger';

export type PurchaseCompletedEvent = {
  eventId: string;
  eventType: 'purchase.completed';
  version: number;
  timestamp: string;
  actorUserId: string;
  platform: 'playr';
  payload: {
    orderId: string;
    orderTotal: number;
    currency: 'INR';
    isFirstOrder: boolean;
    siteId: 'playr';
  };
};

const emitted = new Set<string>();

function getNectarConfig(): { baseUrl: string; token: string } | null {
  const baseUrl =
    process.env.NECTAR_API_URL?.trim() ||
    process.env.NECTAR_CORE_API_URL?.trim() ||
    '';
  const token =
    process.env.NECTAR_SIGNING_SECRET?.trim() ||
    process.env.NECTAR_PLATFORM_TOKEN?.trim() ||
    '';
  if (!baseUrl || !token) return null;
  if (/localhost|127\.0\.0\.1/.test(baseUrl) && process.env.NODE_ENV === 'production') {
    return null;
  }
  return { baseUrl: baseUrl.replace(/\/$/, ''), token };
}

export async function deliverNectarEvent(event: Record<string, unknown>): Promise<{
  ok: boolean;
  status?: number;
  duplicate?: boolean;
  error?: string;
}> {
  const config = getNectarConfig();
  if (!config) return { ok: false, error: 'NECTAR not configured' };

  const body = JSON.stringify(event);
  const signature = 'sha256=' + createHmac('sha256', config.token).update(body).digest('hex');

  try {
    const res = await fetch(`${config.baseUrl}/v1/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Nectar-Platform': 'playr',
        'X-Nectar-Token': config.token,
        'X-Nectar-Signature': signature,
      },
      body,
      signal: AbortSignal.timeout(8000),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof json === 'object' && json ? JSON.stringify(json).slice(0, 300) : `HTTP ${res.status}`,
      };
    }

    const dup =
      (json && typeof json === 'object' && (json as { status?: string }).status === 'duplicate') ||
      res.status === 409;

    return { ok: true, status: res.status, duplicate: Boolean(dup) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'outage' };
  }
}

export async function emitPurchaseCompleted(params: {
  orderId: string;
  userId: string | null | undefined;
  orderTotal: number;
  isFirstOrder?: boolean;
}): Promise<{ emitted: boolean; skipped?: string; duplicate?: boolean }> {
  if (!params.userId) {
    logEvent('info', 'nectar.purchase.skipped_guest', { orderId: params.orderId });
    return { emitted: false, skipped: 'guest' };
  }

  if (emitted.has(params.orderId)) {
    logEvent('info', 'nectar.purchase.idempotent_skip', { orderId: params.orderId });
    return { emitted: false, skipped: 'duplicate', duplicate: true };
  }

  const event: PurchaseCompletedEvent = {
    eventId: params.orderId,
    eventType: 'purchase.completed',
    version: 1,
    timestamp: new Date().toISOString(),
    actorUserId: params.userId,
    platform: 'playr',
    payload: {
      orderId: params.orderId,
      orderTotal: params.orderTotal,
      currency: 'INR',
      isFirstOrder: params.isFirstOrder ?? false,
      siteId: 'playr',
    },
  };

  const result = await deliverNectarEvent(event as unknown as Record<string, unknown>);
  if (!result.ok) {
    logEvent('error', 'nectar.purchase.failed', {
      orderId: params.orderId,
      status: result.status ?? null,
      error: result.error ?? null,
    });
    return { emitted: false, skipped: result.error || 'http_error' };
  }

  emitted.add(params.orderId);
  logEvent('info', 'nectar.purchase.emitted', {
    orderId: params.orderId,
    duplicate: result.duplicate || false,
  });
  return { emitted: true, duplicate: result.duplicate };
}
