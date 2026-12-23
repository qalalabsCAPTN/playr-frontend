import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { readPasswordResetToken } from '@/lib/auth/password-reset';
import { hashPasswordForStorage } from '@/lib/password';
import { logEvent } from '@/lib/logger';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  let body: { token?: string; password?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Expected JSON body' }, { status: 400 });
  }

  const password = String(body.password || '');
  if (password.length < 8) {
    return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
  }

  const parsed = readPasswordResetToken(String(body.token || ''));
  if (!parsed) {
    return NextResponse.json({ error: 'Reset link is invalid or expired' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .ilike('email', parsed.email)
    .maybeSingle();

  if (!profile?.id) {
    return NextResponse.json({ error: 'Reset link is invalid or expired' }, { status: 400 });
  }

  const { error } = await admin.auth.admin.updateUserById(profile.id, {
    password,
    user_metadata: { password_hash: hashPasswordForStorage(password) },
  });

  if (error) {
    logEvent('error', 'auth.password_reset_failed', { error: error.message });
    return NextResponse.json({ error: 'Could not update password' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
