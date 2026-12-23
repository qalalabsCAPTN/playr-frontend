import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPublicSiteUrl } from '@/lib/site-url';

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
  const site = getPublicSiteUrl();
  if (!site.url) {
    return NextResponse.json(
      { error: site.error },
      { status: 500 }
    );
  }
  const next = url.searchParams.get('next') || '/home';

  if (code) {
    try {
      const admin = createAdminClient();
      // Prefer user-scoped exchange via GCR GoTrue / anon client PKCE
      const { createGcrCompatClient, resolveGcrAnonKey, resolveGcrAuthUrl, resolveGcrRestUrl } = await import(
        '@/lib/supabase/gcr-client'
      );
      const restUrl = resolveGcrRestUrl();
      const authUrl = resolveGcrAuthUrl() || restUrl;
      const anonKey = resolveGcrAnonKey();
      if (restUrl && authUrl && anonKey) {
        const sb = createGcrCompatClient(restUrl, authUrl, anonKey, {
          persistSession: false,
          autoRefreshToken: false,
        });
        await sb.auth.exchangeCodeForSession(code);
      } else {
        void admin;
      }
    } catch {
      /* fall through to redirect — NextAuth handles Google/Facebook separately */
    }
  }

  const dest = next.startsWith('/') ? `${site.url}${next}` : `${site.url}/home`;
  return NextResponse.redirect(dest);
}
