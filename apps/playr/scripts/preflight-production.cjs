#!/usr/bin/env node
/**
 * PlayR production preflight — presence + schema probes only.
 * Never prints secret values.
 *
 * Usage (from apps/playr):
 *   node scripts/preflight-production.cjs
 */
const fs = require('fs');
const path = require('path');

function loadEnvLocal() {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 1) continue;
    const k = line.slice(0, i);
    if (!process.env[k]) process.env[k] = line.slice(i + 1).replace(/^["']|["']$/g, '');
  }
}

function present(key) {
  return Boolean(process.env[key] && String(process.env[key]).trim());
}

async function restGet(base, key, table) {
  const url = `${base.replace(/\/$/, '')}/rest/v1/${table}?select=*&limit=1`;
  const res = await fetch(url, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Prefer: 'count=exact',
    },
  });
  const text = await res.text();
  let code = null;
  try {
    code = JSON.parse(text)?.code || null;
  } catch {
    /* ignore */
  }
  return { status: res.status, code, snippet: text.slice(0, 120) };
}

async function main() {
  loadEnvLocal();
  const report = {
    timestamp: new Date().toISOString(),
    brand: process.env.NEXT_PUBLIC_BRAND_ID || 'playr',
    env: {},
    schema: {},
    blockers: [],
  };

  const keys = [
    'AUTH_SECRET',
    'NEXT_PUBLIC_SITE_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'DATABASE_URL',
    'SUPABASE_DB_URL',
    'EASEBUZZ_MERCHANT_KEY',
    'EASEBUZZ_SALT',
    'EASEBUZZ_ENV',
    'NECTAR_API_URL',
    'NECTAR_SIGNING_SECRET',
    'PLATFORM_TOKEN_PLAYR',
    'UNICOMMERCE_API_URL',
    'UNICOMMERCE_CHANNEL_CODE',
    'SMTP_HOST',
    'SENTRY_DSN',
    'CRON_SECRET',
    'DEMO_INVENTORY_MODE',
  ];
  for (const k of keys) {
    report.env[k] = present(k) ? 'SET' : 'MISSING';
  }

  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !service) {
    report.blockers.push('Supabase URL/service role missing — cannot probe schema');
  } else {
    const tables = [
      'nectar_outbox',
      'integration_events',
      'playr_payment_events',
      'payment_events',
      'inventory',
      'orders',
      'profiles',
      'inventory_reservations',
    ];
    for (const t of tables) {
      report.schema[t] = await restGet(base, service, t);
    }
    if (report.schema.nectar_outbox?.code === 'PGRST205') {
      report.blockers.push('Apply migrations 00003+00004 — nectar_outbox missing from PostgREST');
    }
    if (report.schema.integration_events?.code === 'PGRST205') {
      report.blockers.push('Apply migration 00004 — integration_events missing');
    }
    if (report.schema.playr_payment_events?.code === 'PGRST205') {
      report.blockers.push('Apply migration 00004 — playr_payment_events missing (live payment_events is Stripe-shaped)');
    }
  }

  if (!present('DATABASE_URL') && !present('SUPABASE_DB_URL')) {
    report.blockers.push('DATABASE_URL missing — cannot apply SQL from this machine');
  }
  if (!present('EASEBUZZ_MERCHANT_KEY') || !present('EASEBUZZ_SALT')) {
    report.blockers.push('PlayR Easebuzz merchant key/salt missing (do not use streetplayr-easebuzz-*)');
  }
  if (!present('NECTAR_API_URL')) {
    report.blockers.push('NECTAR_API_URL missing — need Events API with POST /v1/events → 202 JSON');
  }

  const outPath = path.join(__dirname, '..', '..', '..', 'PLAYR_PREFLIGHT_EVIDENCE.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  console.log(`\nWrote ${outPath}`);
  process.exit(report.blockers.length ? 2 : 0);
}

main().catch((err) => {
  console.error('FAILED', err.message);
  process.exit(1);
});
