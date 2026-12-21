/**
 * Canonical public origin. Production never falls back to localhost.
 */

const LOCALHOST = /localhost|127\.0\.0\.1/i;

export function getPublicSiteUrl(): { url: string | null; error?: string } {
  const configured = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXTAUTH_URL ||
    ''
  )
    .trim()
    .replace(/\/$/, '');

  if (process.env.NODE_ENV === 'production') {
    if (!configured || LOCALHOST.test(configured)) {
      return {
        url: null,
        error: 'OWNER ACTION REQUIRED — NEXT_PUBLIC_SITE_URL must be the real PlayR domain',
      };
    }
    return { url: configured };
  }

  return { url: configured || 'http://localhost:3001' };
}

export function isBlockedNectarBase(url: string): boolean {
  return LOCALHOST.test(url) && process.env.NODE_ENV === 'production';
}
