import crypto from 'crypto';

/**
 * Pure HMAC verification for Unicommerce inbound webhooks.
 * Kept free of server-only / Supabase imports for unit testing.
 */
export function verifyUnicommerceWebhookSignature(
  rawBody: string,
  signature: string,
  secret: string | undefined | null,
  options?: { timestamp?: string | null; isProduction?: boolean }
): boolean {
  const isProduction =
    options?.isProduction ?? process.env.NODE_ENV === 'production';

  if (!secret) {
    if (!isProduction) {
      console.warn('[Unicommerce Webhooks] Verification bypassed: No webhook secret configured');
      return true;
    }
    return false;
  }

  if (!signature) return false;

  const timestamp = options?.timestamp;
  if (timestamp) {
    const ts = parseInt(timestamp, 10);
    if (!isNaN(ts)) {
      const timeDiff = Math.abs(Date.now() - ts);
      const maxAllowedDiff = 5 * 60 * 1000;
      if (timeDiff > maxAllowedDiff) {
        console.error(
          '[Unicommerce Webhooks] Replay attack detected. Time difference exceeds threshold.'
        );
        return false;
      }
    }
  }

  try {
    const computedHash = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const computedBuffer = Buffer.from(computedHash, 'hex');
    const signatureBuffer = Buffer.from(signature, 'hex');

    if (computedBuffer.length !== signatureBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(computedBuffer, signatureBuffer);
  } catch (err) {
    console.error('[Unicommerce Webhooks] Signature verification error:', err);
    return false;
  }
}
