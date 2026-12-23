import { createHmac } from 'crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { createPasswordResetToken, readPasswordResetToken } from '@/lib/auth/password-reset';

describe('password reset tokens', () => {
  const previous = process.env.AUTH_SECRET;

  afterEach(() => {
    process.env.AUTH_SECRET = previous;
  });

  it('round-trips a signed email token', () => {
    process.env.AUTH_SECRET = 'test-secret';
    const token = createPasswordResetToken('Player@Playr.in');
    expect(token).toBeTruthy();
    expect(readPasswordResetToken(token as string)).toEqual({ email: 'player@playr.in' });
  });

  it('rejects a tampered token', () => {
    process.env.AUTH_SECRET = 'test-secret';
    const token = createPasswordResetToken('player@playr.in') as string;
    const [payload] = token.split('.');
    const bad = `${payload}.${createHmac('sha256', 'other').update(payload).digest('base64url')}`;
    expect(readPasswordResetToken(bad)).toBeNull();
  });

  it('returns null when AUTH_SECRET is missing', () => {
    delete process.env.AUTH_SECRET;
    delete process.env.NEXTAUTH_SECRET;
    expect(createPasswordResetToken('player@playr.in')).toBeNull();
  });
});
