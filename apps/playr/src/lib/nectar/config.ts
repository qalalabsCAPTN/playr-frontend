/**
 * Shared NECTAR Core API config for PlayR.
 * Prefer NECTAR_CORE_API_URL (JSON Core API) over legacy NECTAR_API_URL
 * (may point at an HTML Next service).
 */

export type NectarCoreConfig = {
  baseUrl: string;
  token: string;
};

export function getNectarCoreConfig(): NectarCoreConfig | null {
  const baseUrl =
    process.env.NECTAR_CORE_API_URL?.trim() ||
    process.env.NECTAR_API_URL?.trim() ||
    '';
  const token =
    process.env.NECTAR_SIGNING_SECRET?.trim() ||
    process.env.NECTAR_PLATFORM_TOKEN?.trim() ||
    process.env.PLATFORM_TOKEN_PLAYR?.trim() ||
    '';
  if (!baseUrl || !token) return null;
  if (/localhost|127\.0\.0\.1/.test(baseUrl) && process.env.NODE_ENV === 'production') {
    return null;
  }
  return { baseUrl: baseUrl.replace(/\/$/, ''), token };
}

export function nectarCoreConfigured(): boolean {
  return getNectarCoreConfig() !== null;
}

export function nectarPlatformHeaders(extra?: HeadersInit): HeadersInit {
  const config = getNectarCoreConfig();
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Nectar-Platform': 'playr',
    ...(config?.token ? { 'X-Nectar-Token': config.token } : {}),
    ...extra,
  };
}
