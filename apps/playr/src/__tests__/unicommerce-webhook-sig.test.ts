import { describe, expect, it } from 'vitest';
import crypto from 'crypto';
import { verifyUnicommerceWebhookSignature } from '../integrations/unicommerce/webhook-verify';

describe('Unicommerce webhook signature', () => {
  const secret = 'playr-uni-webhook-secret';

  it('accepts valid hmac', () => {
    const body = '{"type":"order.shipped"}';
    const sig = crypto.createHmac('sha256', secret).update(body).digest('hex');
    expect(verifyUnicommerceWebhookSignature(body, sig, secret, { isProduction: true })).toBe(
      true
    );
  });

  it('rejects invalid hmac in production', () => {
    expect(
      verifyUnicommerceWebhookSignature('{}', 'deadbeef', secret, { isProduction: true })
    ).toBe(false);
  });

  it('rejects missing secret in production', () => {
    const body = '{}';
    const sig = crypto.createHmac('sha256', 'x').update(body).digest('hex');
    expect(verifyUnicommerceWebhookSignature(body, sig, '', { isProduction: true })).toBe(false);
  });

  it('rejects stale timestamp', () => {
    const body = '{}';
    const sig = crypto.createHmac('sha256', secret).update(body).digest('hex');
    const old = String(Date.now() - 10 * 60 * 1000);
    expect(
      verifyUnicommerceWebhookSignature(body, sig, secret, {
        isProduction: true,
        timestamp: old,
      })
    ).toBe(false);
  });
});
