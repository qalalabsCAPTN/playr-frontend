import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/me — proves session has durable admin role or ADMIN_EMAILS allowlist. */
export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  return NextResponse.json({
    ok: true,
    platform: 'playr',
    actor: {
      id: gate.actor.id,
      email: gate.actor.email,
      role: gate.actor.role,
    },
  });
}
