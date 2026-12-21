/**
 * Structured production logger — never logs secrets.
 */

const REDACT_KEYS = new Set([
  'password',
  'salt',
  'secret',
  'token',
  'authorization',
  'cookie',
  'EASEBUZZ_SALT',
  'EASEBUZZ_MERCHANT_KEY',
  'GCR_SERVICE_ROLE_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'CRON_SECRET',
  'NECTAR_SIGNING_SECRET',
  'SMTP_PASSWORD',
]);

function sanitize(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (REDACT_KEYS.has(k) || /secret|password|salt|token/i.test(k)) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = v;
    }
  }
  return out;
}

export type LogLevel = 'info' | 'warn' | 'error';

export function logEvent(
  level: LogLevel,
  event: string,
  meta?: Record<string, unknown>
): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    event,
    brand: process.env.NEXT_PUBLIC_BRAND_ID || 'playr',
    platform: 'playr',
    ...sanitize(meta),
  };
  const line = JSON.stringify(payload);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}
