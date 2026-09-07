import { describe, expect, it } from 'vitest';
import {
  generateInitiateHash,
  parseEasebuzzEnv,
  verifyResponseHash,
} from '../lib/easebuzz/client';

describe('Easebuzz hashing', () => {
  const creds = { merchantKey: 'testkey', salt: 'testsalt', env: 'test' as const };

  it('parseEasebuzzEnv accepts only test|prod', () => {
    expect(parseEasebuzzEnv('test')).toBe('test');
    expect(parseEasebuzzEnv('prod')).toBe('prod');
    expect(parseEasebuzzEnv('production')).toBeNull();
    expect(parseEasebuzzEnv('')).toBeNull();
  });

  it('initiate hash is stable sha512', () => {
    const hash = generateInitiateHash(creds, {
      txnid: 'txn1',
      amount: '100.0',
      productinfo: 'playR order',
      firstname: 'Test',
      email: 'a@b.com',
    });
    expect(hash).toHaveLength(128);
    expect(hash).toBe(
      generateInitiateHash(creds, {
        txnid: 'txn1',
        amount: '100.0',
        productinfo: 'playR order',
        firstname: 'Test',
        email: 'a@b.com',
      })
    );
  });

  it('rejects tampered reverse hash', () => {
    const ok = verifyResponseHash(
      {
        key: 'testkey',
        txnid: 'txn1',
        amount: '100.0',
        productinfo: 'x',
        firstname: 'T',
        email: 'a@b.com',
        status: 'success',
        hash: 'deadbeef',
      },
      'testsalt'
    );
    expect(ok).toBe(false);
  });
});
