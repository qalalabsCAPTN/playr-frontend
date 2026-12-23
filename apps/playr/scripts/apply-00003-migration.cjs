#!/usr/bin/env node
/**
 * Apply apps/playr/supabase/migrations/00003_playr_inventory_rpc_compat.sql
 *
 * Requires DATABASE_URL or SUPABASE_DB_URL (Postgres connection string with password).
 *
 * Usage:
 *   $env:DATABASE_URL="postgresql://postgres.[ref]:[password]@...pooler.supabase.com:6543/postgres"
 *   node scripts/apply-00003-migration.cjs
 */
const fs = require('fs');
const path = require('path');

async function main() {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      if (!line || line.startsWith('#')) continue;
      const i = line.indexOf('=');
      if (i < 1) continue;
      const k = line.slice(0, i);
      if (!process.env[k]) process.env[k] = line.slice(i + 1);
    }
  }

  const databaseUrl =
    process.env.DATABASE_URL ||
    process.env.SUPABASE_DB_URL ||
    process.env.POSTGRES_URL ||
    process.env.DIRECT_URL;

  if (!databaseUrl) {
    console.error(
      'MISSING DATABASE_URL. Supabase → Project Settings → Database → Connection string (URI).\n' +
        'Then: $env:DATABASE_URL="..."; node scripts/apply-00003-migration.cjs'
    );
    process.exit(2);
  }

  let pg;
  try {
    pg = require('pg');
  } catch {
    console.error('Install pg first: pnpm --filter playr add -D pg');
    process.exit(2);
  }

  const sqlPath = path.join(
    __dirname,
    '..',
    'supabase',
    'migrations',
    '00003_playr_inventory_rpc_compat.sql'
  );
  const sql = fs.readFileSync(sqlPath, 'utf8');
  const client = new pg.Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  try {
    await client.query(sql);
    console.log('OK applied 00003_playr_inventory_rpc_compat.sql');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('FAILED', err.message);
  process.exit(1);
});
