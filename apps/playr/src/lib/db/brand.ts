import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

export const PLAYR_BRAND_SLUG = 'playr';
export const PLAYR_SITE_SLUG = 'playr';
export const ORG_ID = '00000000-0000-0000-0000-000000000001';

let cachedBrandId: string | null = null;
let cachedSiteId: string | null = null;

export async function getPlayrBrandId(): Promise<string> {
  if (cachedBrandId) return cachedBrandId;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('brands')
    .select('id')
    .eq('slug', PLAYR_BRAND_SLUG)
    .maybeSingle();
  if (error || !data?.id) {
    throw new Error('PlayR brand row missing in Supabase (brands.slug=playr)');
  }
  cachedBrandId = data.id as string;
  return cachedBrandId;
}

export async function getPlayrSiteId(): Promise<string> {
  if (cachedSiteId) return cachedSiteId;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('sites')
    .select('id')
    .eq('slug', PLAYR_SITE_SLUG)
    .maybeSingle();
  if (error || !data?.id) {
    throw new Error('PlayR site row missing in Supabase (sites.slug=playr)');
  }
  cachedSiteId = data.id as string;
  return cachedSiteId;
}

export function isSupabaseConfigured(): boolean {
  const url =
    process.env.POSTGREST_URL ||
    process.env.NEXT_PUBLIC_POSTGREST_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.GCR_SERVICE_ROLE_KEY ||
    process.env.POSTGREST_SERVICE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(url && key && !url.includes('mockproject'));
}
