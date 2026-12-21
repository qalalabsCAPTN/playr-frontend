import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { hashPasswordForStorage, verifyPassword } from '@/lib/password';
import { logEvent } from '@/lib/logger';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): boolean {
  return Boolean(value && UUID_RE.test(value));
}

/** Link only when Core has no playr externalId yet — never blocks auth. */
function scheduleNectarIdentityLink(params: {
  playrUserId: string;
  email: string;
  displayName?: string | null;
}): void {
  void import('@/lib/nectar/identity')
    .then(async ({ resolveNectarUserIdByPlayrId, linkPlayrIdentityToNectar }) => {
      const existing = await resolveNectarUserIdByPlayrId(params.playrUserId);
      if (existing) return;
      await linkPlayrIdentityToNectar(params);
    })
    .catch(() => undefined);
}

/**
 * Resolve a PlayR storefront identity to a Supabase auth/profile UUID.
 * Creates the auth user if missing (service role). Role is always member/customer.
 */
export async function ensurePlayrCustomer(params: {
  email: string;
  name?: string | null;
  sessionUserId?: string | null;
  passwordPlain?: string | null;
}): Promise<{ id: string; email: string; created: boolean }> {
  const email = params.email.trim().toLowerCase();
  if (!email) throw new Error('email required');

  const admin = createAdminClient();

  if (params.sessionUserId && isUuid(params.sessionUserId)) {
    const { data: byId } = await admin
      .from('profiles')
      .select('id, email')
      .eq('id', params.sessionUserId)
      .maybeSingle();
    if (byId?.id) {
      scheduleNectarIdentityLink({
        playrUserId: byId.id,
        email: byId.email || email,
        displayName: params.name,
      });
      return { id: byId.id, email: byId.email || email, created: false };
    }
  }

  const { data: byEmail } = await admin
    .from('profiles')
    .select('id, email')
    .ilike('email', email)
    .maybeSingle();
  if (byEmail?.id) {
    scheduleNectarIdentityLink({
      playrUserId: byEmail.id,
      email: byEmail.email || email,
      displayName: params.name,
    });
    return { id: byEmail.id, email: byEmail.email || email, created: false };
  }

  const password =
    params.passwordPlain && params.passwordPlain.length >= 8
      ? params.passwordPlain
      : `playr-tmp-${Math.random().toString(36).slice(2)}A1!`;

  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: params.name || email.split('@')[0],
      role: 'member',
      platform: 'playr',
      password_hash: hashPasswordForStorage(password),
    },
  });

  if (error || !created.user?.id) {
    logEvent('error', 'auth.ensure_customer_failed', { error: error?.message, email });
    throw new Error(error?.message || 'Failed to create customer');
  }

  // Lock privileged profile fields after trigger seed (schema: member|admin|super_admin).
  await admin
    .from('profiles')
    .update({
      role: 'member',
      full_name: params.name || email.split('@')[0],
      updated_at: new Date().toISOString(),
    })
    .eq('id', created.user.id);

  scheduleNectarIdentityLink({
    playrUserId: created.user.id,
    email,
    displayName: params.name,
  });

  return { id: created.user.id, email, created: true };
}

export async function authenticatePlayrEmailPassword(email: string, password: string) {
  const admin = createAdminClient();
  const normalized = email.trim().toLowerCase();

  // Prefer GCR GoTrue / Supabase Auth when available.
  const { createGcrCompatClient, resolveGcrAnonKey, resolveGcrAuthUrl, resolveGcrRestUrl } = await import(
    '@/lib/supabase/gcr-client'
  );
  const restUrl = resolveGcrRestUrl();
  const authUrl = resolveGcrAuthUrl() || restUrl;
  const anonKey = resolveGcrAnonKey();
  if (restUrl && authUrl && anonKey) {
    const browserish = createGcrCompatClient(restUrl, authUrl, anonKey, {
      persistSession: false,
      autoRefreshToken: false,
    });
    const { data, error } = await browserish.auth.signInWithPassword({
      email: normalized,
      password,
    });
    if (!error && data.user) {
      const { data: profile } = await admin
        .from('profiles')
        .select('id, email, full_name, role')
        .eq('id', data.user.id)
        .maybeSingle();
      const email = profile?.email || data.user.email || normalized;
      const name =
        profile?.full_name || data.user.user_metadata?.full_name || normalized;
      scheduleNectarIdentityLink({
        playrUserId: data.user.id,
        email,
        displayName: name,
      });
      return {
        id: data.user.id,
        email,
        name,
        role: 'member' as const,
      };
    }
  }

  // Legacy JSON users — migrate into Supabase on successful verify.
  try {
    const { getDbUserByEmail } = await import('@playr/nectar-core');
    const legacy = await getDbUserByEmail(normalized);
    if (legacy && verifyPassword(legacy.password, password)) {
      const ensured = await ensurePlayrCustomer({
        email: normalized,
        name: `${legacy.firstName || ''} ${legacy.lastName || ''}`.trim(),
        passwordPlain: password,
      });
      return {
        id: ensured.id,
        email: normalized,
        name: `${legacy.firstName || ''} ${legacy.lastName || ''}`.trim() || normalized,
        role: 'member' as const,
      };
    }
  } catch (err) {
    logEvent('warn', 'auth.legacy_lookup_failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
  }

  return null;
}

/** Storefront profile for a Supabase customer when the legacy JSON user store has no row. */
export async function getPlayrProfileView(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from('profiles')
    .select('id, email, full_name, created_at')
    .eq('id', userId)
    .maybeSingle();
  if (!data?.id) return null;
  const parts = String(data.full_name || data.email || 'Member').trim().split(/\s+/);
  const created = data.created_at ? new Date(data.created_at) : new Date();
  const email = (data.email as string) || '';

  let xp = 0;
  let walletBalance = 0;
  let rewardsPoints = 0;
  let tier: 'bronze' | 'silver' | 'gold' | 'elite' = 'bronze';
  try {
    const { readNectarLoyaltyForPlayrUser } = await import('@/lib/nectar/loyalty-read');
    const loyalty = await readNectarLoyaltyForPlayrUser({
      playrUserId: data.id as string,
      email,
      displayName: data.full_name as string | null,
    });
    xp = loyalty.xp;
    walletBalance = loyalty.loyaltyCoins;
    rewardsPoints = loyalty.loyaltyCoins;
    tier = loyalty.tier;
  } catch {
    /* Core outage — zeros are fine for storefront */
  }

  return {
    id: data.id as string,
    firstName: parts[0] || 'Member',
    lastName: parts.slice(1).join(' '),
    email,
    phone: '',
    memberSince: Number.isNaN(created.getFullYear()) ? new Date().getFullYear() : created.getFullYear(),
    xp,
    walletBalance,
    rewardsPoints,
    tier,
    addresses: [] as Array<{ id: string; label: string; address: string }>,
  };
}
