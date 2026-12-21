import { describe, expect, it } from 'vitest';
import { isAdminRole } from '../lib/auth/roles';

describe('admin role helper', () => {
  it('accepts admin and super_admin', () => {
    expect(isAdminRole('admin')).toBe(true);
    expect(isAdminRole('super_admin')).toBe(true);
  });

  it('rejects member and spoofed roles', () => {
    expect(isAdminRole('member')).toBe(false);
    expect(isAdminRole('customer')).toBe(false);
    expect(isAdminRole('Admin')).toBe(false);
    expect(isAdminRole('')).toBe(false);
    expect(isAdminRole(undefined)).toBe(false);
  });
});
