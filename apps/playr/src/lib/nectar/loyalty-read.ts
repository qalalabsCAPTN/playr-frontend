/**
 * Server-only NECTAR Core loyalty reads (wallet / XP / tier).
 * Platform token never leaves the server — browser calls PlayR BFF only.
 */
import 'server-only';
import { getNectarCoreConfig, nectarPlatformHeaders } from '@/lib/nectar/config';
import { ensureNectarActorUserId, resolveNectarUserIdByPlayrId } from '@/lib/nectar/identity';
import { logEvent } from '@/lib/logger';

export type NectarWalletSlice = {
  type: string;
  available: number;
  held: number;
  total: number;
};

export type NectarLoyaltySnapshot = {
  nectarUserId: string | null;
  loyaltyCoins: number;
  xp: number;
  tier: 'bronze' | 'silver' | 'gold' | 'elite';
  wallets: NectarWalletSlice[];
  source: 'nectar' | 'unavailable';
};

type CoreWalletResponse =
  | {
      ok?: boolean;
      data?: {
        userId?: string;
        balance?: number | { available?: number; total?: number };
        wallets?: Array<{
          type?: string;
          wallet_type?: string;
          available?: number;
          held?: number;
          total?: number;
        }>;
      };
      wallets?: Array<{
        type?: string;
        wallet_type?: string;
        available?: number;
        held?: number;
        total?: number;
      }>;
    }
  | null;

function asNumber(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** PlayR storefront tier thresholds (XP-based). */
export function tierFromXp(xp: number): 'bronze' | 'silver' | 'gold' | 'elite' {
  if (xp >= 5000) return 'elite';
  if (xp >= 2000) return 'gold';
  if (xp >= 500) return 'silver';
  return 'bronze';
}

export function nextTierPoints(tier: NectarLoyaltySnapshot['tier']): number {
  if (tier === 'bronze') return 500;
  if (tier === 'silver') return 2000;
  if (tier === 'gold') return 5000;
  return 10000;
}

async function fetchCoreWallets(nectarUserId: string): Promise<NectarWalletSlice[]> {
  const config = getNectarCoreConfig();
  if (!config) return [];

  const qs = `userId=${encodeURIComponent(nectarUserId)}`;
  const paths = [`/api/wallet?${qs}`, `/v1/wallet?${qs}`] as const;

  for (const path of paths) {
    try {
      const res = await fetch(`${config.baseUrl}${path}`, {
        method: 'GET',
        headers: nectarPlatformHeaders(),
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) {
        if (res.status === 404 && path.startsWith('/api/')) continue;
        return [];
      }
      const json = (await res.json().catch(() => null)) as CoreWalletResponse;
      const raw =
        json?.data?.wallets ||
        json?.wallets ||
        (json?.data?.balance != null
          ? [
              {
                type: 'points',
                available:
                  typeof json.data.balance === 'number'
                    ? json.data.balance
                    : asNumber(json.data.balance?.available ?? json.data.balance?.total),
                held: 0,
                total:
                  typeof json.data.balance === 'number'
                    ? json.data.balance
                    : asNumber(json.data.balance?.total ?? json.data.balance?.available),
              },
            ]
          : []);

      return (raw || []).map((w) => ({
        type: String(w.type || w.wallet_type || 'points'),
        available: Math.max(0, Math.floor(asNumber(w.available))),
        held: Math.max(0, Math.floor(asNumber(w.held))),
        total: Math.max(0, Math.floor(asNumber(w.total ?? w.available))),
      }));
    } catch (err) {
      logEvent('warn', 'nectar.wallet.read_failed', {
        nectarUserId,
        error: err instanceof Error ? err.message : 'outage',
        path,
      });
      if (path.startsWith('/api/')) continue;
      return [];
    }
  }
  return [];
}

function pickBalance(wallets: NectarWalletSlice[], types: string[]): number {
  for (const type of types) {
    const hit = wallets.find((w) => w.type === type);
    if (hit) return hit.available;
  }
  return 0;
}

/**
 * Resolve PlayR profile → NECTAR wallets. Safe defaults when Core is down.
 */
export async function readNectarLoyaltyForPlayrUser(params: {
  playrUserId: string;
  email?: string | null;
  displayName?: string | null;
}): Promise<NectarLoyaltySnapshot> {
  const empty: NectarLoyaltySnapshot = {
    nectarUserId: null,
    loyaltyCoins: 0,
    xp: 0,
    tier: 'bronze',
    wallets: [],
    source: 'unavailable',
  };

  if (!params.playrUserId || !getNectarCoreConfig()) return empty;

  let nectarUserId: string | null = null;
  try {
    nectarUserId = await resolveNectarUserIdByPlayrId(params.playrUserId);
    if (!nectarUserId && params.email) {
      nectarUserId = await ensureNectarActorUserId({
        playrUserId: params.playrUserId,
        email: params.email,
        displayName: params.displayName,
      });
      // ensureNectarActorUserId falls back to playr id — only treat as Core id if resolve works
      const resolved = await resolveNectarUserIdByPlayrId(params.playrUserId);
      nectarUserId = resolved;
    }
  } catch {
    return empty;
  }

  if (!nectarUserId) return empty;

  const wallets = await fetchCoreWallets(nectarUserId);
  const loyaltyCoins = pickBalance(wallets, ['loyalty_coins', 'points', 'credits', 'sprr']);
  const xp = pickBalance(wallets, ['xp']);
  const tier = tierFromXp(xp);

  return {
    nectarUserId,
    loyaltyCoins,
    xp,
    tier,
    wallets,
    source: 'nectar',
  };
}
