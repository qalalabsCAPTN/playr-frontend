import { NextResponse } from 'next/server';
import { syncShopifyCatalogToPlayr } from '@/lib/db/catalog-sync';
import { isGcrDatabaseConfigured } from '@/lib/db/brand';
import { logEvent } from '@/lib/logger';
import { authorizeAdminOpsSecret, requireAdmin } from '@/lib/auth/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function authorize(req: Request): Promise<boolean> {
  if (authorizeAdminOpsSecret(req)) return true;
  const gate = await requireAdmin();
  if (gate.ok) return true;
  // Allow local sync when CRON_SECRET unset in development only
  if (!process.env.CRON_SECRET?.trim() && process.env.NODE_ENV !== 'production') {
    return true;
  }
  return false;
}

/** POST /api/admin/sync-catalog — seed/sync PlayR Shopify → Supabase */
export async function POST(req: Request) {
  if (!(await authorize(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isGcrDatabaseConfigured()) {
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
