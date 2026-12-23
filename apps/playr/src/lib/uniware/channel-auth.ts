import crypto from 'crypto';

export type ChannelTokenPayload = {
  accessToken: string;
  expiresAt: number;
  username: string;
};

/**
 * PlayR-specific channel HMAC salt.
 * Prefer UNICOMMERCE_CHANNEL_SECRET; else CHANNEL_PASSWORD / WEBHOOK_SECRET.
 * Never reuse StreetPlayR salt (e.g. streetplayr-uniware-channel).
 */
export function getChannelSecret(): string {
  return (
    process.env.UNICOMMERCE_CHANNEL_SECRET?.trim() ||
    process.env.UNICOMMERCE_CHANNEL_PASSWORD?.trim() ||
    process.env.UNICOMMERCE_WEBHOOK_SECRET?.trim() ||
    ''
  );
}

/** Dedicated channel connector user — no API-user fallback. */
export function getChannelUsername(): string {
  return process.env.UNICOMMERCE_CHANNEL_USERNAME?.trim() || '';
}

/** Dedicated channel connector password — no API-password fallback. */
export function getChannelPassword(): string {
  return process.env.UNICOMMERCE_CHANNEL_PASSWORD?.trim() || '';
}

export function isChannelConnectorConfigured(): boolean {
  return Boolean(getChannelUsername() && getChannelPassword() && getChannelSecret());
}

export function verifyChannelAccessToken(rawToken: string | null | undefined): boolean {
  if (!rawToken) return false;
  const secret = getChannelSecret();
  if (!secret) return false;

  try {
    const json = Buffer.from(rawToken, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as ChannelTokenPayload;
    if (!parsed.accessToken || !parsed.expiresAt || !parsed.username) return false;
    if (Date.now() > Number(parsed.expiresAt)) return false;

    const expectedUser = getChannelUsername();
    if (!expectedUser || parsed.username !== expectedUser) return false;

    const payload = `${parsed.username}:${parsed.expiresAt}`;
    const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(String(parsed.accessToken), 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
