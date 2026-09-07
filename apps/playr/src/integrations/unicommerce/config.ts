/**
 * Environment-based configuration for the Unicommerce (Uniware) integration (PlayR).
 * Channel / facility / credentials come only from UNICOMMERCE_* env vars.
 */

export function normalizeUnicommerceApiUrl(raw: string | undefined | null): string {
  const trimmed = String(raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return `${parsed.protocol}//${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return '';
  }
}

export function buildUnicommerceSoapUrl(apiUrl: string, facilityCode?: string): string {
  const base = normalizeUnicommerceApiUrl(apiUrl);
  if (!base) {
    throw new Error(
      'UNICOMMERCE_API_URL is missing or not an absolute http(s) URL. Cannot call /services/soap as a relative path.'
    );
  }
  const endpoint = new URL('services/soap/', `${base}/`);
  endpoint.searchParams.set('version', '1.9');
  if (facilityCode) endpoint.searchParams.set('facility', facilityCode);
  return endpoint.toString();
}

export function isUnicommerceLiveConfigured(config?: UnicommerceConfig): boolean {
  const c = config ?? getUnicommerceConfig();
  if (c.isDemoMode) return false;
  return Boolean(normalizeUnicommerceApiUrl(c.apiUrl) && c.username && c.password);
}

export interface UnicommerceConfig {
  apiUrl: string;
  clientId: string;
  username: string;
  password: string;
  facilityCode: string;
  /** PlayR channel code — from UNICOMMERCE_CHANNEL_CODE only. */
  channelCode: string;
  webhookSecret: string;
  isDemoMode: boolean;
  transportMode: 'REST' | 'SOAP';
}

/**
 * Validates and retrieves the Unicommerce configuration from environment variables.
 * Never throws at module init — callers must check isDemoMode / isUnicommerceLiveConfigured.
 */
export function getUnicommerceConfig(): UnicommerceConfig {
  const isDemoMode = process.env.DEMO_INVENTORY_MODE === 'true';

  const apiUrl = normalizeUnicommerceApiUrl(process.env.UNICOMMERCE_API_URL);
  const clientId = process.env.UNICOMMERCE_CLIENT_ID || 'my-trusted-client';
  const username = process.env.UNICOMMERCE_USERNAME || '';
  const password = process.env.UNICOMMERCE_PASSWORD || '';
  const facilityCode = process.env.UNICOMMERCE_FACILITY_CODE || '';
  const channelCode = process.env.UNICOMMERCE_CHANNEL_CODE || '';
  const webhookSecret = process.env.UNICOMMERCE_WEBHOOK_SECRET || '';
  const transportMode = (process.env.UNICOMMERCE_TRANSPORT_MODE === 'REST' ? 'REST' : 'SOAP') as
    | 'REST'
    | 'SOAP';

  const missing: string[] = [];
  if (!apiUrl) missing.push('UNICOMMERCE_API_URL');
  if (!username) missing.push('UNICOMMERCE_USERNAME');
  if (!password) missing.push('UNICOMMERCE_PASSWORD');
  if (!facilityCode) missing.push('UNICOMMERCE_FACILITY_CODE');
  if (!channelCode) missing.push('UNICOMMERCE_CHANNEL_CODE');

  if (missing.length > 0 && !isDemoMode) {
    console.warn(
      `[Unicommerce] Missing config: ${missing.join(', ')}. ` +
        `Set DEMO_INVENTORY_MODE=true or provide real credentials.`
    );
  }

  return {
    apiUrl,
    clientId,
    username,
    password,
    facilityCode,
    channelCode,
    webhookSecret,
    isDemoMode,
    transportMode,
  };
}
