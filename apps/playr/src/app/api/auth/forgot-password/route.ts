import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createPasswordResetToken } from '@/lib/auth/password-reset';
import { sendTransactionalEmail } from '@/lib/email/smtp';
import { getPublicSiteUrl } from '@/lib/site-url';
import { logEvent } from '@/lib/logger';

export const runtime = 'nodejs';

const GENERIC = 'If an account exists for that email, a reset link is on its way.';

export async function POST(req: Request) {
  let body: { email?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Expected JSON body' }, { status: 400 });
  }

  const email = String(body.email || '').trim().toLowerCase();
  if (!email.includes('@')) {
    return NextResponse.json({ error: 'Enter a valid email' }, { status: 400 });
  }

  const token = createPasswordResetToken(email);
  const site = getPublicSiteUrl();
  if (!token || !site.url) {
    return NextResponse.json(
      { error: 'Password reset is not configured' },
      { status: 503 }
    );
  }

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD;
  const from = process.env.TRANSACTIONAL_FROM_EMAIL || process.env.SMTP_FROM;
  if (!host || !user || !pass || !from) {
    return NextResponse.json(
      { error: 'Password reset email is not configured' },
      { status: 503 }
    );
  }

  try {
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('id, email')
      .ilike('email', email)
      .maybeSingle();

    if (profile?.id) {
      const link = `${site.url}/reset-password?token=${encodeURIComponent(token)}`;
      await sendTransactionalEmail({
        to: email,
        subject: 'Reset your playR password',
        text: `Reset your playR password (link expires in 30 minutes): ${link}`,
        html: `<p>Reset your playR password. This link expires in 30 minutes.</p><p><a href="${link}">Choose a new password</a></p>`,
      });
    }
  } catch (err) {
    logEvent('error', 'auth.password_reset_email_failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
  }

  return NextResponse.json({ success: true, message: GENERIC });
}
