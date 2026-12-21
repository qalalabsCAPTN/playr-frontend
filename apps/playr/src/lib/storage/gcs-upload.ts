import 'server-only';

const METADATA_TOKEN_URL =
  'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';

export const PLAYR_MEDIA_BUCKET =
  process.env.GCS_MEDIA_BUCKET?.trim() || 'streetplayr-production-media';

let cachedToken: { token: string; expiresAt: number } | null = null;

/** Runtime service-account token from the Cloud Run metadata server; null off GCP. */
async function getAccessToken(): Promise<string | null> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.token;
  try {
    const res = await fetch(METADATA_TOKEN_URL, {
      headers: { 'Metadata-Flavor': 'Google' },
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!body.access_token) return null;
    cachedToken = {
      token: body.access_token,
      expiresAt: Date.now() + (body.expires_in ?? 300) * 1000,
    };
    return cachedToken.token;
  } catch {
    return null;
  }
}

export function publicObjectUrl(objectName: string, bucket = PLAYR_MEDIA_BUCKET): string {
  const encoded = objectName.split('/').map(encodeURIComponent).join('/');
  return `https://storage.googleapis.com/${bucket}/${encoded}`;
}

/**
 * Uploads to the public-read media bucket and returns its public URL.
 * Returns null when no GCP credentials are available (local development).
 */
export async function uploadPublicObject(
  objectName: string,
  body: Buffer,
  contentType: string,
  bucket = PLAYR_MEDIA_BUCKET,
): Promise<string | null> {
  const token = await getAccessToken();
  if (!token) return null;

  const endpoint =
    `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o` +
    `?uploadType=media&name=${encodeURIComponent(objectName)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': contentType },
    body: new Uint8Array(body),
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`GCS upload failed (${res.status})`);
  }
  return publicObjectUrl(objectName, bucket);
}

export function __resetGcsTokenCacheForTests(): void {
  cachedToken = null;
}
