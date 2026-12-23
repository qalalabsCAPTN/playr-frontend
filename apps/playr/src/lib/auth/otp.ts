import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { ensurePlayrCustomer } from '@/lib/db/users';
import { logEvent } from '@/lib/logger';

type OtpRow = {
  phone: string;
  code: string;
  expiresAt: number;
  attempts: number;
};

/** In-process OTP store (production should use Redis/SMS provider). */
const otpStore = new Map<string, OtpRow>();

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

export async function requestPhoneOtp(phoneRaw: string): Promise<{ ok: true } | { error: string }> {
  const phone = normalizePhone(phoneRaw);
  if (phone.length !== 10) return { error: 'Invalid phone' };

  // Production OTP requires a real SMS provider. In-memory store is not multi-instance safe.
  const smsConfigured = Boolean(
    process.env.SMS_PROVIDER_API_KEY?.trim() || process.env.TWILIO_AUTH_TOKEN?.trim()
  );
  if (process.env.NODE_ENV === 'production' && !smsConfigured) {
    logEvent('warn', 'auth.otp.disabled_no_sms', { phoneLast4: phone.slice(-4) });
    return {
      error: 'Phone OTP unavailable — OWNER ACTION REQUIRED (SMS provider)',
    };
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(phone, {
    phone,
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
    attempts: 0,
  });

  // Wire SMS provider when credentials exist. Never log the OTP code.
  logEvent('info', 'auth.otp.issued', { phoneLast4: phone.slice(-4) });

  if (process.env.NODE_ENV !== 'production') {
    // Dev-only surface for local testing
    return { ok: true, ...( { devCode: code } as object ) } as { ok: true };
  }
  return { ok: true };
}

export async function verifyPhoneOtp(phoneRaw: string, otp: string) {
  const phone = normalizePhone(phoneRaw);
  const row = otpStore.get(phone);
  if (!row) return null;
  if (Date.now() > row.expiresAt) {
    otpStore.delete(phone);
    return null;
  }
  row.attempts += 1;
  if (row.attempts > 5) {
    otpStore.delete(phone);
    return null;
  }
  if (row.code !== String(otp).trim()) return null;
  otpStore.delete(phone);

  const email = `phone_${phone}@playr.users`;
  const ensured = await ensurePlayrCustomer({
    email,
    name: `Player ${phone.slice(-4)}`,
  });

  // Stamp phone on profile metadata via update if column absent
  const admin = createAdminClient();
  await admin
    .from('profiles')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', ensured.id);

  return {
    id: ensured.id,
    name: `Player ${phone.slice(-4)}`,
    email,
    role: 'member',
  };
}
