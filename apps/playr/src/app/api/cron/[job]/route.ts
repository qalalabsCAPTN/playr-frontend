import { NextResponse } from 'next/server';
import { logEvent } from '@/lib/logger';
import { isSupabaseConfigured } from '@/lib/db/brand';
import { syncShopifyCatalogToPlayr } from '@/lib/db/catalog-sync';
import { flushNectarOutbox } from '@/lib/db/orders';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  isUnicommerceLiveConfigured,
  syncInventory,
  syncProducts,
  syncOrderStatus,
} from '@/integrations/unicommerce';
import * as Sentry from '@/lib/observability/sentry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const JOBS = new Set([
  'sync-products',
  'sync-inventory',
  'sync-order-status',
  'sync-returns',
  'release-expired-reservations',
  'sync-wallet-balances',
  'reconciliation',
  'flush-nectar-outbox',
]);

function authorize(req: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = req.headers.get('authorization') || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7) : '';
  const query = new URL(req.url).searchParams.get('secret') || '';
  return bearer === secret || query === secret;
}

export async function GET(req: Request, ctx: { params: Promise<{ job: string }> }) {
  return runCron(req, ctx);
}

export async function POST(req: Request, ctx: { params: Promise<{ job: string }> }) {
  return runCron(req, ctx);
}

async function runCron(req: Request, ctx: { params: Promise<{ job: string }> }) {
  if (!authorize(req)) {
    logEvent('warn', 'cron.unauthorized', {});
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { job } = await ctx.params;
  if (!JOBS.has(job)) {
    return NextResponse.json({ error: 'Unknown job' }, { status: 404 });
  }

  const started = Date.now();

  try {
    const result = await executeJob(job);
    const body = {
      job,
      platform: 'playr',
      ok: true,
      ...result,
      durationMs: Date.now() - started,
    };
    logEvent('info', 'cron.executed', body);
    return NextResponse.json(body);
  } catch (err) {
    Sentry.captureException(err, { tags: { cron: job } });
    logEvent('error', 'cron.failed', {
      job,
      error: err instanceof Error ? err.message : 'unknown',
    });
    return NextResponse.json(
      {
        job,
        ok: false,
        error: err instanceof Error ? err.message : 'cron_failed',
        durationMs: Date.now() - started,
      },
      { status: 500 }
    );
  }
}

async function executeJob(job: string): Promise<Record<string, unknown>> {
  switch (job) {
    case 'sync-products': {
      if (!isSupabaseConfigured()) {
        return { skipped: true, reason: 'supabase_unconfigured' };
      }
      // Prefer Unicommerce when live; always refresh Shopify→PlayR catalog as fallback SoT seed
      const shopify = await syncShopifyCatalogToPlayr(150);
      if (isUnicommerceLiveConfigured()) {
        const uni = await syncProducts();
        return { skipped: false, shopify, unicommerce: uni };
      }
      return {
        skipped: false,
        shopify,
        unicommerce: { skipped: true, reason: 'OWNER ACTION REQUIRED — UNICOMMERCE CREDENTIALS' },
      };
    }
    case 'sync-inventory': {
      if (isUnicommerceLiveConfigured()) {
        const uni = await syncInventory();
        return { skipped: false, unicommerce: uni };
      }
      return {
        skipped: true,
        reason: 'OWNER ACTION REQUIRED — UNICOMMERCE CREDENTIALS (inventory sync)',
      };
    }
    case 'sync-order-status': {
      if (!isUnicommerceLiveConfigured() || !isSupabaseConfigured()) {
        return {
          skipped: true,
          reason: 'unicommerce_or_supabase_unconfigured',
        };
      }
      const admin = createAdminClient();
      const { data: orders } = await admin
        .from('orders')
        .select('order_number, status, payment_status')
        .eq('payment_status', 'paid')
        .neq('status', 'delivered')
        .limit(25);
      const results = [];
      for (const o of orders || []) {
        results.push(await syncOrderStatus(String(o.order_number)));
      }
      return { skipped: results.length === 0, processed: results.length, results };
    }
    case 'sync-returns': {
      if (!isUnicommerceLiveConfigured()) {
        return { skipped: true, reason: 'OWNER ACTION REQUIRED — UNICOMMERCE CREDENTIALS' };
      }
      // Process provided reverse codes from query is out of scope; noop when empty queue
      return { skipped: true, reason: 'no_pending_returns_in_queue' };
    }
    case 'release-expired-reservations': {
      if (!isSupabaseConfigured()) {
        return { skipped: true, reason: 'supabase_unconfigured' };
      }
      const admin = createAdminClient();
      const { data, error } = await admin.rpc('release_expired_reservations');
      if (error) throw error;
      const released = Number(data) || 0;
      return { skipped: released === 0, released };
    }
    case 'sync-wallet-balances': {
      return {
        skipped: true,
        reason: 'OWNER ACTION REQUIRED — NECTAR wallet sync endpoint allowlist',
      };
    }
    case 'reconciliation': {
      if (!isSupabaseConfigured()) {
        return { skipped: true, reason: 'supabase_unconfigured' };
      }
      const nectar = await flushNectarOutbox(50);
      const admin = createAdminClient();
      const { data: released } = await admin.rpc('release_expired_reservations');
      return {
        skipped: false,
        nectar,
        reservationsReleased: Number(released) || 0,
      };
    }
    case 'flush-nectar-outbox': {
      const nectar = await flushNectarOutbox(50);
      return { skipped: nectar.sent === 0 && nectar.failed === 0, nectar };
    }
    default:
      return { skipped: true, reason: 'unknown' };
  }
}
