import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import crypto from 'crypto';
import { verifyChannelAccessToken } from '../lib/uniware/channel-auth';

describe('Uniware channel access token', () => {
  const prevSecret = process.env.UNICOMMERCE_CHANNEL_SECRET;
  const prevUser = process.env.UNICOMMERCE_CHANNEL_USERNAME;
  const prevPass = process.env.UNICOMMERCE_CHANNEL_PASSWORD;
  const prevDemo = process.env.DEMO_INVENTORY_MODE;

  beforeEach(() => {
    process.env.UNICOMMERCE_CHANNEL_SECRET = 'playr-channel-test-secret';
    process.env.UNICOMMERCE_CHANNEL_USERNAME = 'playr-channel';
    process.env.UNICOMMERCE_CHANNEL_PASSWORD = 'unused-here';
    process.env.DEMO_INVENTORY_MODE = 'true';
  });

  afterEach(() => {
    if (prevSecret === undefined) delete process.env.UNICOMMERCE_CHANNEL_SECRET;
    else process.env.UNICOMMERCE_CHANNEL_SECRET = prevSecret;
    if (prevUser === undefined) delete process.env.UNICOMMERCE_CHANNEL_USERNAME;
    else process.env.UNICOMMERCE_CHANNEL_USERNAME = prevUser;
    if (prevPass === undefined) delete process.env.UNICOMMERCE_CHANNEL_PASSWORD;
    else process.env.UNICOMMERCE_CHANNEL_PASSWORD = prevPass;
    if (prevDemo === undefined) delete process.env.DEMO_INVENTORY_MODE;
    else process.env.DEMO_INVENTORY_MODE = prevDemo;
  });

  function mint(username: string, expiresAt: number, secret: string) {
    const accessToken = crypto
      .createHmac('sha256', secret)
      .update(`${username}:${expiresAt}`)
      .digest('hex');
    return Buffer.from(JSON.stringify({ accessToken, expiresAt, username })).toString('base64url');
  }

  it('accepts valid unexpired token', () => {
    const token = mint('playr-channel', Date.now() + 60_000, 'playr-channel-test-secret');
    expect(verifyChannelAccessToken(token)).toBe(true);
  });

  it('rejects expired token', () => {
    const token = mint('playr-channel', Date.now() - 1000, 'playr-channel-test-secret');
    expect(verifyChannelAccessToken(token)).toBe(false);
  });

  it('rejects tampered token', () => {
    const token = mint('playr-channel', Date.now() + 60_000, 'wrong-secret');
    expect(verifyChannelAccessToken(token)).toBe(false);
  });

  it('rejects empty', () => {
    expect(verifyChannelAccessToken('')).toBe(false);
    expect(verifyChannelAccessToken(null)).toBe(false);
  });

  it('falls back to CHANNEL_PASSWORD as HMAC salt when CHANNEL_SECRET unset', () => {
    delete process.env.UNICOMMERCE_CHANNEL_SECRET;
    process.env.UNICOMMERCE_CHANNEL_PASSWORD = 'playr-dedicated-pass';
    const token = mint('playr-channel', Date.now() + 60_000, 'playr-dedicated-pass');
    expect(verifyChannelAccessToken(token)).toBe(true);
  });
});
