import { type SupabaseClient } from '@supabase/supabase-js';
import {
  createGcrCompatClient,
  resolveGcrAnonKey,
  resolveGcrAuthUrl,
  resolveGcrRestUrl,
} from './gcr-client';
import { createStubClient } from './stub';

/**
 * Browser client (anon key) — prefers GCR PostgREST + GoTrue with fallback to Supabase.
 */
export function createClient(): SupabaseClient {
  const restUrl = resolveGcrRestUrl();
  const authUrl = resolveGcrAuthUrl() || restUrl;
  const key = resolveGcrAnonKey();

  if (!restUrl || !authUrl || !key || restUrl.includes('mockproject')) {
    return createStubClient('browser') as SupabaseClient;
  }

  return createGcrCompatClient(restUrl, authUrl, key, {
    persistSession: true,
    autoRefreshToken: true,
  });
}
