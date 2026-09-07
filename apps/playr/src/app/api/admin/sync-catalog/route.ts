import { NextResponse } from 'next/server';
import { syncShopifyCatalogToPlayr } from '@/lib/db/catalog-sync';
import { isSupabaseConfigured } from '@/lib/db/brand';
import { logEvent } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function authorize(req: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    // Allow local sync when CRON_SECRET unset in development only
    return process.env.NODE_ENV !== 'production';
  }
  const header = req.headers.get('authorization') || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7) : '';
  return bearer === secret || new URL(req.url).searchParams.get('secret') === secret;
}

/** POST /api/admin/sync-catalog — seed/sync PlayR Shopify → Supabase */
export async function POST(req: Request) {
  if (!authorize(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }
  try {
    const result = await syncShopifyCatalogToPlayr(150);
    logEvent('info', 'admin.sync_catalog', result);
    return NextResponse.json({ ok: true, brand: 'playr', ...result });
  } catch (err) {
    logEvent('error', 'admin.sync_catalog.failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'sync failed' },
      { status: 500 }
    );
  }
}
