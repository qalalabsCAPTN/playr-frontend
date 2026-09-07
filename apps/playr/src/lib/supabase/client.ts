import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';
import { createStubClient } from './stub';

/**
 * Browser Supabase client (anon key).
 * Uses @supabase/supabase-js directly so PlayR does not require @supabase/ssr.
 */
export function createClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key || url.includes('mockproject')) {
    return createStubClient('browser') as SupabaseClient;
  }

  return createSupabaseClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}
