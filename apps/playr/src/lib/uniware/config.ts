export interface UniwareConfig {
  apiUrl: string;
  username: string;
  password: string;
  facilityCode: string;
  channelCode: string;
}

export function normalizeUniwareApiUrl(raw: string | undefined | null): string {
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

export function getUniwareConfig(): UniwareConfig {
  return {
    apiUrl: normalizeUniwareApiUrl(process.env.UNICOMMERCE_API_URL),
    username: process.env.UNICOMMERCE_USERNAME || '',
    password: process.env.UNICOMMERCE_PASSWORD || '',
    facilityCode: process.env.UNICOMMERCE_FACILITY_CODE || '',
    channelCode: process.env.UNICOMMERCE_CHANNEL_CODE || '',
  };
}

export function isUniwareConfigured(config = getUniwareConfig()): boolean {
  return Boolean(config.apiUrl && config.username && config.password && config.facilityCode);
}

export function uniwareSoapUrl(config = getUniwareConfig()): string {
  const endpoint = new URL('services/soap/', `${config.apiUrl}/`);
  endpoint.searchParams.set('version', '1.9');
  if (config.facilityCode) endpoint.searchParams.set('facility', config.facilityCode);
  return endpoint.toString();
}
