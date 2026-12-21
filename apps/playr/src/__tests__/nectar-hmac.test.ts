import { createHmac } from 'crypto';
import { describe, expect, it } from 'vitest';
import { nectarHmacSignature, toAmountPaise } from '../lib/nectar/purchase-event';

describe('NECTAR HMAC', () => {
  it('signs body as sha256=hex', () => {
    const body = JSON.stringify({ eventId: 'ord_1', platform: 'playr' });
    const sig = nectarHmacSignature(body, 'secret');
    expect(sig).toBe('sha256=' + createHmac('sha256', 'secret').update(body).digest('hex'));
  });
});

describe('toAmountPaise', () => {
  it('converts rupee grand_total to paise for Core reward policy', () => {
    expect(toAmountPaise(1499)).toBe(149900);
    expect(toAmountPaise(109)).toBe(10900);
    expect(toAmountPaise(0)).toBe(0);
    expect(toAmountPaise(NaN)).toBe(0);
  });
});
