import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { isLaunchCriticalReady, launchEnvPresence } from '../lib/env/validate';

describe('launch critical env gate', () => {
  const keys = [
    'AUTH_SECRET',
    'EASEBUZZ_MERCHANT_KEY',
    'EASEBUZZ_SALT',
    'EASEBUZZ_ENV',
    'NEXT_PUBLIC_BRAND_ID',
    'NEXT_PUBLIC_SITE_URL',
    'POSTGREST_URL',
    'GOTRUE_URL',
    'GCR_SERVICE_ROLE_KEY',
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'DEMO_INVENTORY_MODE',
  ] as const;
  const prev: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of keys) prev[k] = process.env[k];
    process.env.AUTH_SECRET = 'x';
    process.env.EASEBUZZ_MERCHANT_KEY = 'k';
    process.env.EASEBUZZ_SALT = 's';
    process.env.EASEBUZZ_ENV = 'prod';
    process.env.NEXT_PUBLIC_BRAND_ID = 'playr';
    process.env.NEXT_PUBLIC_SITE_URL = 'https://playr.in';
    process.env.POSTGREST_URL = 'https://postgrest.example.run.app';
    process.env.GOTRUE_URL = 'https://auth.example.run.app';
    process.env.GCR_SERVICE_ROLE_KEY = 'srv';
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.DEMO_INVENTORY_MODE = 'false';
  });

  afterEach(() => {
    for (const k of keys) {
      if (prev[k] === undefined) delete process.env[k];
      else process.env[k] = prev[k];
    }
  });

  it('ready when critical vars set', () => {
    expect(isLaunchCriticalReady(launchEnvPresence())).toBe(true);
  });

  it('not ready when Easebuzz missing', () => {
    delete process.env.EASEBUZZ_MERCHANT_KEY;
    expect(isLaunchCriticalReady(launchEnvPresence())).toBe(false);
  });

  it('not ready when brand wrong', () => {
    process.env.NEXT_PUBLIC_BRAND_ID = 'streetplayr';
    expect(isLaunchCriticalReady(launchEnvPresence())).toBe(false);
  });

  it('not ready when GCR database missing, even with legacy Supabase vars', () => {
    delete process.env.POSTGREST_URL;
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'srv';
    expect(isLaunchCriticalReady(launchEnvPresence())).toBe(false);
  });

  it('not ready when GCR auth missing', () => {
    delete process.env.GOTRUE_URL;
    expect(isLaunchCriticalReady(launchEnvPresence())).toBe(false);
  });

  it('not ready when demo inventory true', () => {
    process.env.DEMO_INVENTORY_MODE = 'true';
    expect(isLaunchCriticalReady(launchEnvPresence())).toBe(false);
  });
});
