import { createHash, timingSafeEqual } from 'crypto';

/** SHA-256 hex — upgrade path until bcrypt dep is available everywhere. */
function hashPassword(password: string): string {
  return createHash('sha256').update(`playr:${password}`).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function verifyPassword(stored: string | undefined, password: string): boolean {
  if (!stored) return false;
  if (stored.startsWith('sha256:')) {
    return safeEqual(stored.slice(7), hashPassword(password));
  }
  // Legacy plaintext seed users — only allowed outside production.
  if (process.env.NODE_ENV !== 'production') {
    return stored === password;
  }
  return false;
}

export function hashPasswordForStorage(password: string): string {
  return `sha256:${hashPassword(password)}`;
}
