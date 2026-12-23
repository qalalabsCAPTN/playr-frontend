import 'server-only';
import { type SupabaseClient } from '@supabase/supabase-js';
import {
  createGcrCompatClient,
  resolveGcrAuthUrl,
  resolveGcrRestUrl,
  resolveGcrServiceRoleKey,
} from './gcr-client';
import { createStubSupabase } from './stub';

/**
 * Admin Database/Auth client — prefers GCR PostgREST + GoTrue with fallback to Supabase.
 */
export function createAdminClient(): SupabaseClient {
  const restUrl = resolveGcrRestUrl();
  const authUrl = resolveGcrAuthUrl() || restUrl;
  const key = resolveGcrServiceRoleKey();

  if (!restUrl || !authUrl || !key || process.env.NEXT_PHASE === 'phase-action-build') {
    return createStubSupabase('admin') as SupabaseClient;
  }

  return createGcrCompatClient(restUrl, authUrl, key, {
    autoRefreshToken: false,
    persistSession: false,
  });
}
