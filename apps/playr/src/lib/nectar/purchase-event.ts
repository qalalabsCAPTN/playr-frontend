/**
 * NECTAR event bridge for platform `playr`.
 * POST /v1/events (also /api/events) with HMAC — NECTAR outage must never fail the order.
 */
import { createHmac } from 'crypto';
import { getNectarCoreConfig } from '@/lib/nectar/config';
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
    /** Grand total in rupees (display / legacy). */
    orderTotal: number;
    /** Payment amount in paise — Core grantor preferred key. */
    amount_paise: number;
    /** CamelCase alias for Core grantor. */
    amountPaise: number;
    currency: 'INR';
    isFirstOrder: boolean;
    siteId: 'playr';
  };
};

/**
 * PlayR `orders.grand_total` is rupees. Core reward policy needs paise:
 * SPRR = floor(amount_paise / 100), XP = floor(amount_paise / 50).
 */
export function toAmountPaise(orderTotalRupees: number): number {
  const rupees = Number(orderTotalRupees);
  if (!Number.isFinite(rupees) || rupees <= 0) return 0;
  return Math.round(rupees * 100);
}

const emitted = new Set<string>();

export function nectarHmacSignature(body: string, secret: string): string {
  return 'sha256=' + createHmac('sha256', secret).update(body).digest('hex');
}

export async function deliverNectarEvent(event: Record<string, unknown>): Promise<{
  ok: boolean;
  status?: number;
  duplicate?: boolean;
  error?: string;
}> {
  const config = getNectarCoreConfig();
  if (!config) return { ok: false, error: 'NECTAR not configured' };

  const body = JSON.stringify(event);
  const signature = nectarHmacSignature(body, config.token);
  const headers = {
    'Content-Type': 'application/json',
    'X-Nectar-Platform': 'playr',
    'X-Nectar-Token': config.token,
    'X-Nectar-Signature': signature,
  };

  // Core App Router serves /api/events; source rewrite also exposes /v1/events.
  const paths = ['/api/events', '/v1/events'] as const;
  let lastError = 'http_error';
  let lastStatus: number | undefined;

  for (const path of paths) {
    try {
      const res = await fetch(`${config.baseUrl}${path}`, {
        method: 'POST',
        headers,
        body,
        signal: AbortSignal.timeout(8000),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        lastStatus = res.status;
        lastError =
          typeof json === 'object' && json
            ? JSON.stringify(json).slice(0, 300)
            : `HTTP ${res.status}`;
        if (res.status === 404 && path === '/api/events') continue;
        return { ok: false, status: lastStatus, error: lastError };
      }

      const dup =
        (json && typeof json === 'object' && (json as { status?: string }).status === 'duplicate') ||
        res.status === 409;

      return { ok: true, status: res.status, duplicate: Boolean(dup) };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'outage';
      if (path === '/api/events') continue;
      return { ok: false, error: lastError };
    }
  }

  return { ok: false, status: lastStatus, error: lastError };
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

  const amountPaise = toAmountPaise(params.orderTotal);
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
      amount_paise: amountPaise,
      amountPaise,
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
