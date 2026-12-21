import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { authorizeCron } from '../lib/cron-auth';

describe('cron auth', () => {
  const prev = process.env.CRON_SECRET;

  beforeEach(() => {
    process.env.CRON_SECRET = 'playr-cron-test';
  });

  afterEach(() => {
    if (prev === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = prev;
  });

  it('rejects missing secret', () => {
    const req = new Request('http://playr.test/api/cron/sync-products');
    expect(authorizeCron(req)).toBe(false);
  });

  it('accepts bearer', () => {
    const req = new Request('http://playr.test/api/cron/sync-products', {
      headers: { authorization: 'Bearer playr-cron-test' },
    });
    expect(authorizeCron(req)).toBe(true);
  });

  it('accepts query secret', () => {
    const req = new Request('http://playr.test/api/cron/sync-products?secret=playr-cron-test');
    expect(authorizeCron(req)).toBe(true);
  });
});
