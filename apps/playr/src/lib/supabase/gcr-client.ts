import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const DEFAULT_GCR_POSTGREST_URL =
  'https://streetplayr-postgrest-1081952187019.asia-south1.run.app';
export const DEFAULT_GCR_GOTRUE_URL =
  'https://streetplayr-auth-1081952187019.asia-south1.run.app';

export function resolveGcrRestUrl(): string {
  const configured = process.env.POSTGREST_URL || process.env.NEXT_PUBLIC_POSTGREST_URL;
  if (configured?.trim()) return configured.trim();
  return DEFAULT_GCR_POSTGREST_URL;
}

export function resolveGcrAuthUrl(): string {
  const configured = process.env.GOTRUE_URL || process.env.NEXT_PUBLIC_GOTRUE_URL;
  if (configured?.trim()) return configured.trim();
  return DEFAULT_GCR_GOTRUE_URL;
}

export function resolveGcrAnonKey(): string | undefined {
  return process.env.NEXT_PUBLIC_GCR_ANON_KEY;
}

export function resolveGcrServiceRoleKey(): string | undefined {
  return process.env.GCR_SERVICE_ROLE_KEY || process.env.POSTGREST_SERVICE_KEY;
}

/**
 * supabase-js client wired to the GCR standalone PostgREST (`/`) and GoTrue (`/`)
 * services, which do not use the `/rest/v1` and `/auth/v1` path prefixes.
 */
export function createGcrCompatClient(
  restUrl: string,
  authUrl: string,
  key: string,
  authOptions: { persistSession: boolean; autoRefreshToken: boolean },
): SupabaseClient {
  const client = createClient(authUrl, key, {
    auth: authOptions,
    global: {
      fetch: (input, init) => {
        const target =
          typeof input === 'string' ? input.replace('/auth/v1/', '/') : input;
        return fetch(target, init);
      },
    },
  });

  const anyClient = client as unknown as {
    rest?: { url?: string; headers?: Headers | Record<string, string> };
  };
  if (anyClient.rest && !restUrl.includes('/rest/v1')) {
    anyClient.rest.url = restUrl.replace(/\/+$/, '');
    if (typeof (anyClient.rest.headers as Headers)?.set === 'function') {
      (anyClient.rest.headers as Headers).set('apikey', key);
      (anyClient.rest.headers as Headers).set('Authorization', `Bearer ${key}`);
    } else if (anyClient.rest.headers && typeof anyClient.rest.headers === 'object') {
      (anyClient.rest.headers as Record<string, string>)['apikey'] = key;
      (anyClient.rest.headers as Record<string, string>)['Authorization'] = `Bearer ${key}`;
    }
  }

  return client;
}
