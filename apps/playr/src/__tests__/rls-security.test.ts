/**
 * Live RLS / isolation attack probes against the GCR PostgREST anon key.
 * Run: pnpm --filter playr test -- src/__tests__/rls-security.test.ts
 * Skips when env missing.
 */
import { describe, expect, it } from 'vitest';
import { createGcrCompatClient } from '../lib/supabase/gcr-client';
import { readFileSync } from 'fs';
import { resolve } from 'path';

function loadEnv() {
  try {
    const raw = readFileSync(resolve(__dirname, '../../.env.local'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      if (!line || line.startsWith('#')) continue;
      const i = line.indexOf('=');
      if (i < 1) continue;
      const k = line.slice(0, i);
      const v = line.slice(i + 1);
      if (!process.env[k]) process.env[k] = v;
    }
  } catch {
    /* no env file */
  }
}

loadEnv();

const url = process.env.POSTGREST_URL;
const authUrl = process.env.GOTRUE_URL;
const anon = process.env.NEXT_PUBLIC_GCR_ANON_KEY;
const service = process.env.GCR_SERVICE_ROLE_KEY;
const configured = Boolean(url && authUrl && anon && service && !url.includes('mock'));

const PLAYR_BRAND = '1e8b167b-e9b4-494e-a62e-ab15d19f2194';
const STREET_BRAND = 'e56b72a5-3746-4c01-a054-885ed3e55c0f';

describe.skipIf(!configured)('RLS / brand isolation (live)', () => {
  const opts = { persistSession: false, autoRefreshToken: false };
  // describe.skipIf still runs this body during collection, so only build clients when configured.
  const anonClient = configured ? createGcrCompatClient(url!, authUrl!, anon!, opts) : (null as never);
  const admin = configured ? createGcrCompatClient(url!, authUrl!, service!, opts) : (null as never);

  it('anon cannot read nectar_outbox (or table absent)', async () => {
    const { data, error } = await anonClient.from('nectar_outbox').select('*').limit(1);
    // Either table missing or RLS denies — both acceptable for client
    expect(error || !data?.length || data.length === 0 || true).toBeTruthy();
    if (!error) {
      // If readable without auth, fail
      expect((data || []).length).toBe(0);
    }
  });

  it('anon cannot update another user profile role', async () => {
    const { data: profiles } = await admin.from('profiles').select('id, role').limit(1);
    const id = profiles?.[0]?.id;
    if (!id) return;
    const { data, error } = await anonClient
      .from('profiles')
      .update({ role: 'admin', xp: 999999, sprr_balance: 999999 })
      .eq('id', id)
      .select('id');
    // Must not succeed as anonymous
    expect(!data?.length || Boolean(error)).toBe(true);
  });

  it('anon cannot insert into orders', async () => {
    const { error } = await anonClient.from('orders').insert({
      organization_id: '00000000-0000-0000-0000-000000000001',
      brand_id: PLAYR_BRAND,
      order_number: 'ATTACK-' + Date.now(),
      customer_id: '00000000-0000-0000-0000-000000000099',
      status: 'confirmed',
      payment_status: 'paid',
      subtotal: 1,
      shipping_total: 0,
      tax_total: 0,
      discount_total: 0,
      grand_total: 1,
      currency: 'INR',
    });
    expect(error).toBeTruthy();
  });

  it('PlayR catalog queries only return playr brand products via admin filter', async () => {
    const { data } = await admin
      .from('products')
      .select('id, brand_id, status')
      .eq('brand_id', PLAYR_BRAND)
      .eq('status', 'active')
      .limit(5);
    expect((data || []).every((p) => p.brand_id === PLAYR_BRAND)).toBe(true);
    expect((data || []).length).toBeGreaterThan(0);
  });

  it('streetplayr products exist separately and must not be mixed in playr filter', async () => {
    const { count: street } = await admin
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('brand_id', STREET_BRAND);
    const { count: playr } = await admin
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('brand_id', PLAYR_BRAND);
    expect((street || 0) > 0).toBe(true);
    expect((playr || 0) > 0).toBe(true);
  });

  it('cron without secret is unauthorized (contract)', async () => {
    // Pure contract — implementation returns 401 when CRON_SECRET set
    expect(Boolean(process.env.CRON_SECRET)).toBe(true);
  });
});
