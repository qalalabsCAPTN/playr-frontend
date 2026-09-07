import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { hashPasswordForStorage, verifyPassword } from '@/lib/password';
import { logEvent } from '@/lib/logger';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): boolean {
  return Boolean(value && UUID_RE.test(value));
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
      return { id: byId.id, email: byId.email || email, created: false };
    }
  }

  const { data: byEmail } = await admin
    .from('profiles')
    .select('id, email')
    .ilike('email', email)
    .maybeSingle();
  if (byEmail?.id) {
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

  // Lock privileged profile fields after trigger seed.
  await admin
    .from('profiles')
    .update({
      role: 'customer',
      full_name: params.name || email.split('@')[0],
      updated_at: new Date().toISOString(),
    })
    .eq('id', created.user.id);

  return { id: created.user.id, email, created: true };
}

export async function authenticatePlayrEmailPassword(email: string, password: string) {
  const admin = createAdminClient();
  const normalized = email.trim().toLowerCase();

  // Prefer Supabase Auth when available.
  const anonUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (anonUrl && anonKey) {
    const { createClient } = await import('@supabase/supabase-js');
    const browserish = createClient(anonUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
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
      return {
        id: data.user.id,
        email: profile?.email || data.user.email || normalized,
        name: profile?.full_name || data.user.user_metadata?.full_name || normalized,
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
