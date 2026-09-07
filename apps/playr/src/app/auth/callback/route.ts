import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /auth/callback
 * OAuth / magic-link landing. Exchanges code when present, then redirects home.
 * Production redirects must use NEXT_PUBLIC_SITE_URL (no localhost).
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') || '/home';
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/$/, '');

  if (process.env.NODE_ENV === 'production' && /localhost|127\.0\.0\.1/.test(site)) {
    return NextResponse.json(
      { error: 'NEXT_PUBLIC_SITE_URL must be the real PlayR domain in production' },
      { status: 500 }
    );
  }

  if (code) {
    try {
      const admin = createAdminClient();
      // Prefer user-scoped exchange via anon client when using Supabase Auth PKCE
      const anonUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (anonUrl && anonKey) {
        const { createClient } = await import('@supabase/supabase-js');
        const sb = createClient(anonUrl, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        await sb.auth.exchangeCodeForSession(code);
      } else {
        void admin;
      }
    } catch {
      /* fall through to redirect — NextAuth handles Google/Facebook separately */
    }
  }

  const dest = next.startsWith('/') ? `${site}${next}` : `${site}/home`;
  return NextResponse.redirect(dest);
}
