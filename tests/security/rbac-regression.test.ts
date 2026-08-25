import { describe, it, expect } from 'vitest';
import { hasPermission } from '@/server/authorization/organization-access';

describe('Regression - RBAC & Permission Boundaries', () => {
  it('VIEWER cannot perform property:manage (create/update/delete)', () => {
    expect(hasPermission('VIEWER', 'property:manage')).toBe(false);
    expect(hasPermission('VIEWER', 'property:read')).toBe(true);
  });
  it('TENANT cannot manage property, only read own', () => {
    expect(hasPermission('TENANT', 'property:manage')).toBe(false);
    expect(hasPermission('TENANT', 'property:read:own')).toBe(true);
  });
  it('AGENT can read tenant but not manage organization', () => {
    expect(hasPermission('AGENT', 'tenant:read')).toBe(true);
    expect(hasPermission('AGENT', 'organization:manage')).toBe(false);
  });
  it('SERVICE_PROVIDER only assigned maintenance', () => {
    expect(hasPermission('SERVICE_PROVIDER', 'maintenance:read:assigned')).toBe(true);
    expect(hasPermission('SERVICE_PROVIDER', 'maintenance:manage')).toBe(false);
  });
  it('extra permissions augment but do not grant wildcard', () => {
    expect(hasPermission('STAFF', 'property:manage', ['property:manage'])).toBe(true);
    expect(hasPermission('STAFF', 'property:manage')).toBe(false);
  });
  it('OWNER wildcard bypasses all checks', () => {
    expect(hasPermission('OWNER', 'any:random:perm')).toBe(true);
  });
});
