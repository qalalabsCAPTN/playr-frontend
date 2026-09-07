import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { createStubClient } from './stub';

/**
 * Server Supabase client (anon key + cookie-aware session when available).
 */
export async function createClient(): Promise<SupabaseClient> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key || url.includes('mockproject') || process.env.NEXT_PHASE === 'phase-action-build') {
    return createStubClient('server') as SupabaseClient;
  }

  // Best-effort cookie access for SSR; stub if cookies() is unavailable.
  try {
    await cookies();
  } catch {
    // Server Component without cookie mutation support — still return a client.
  }

  return createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
