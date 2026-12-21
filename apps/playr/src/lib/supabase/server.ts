import { type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import {
  createGcrCompatClient,
  resolveGcrAnonKey,
  resolveGcrAuthUrl,
  resolveGcrRestUrl,
} from './gcr-client';
import { createStubClient } from './stub';

/**
 * Server client (anon key) — prefers GCR PostgREST + GoTrue with fallback to Supabase.
 */
export async function createClient(): Promise<SupabaseClient> {
  const restUrl = resolveGcrRestUrl();
  const authUrl = resolveGcrAuthUrl() || restUrl;
  const key = resolveGcrAnonKey();

  if (!restUrl || !authUrl || !key || restUrl.includes('mockproject') || process.env.NEXT_PHASE === 'phase-action-build') {
    return createStubClient('server') as SupabaseClient;
  }

  try {
    await cookies();
  } catch {
    // Server Component without cookie mutation support — still return a client.
  }

  return createGcrCompatClient(restUrl, authUrl, key, {
    persistSession: false,
    autoRefreshToken: false,
  });
}
