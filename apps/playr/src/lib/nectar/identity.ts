/**
 * Link PlayR customers to NECTAR-owned universal identity.
 * PlayR supplies email + platform external id; NECTAR owns the universal userId.
 */
import { createHmac } from 'crypto';
import { getNectarCoreConfig, nectarPlatformHeaders } from '@/lib/nectar/config';
import { logEvent } from '@/lib/logger';

export type NectarIdentityLinkResult = {
  ok: boolean;
  nectarUserId?: string;
  skipped?: string;
  error?: string;
};

function hmac(body: string, secret: string): string {
  return 'sha256=' + createHmac('sha256', secret).update(body).digest('hex');
}

/**
 * Register/link identity via POST /api/identity (rewritten as /v1/identity).
 * Never throws — callers must not fail checkout/auth on NECTAR outage.
 */
export async function linkPlayrIdentityToNectar(params: {
  playrUserId: string;
  email: string;
  displayName?: string | null;
}): Promise<NectarIdentityLinkResult> {
  const config = getNectarCoreConfig();
  if (!config) return { ok: false, skipped: 'nectar_not_configured' };

  const email = params.email.trim().toLowerCase();
  if (!email || !params.playrUserId) {
    return { ok: false, skipped: 'missing_email_or_external_id' };
  }

  const payload = {
    action: 'register' as const,
    platform: 'playr',
    externalId: params.playrUserId,
    email,
    displayName: params.displayName?.trim() || email.split('@')[0],
    metadata: { siteId: 'playr', source: 'playr-storefront' },
  };
  const body = JSON.stringify(payload);
  const signature = hmac(body, config.token);

  try {
    // Prefer /api/identity (Core App Router); /v1/identity is rewrite-compatible.
    const paths = ['/api/identity', '/v1/identity'] as const;
    let lastError = 'http_error';

    for (const path of paths) {
      const res = await fetch(`${config.baseUrl}${path}`, {
        method: 'POST',
        headers: nectarPlatformHeaders({ 'X-Nectar-Signature': signature }),
        body,
        signal: AbortSignal.timeout(6000),
      });
      const json = (await res.json().catch(() => null)) as
        | { identity?: { userId?: string; id?: string }; data?: { identity?: { userId?: string } } }
        | null;

      if (res.ok) {
        const nectarUserId =
          json?.identity?.userId ||
          json?.identity?.id ||
          json?.data?.identity?.userId ||
          undefined;
        if (nectarUserId) {
          logEvent('info', 'nectar.identity.linked', {
            playrUserId: params.playrUserId,
            nectarUserId,
            path,
          });
          return { ok: true, nectarUserId };
        }
        lastError = 'missing_user_id_in_response';
        continue;
      }

      // 404 on first path → try rewrite alias
      if (res.status === 404 && path === '/api/identity') continue;
      lastError =
        typeof json === 'object' && json
          ? JSON.stringify(json).slice(0, 200)
          : `HTTP ${res.status}`;
      break;
    }

    logEvent('warn', 'nectar.identity.link_failed', {
      playrUserId: params.playrUserId,
      error: lastError,
    });
    return { ok: false, error: lastError };
  } catch (err) {
    const error = err instanceof Error ? err.message : 'outage';
    logEvent('warn', 'nectar.identity.link_outage', {
      playrUserId: params.playrUserId,
      error,
    });
    return { ok: false, error };
  }
}

/** Resolve NECTAR userId for a PlayR external id (platform link). */
export async function resolveNectarUserIdByPlayrId(
  playrUserId: string
): Promise<string | null> {
  const config = getNectarCoreConfig();
  if (!config || !playrUserId) return null;

  const qs = `platform=playr&externalId=${encodeURIComponent(playrUserId)}`;
  for (const path of [`/api/identity?${qs}`, `/v1/identity?${qs}`]) {
    try {
      const res = await fetch(`${config.baseUrl}${path}`, {
        method: 'GET',
        headers: nectarPlatformHeaders(),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        if (res.status === 404 && path.startsWith('/api/')) continue;
        return null;
      }
      const json = (await res.json().catch(() => null)) as {
        identity?: { userId?: string; id?: string };
      } | null;
      return json?.identity?.userId || json?.identity?.id || null;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Ensure link exists; return NECTAR universal id when possible.
 * Safe for purchase path — short timeout, never throws.
 */
export async function ensureNectarActorUserId(params: {
  playrUserId: string;
  email?: string | null;
  displayName?: string | null;
}): Promise<string> {
  const existing = await resolveNectarUserIdByPlayrId(params.playrUserId);
  if (existing) return existing;

  if (params.email) {
    const linked = await linkPlayrIdentityToNectar({
      playrUserId: params.playrUserId,
      email: params.email,
      displayName: params.displayName,
    });
    if (linked.nectarUserId) return linked.nectarUserId;
  }

  // Fallback: emit with PlayR id; NECTAR may resolve via platform link later.
  return params.playrUserId;
}
