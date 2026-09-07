/**
 * Environment validation for PlayR production.
 * Never logs secret values — presence only.
 */

const CORE_ENV_VARS = {
  AUTH_SECRET: 'NextAuth signing secret (server-only)',
} as const;

const PRODUCTION_ENV_VARS = {
  EASEBUZZ_MERCHANT_KEY: 'Easebuzz merchant key (server-only)',
  EASEBUZZ_SALT: 'Easebuzz salt (server-only)',
  EASEBUZZ_ENV: 'Easebuzz environment (test|prod)',
  NEXT_PUBLIC_SITE_URL: 'Canonical production site URL',
  NEXT_PUBLIC_BRAND_ID: 'Brand identifier (must be playr)',
} as const;

const OPTIONAL_ENV_VARS = {
  CRON_SECRET: 'Shared secret for cron HTTP invoke',
  NECTAR_API_URL: 'NECTAR API base URL',
  NECTAR_SIGNING_SECRET: 'NECTAR platform signing secret (server-only)',
  UNICOMMERCE_API_URL: 'Unicommerce API URL',
  UNICOMMERCE_USERNAME: 'Unicommerce username',
  UNICOMMERCE_PASSWORD: 'Unicommerce password',
  UNICOMMERCE_FACILITY_CODE: 'Unicommerce facility',
  UNICOMMERCE_CHANNEL_CODE: 'Unicommerce channel (PlayR-specific)',
  UNICOMMERCE_WEBHOOK_SECRET: 'Unicommerce webhook secret',
  SMTP_HOST: 'SMTP host',
  SMTP_PORT: 'SMTP port',
  SMTP_USER: 'SMTP user',
  SMTP_PASSWORD: 'SMTP password',
  TRANSACTIONAL_FROM_EMAIL: 'From address',
  SENTRY_DSN: 'Sentry DSN',
  NEXT_PUBLIC_SUPABASE_URL: 'Supabase URL (when SoR migrated)',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'Supabase anon key',
  SUPABASE_SERVICE_ROLE_KEY: 'Supabase service role',
  SHIPPING_DOMESTIC_INR: 'Domestic shipping INR',
  SHIPPING_FREE_OVER_INR: 'Free shipping threshold',
  SHIPPING_INTL_INR: 'International shipping INR',
  GST_APPAREL_RATE: 'Default apparel GST %',
} as const;

export type EnvCheckResult = {
  valid: boolean;
  missing: string[];
  warnings: string[];
};

function collectMissing(vars: Record<string, string>): string[] {
  const missing: string[] = [];
  for (const [key, description] of Object.entries(vars)) {
    if (!process.env[key]?.trim()) {
      missing.push(`${key} (${description})`);
    }
  }
  return missing;
}

export function validateEnvironment(): EnvCheckResult {
  const missing = collectMissing(CORE_ENV_VARS);
  const warnings: string[] = [];

  const brand = process.env.NEXT_PUBLIC_BRAND_ID?.trim();
  if (brand && brand !== 'playr') {
    warnings.push(`NEXT_PUBLIC_BRAND_ID should be "playr" (got "${brand}")`);
  }

  if (missing.length > 0 && process.env.NODE_ENV === 'production') {
    throw new Error(
      '[Env Validation] MISSING CORE ENV VARS — blocked:\n  ' + missing.join('\n  ')
    );
  }

  if (missing.length > 0) {
    console.warn('[Env Validation] Missing core env in development:\n  ' + missing.join('\n  '));
  }

  return { valid: missing.length === 0, missing, warnings };
}

export function validateRuntime(): EnvCheckResult {
  const missing = collectMissing(PRODUCTION_ENV_VARS);
  const warnings = collectMissing(OPTIONAL_ENV_VARS);

  if (process.env.EASEBUZZ_ENV && !['test', 'prod'].includes(process.env.EASEBUZZ_ENV.trim())) {
    warnings.push(`EASEBUZZ_ENV must be 'test' or 'prod'`);
  }

  const brand = process.env.NEXT_PUBLIC_BRAND_ID?.trim() || 'playr';
  if (brand !== 'playr') {
    missing.push('NEXT_PUBLIC_BRAND_ID must equal playr');
  }

  if (missing.length > 0 && process.env.NODE_ENV === 'production') {
    console.error('[Env Validation] MISSING PRODUCTION ENV VARS:\n  ' + missing.join('\n  '));
  }

  return { valid: missing.length === 0, missing, warnings };
}

/** Presence-only — never returns secret values. */
export function launchEnvPresence(): Record<string, 'SET' | 'MISSING' | 'INVALID'> {
  const ease = process.env.EASEBUZZ_ENV?.trim();
  return {
    AUTH_SECRET: process.env.AUTH_SECRET ? 'SET' : 'MISSING',
    EASEBUZZ_MERCHANT_KEY: process.env.EASEBUZZ_MERCHANT_KEY ? 'SET' : 'MISSING',
    EASEBUZZ_SALT: process.env.EASEBUZZ_SALT ? 'SET' : 'MISSING',
    EASEBUZZ_ENV: !ease
      ? 'MISSING'
      : ['test', 'prod'].includes(ease)
        ? 'SET'
        : 'INVALID',
    CRON_SECRET: process.env.CRON_SECRET ? 'SET' : 'MISSING',
    NECTAR_API_URL: process.env.NECTAR_API_URL ? 'SET' : 'MISSING',
    NECTAR_SIGNING_SECRET:
      process.env.NECTAR_SIGNING_SECRET || process.env.NECTAR_PLATFORM_TOKEN
        ? 'SET'
        : 'MISSING',
    UNICOMMERCE_API_URL: process.env.UNICOMMERCE_API_URL ? 'SET' : 'MISSING',
    UNICOMMERCE_CHANNEL_CODE: process.env.UNICOMMERCE_CHANNEL_CODE ? 'SET' : 'MISSING',
    SENTRY_DSN: process.env.SENTRY_DSN ? 'SET' : 'MISSING',
    SMTP_HOST: process.env.SMTP_HOST ? 'SET' : 'MISSING',
    TRANSACTIONAL_FROM_EMAIL:
      process.env.TRANSACTIONAL_FROM_EMAIL || process.env.SMTP_FROM ? 'SET' : 'MISSING',
    SUPABASE:
      process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
        ? 'SET'
        : 'MISSING',
    NEXT_PUBLIC_BRAND_ID:
      (process.env.NEXT_PUBLIC_BRAND_ID || 'playr') === 'playr' ? 'SET' : 'INVALID',
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ? 'SET' : 'MISSING',
  };
}
