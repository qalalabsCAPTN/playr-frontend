import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const DEFAULT_GCR_POSTGREST_URL =
  'https://streetplayr-postgrest-1081952187019.asia-south1.run.app';
export const DEFAULT_GCR_GOTRUE_URL =
  'https://streetplayr-auth-1081952187019.asia-south1.run.app';

export function resolveGcrRestUrl(): string {
  const configured = process.env.POSTGREST_URL || process.env.NEXT_PUBLIC_POSTGREST_URL;
  if (configured?.trim()) return configured.trim();
  const legacy = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (legacy?.trim() && !legacy.includes('sayxtpglwjiinnrftifq.supabase.co')) {
    return legacy.trim();
  }
  return DEFAULT_GCR_POSTGREST_URL;
}

export function resolveGcrAuthUrl(): string {
  const configured = process.env.GOTRUE_URL || process.env.NEXT_PUBLIC_GOTRUE_URL;
  if (configured?.trim()) return configured.trim();
  const legacy = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (legacy?.trim() && !legacy.includes('sayxtpglwjiinnrftifq.supabase.co')) {
    return legacy.trim();
  }
  return DEFAULT_GCR_GOTRUE_URL;
}

export function resolveGcrAnonKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_GCR_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function resolveGcrServiceRoleKey(): string | undefined {
  return (
    process.env.GCR_SERVICE_ROLE_KEY ||
    process.env.POSTGREST_SERVICE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

/**
 * Creates a Supabase JS client that works with both GCR standalone PostgREST (`/`)
 * + GoTrue (`/`) and legacy hosted Supabase (`/rest/v1`, `/auth/v1`).
 */
export function createGcrCompatClient(
  restUrl: string,
  authUrl: string,
  key: string,
  authOptions: { persistSession: boolean; autoRefreshToken: boolean },
): SupabaseClient {
  const isHostedAuth = authUrl.includes('supabase.co');
  const client = createClient(authUrl, key, {
    auth: authOptions,
    global: isHostedAuth
      ? undefined
      : {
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
  if (anyClient.rest && !restUrl.includes('supabase.co') && !restUrl.includes('/rest/v1')) {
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
