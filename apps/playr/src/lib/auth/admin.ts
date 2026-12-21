import 'server-only';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { isAdminRole, type AdminRole } from '@/lib/auth/roles';

export type { AdminRole };
export { isAdminRole };
export type AdminActor = { id: string; email: string; role: AdminRole };

function parseAdminEmailAllowlist(): string[] {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Resolve admin actor from NextAuth session + durable profile role (or ADMIN_EMAILS allowlist).
 * JWT never carries elevated roles — DB / allowlist is the source of truth.
 */
export async function resolveAdminActor(): Promise<AdminActor | null> {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const email = session?.user?.email?.trim().toLowerCase() || '';
  if (!userId && !email) return null;

  const allowlist = parseAdminEmailAllowlist();
  if (email && allowlist.includes(email)) {
    return { id: userId || email, email, role: 'admin' };
  }

  if (!userId) return null;

  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('profiles')
      .select('id, email, role')
      .eq('id', userId)
      .maybeSingle();

    if (data && isAdminRole(data.role)) {
      return {
        id: data.id,
        email: (data.email || email || '').toLowerCase(),
        role: data.role,
      };
    }
  } catch {
    /* Supabase unavailable — deny */
  }

  return null;
}

export async function requireAdmin(): Promise<
  { ok: true; actor: AdminActor } | { ok: false; response: NextResponse }
> {
  const actor = await resolveAdminActor();
  if (!actor) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden — admin role required' }, { status: 403 }),
    };
  }
  return { ok: true, actor };
}

/** True when CRON_SECRET bearer matches (ops sync endpoints). */
export function authorizeAdminOpsSecret(req: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get('authorization') || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7) : '';
  return bearer === secret;
}
