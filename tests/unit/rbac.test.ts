import { describe, it, expect } from 'vitest';
import { rolePermissions, hasPermission } from '@/server/authorization/organization-access';

describe('Nestora RBAC - Phase 1', () => {
  it('OWNER and PLATFORM_ADMIN have wildcard', () => {
    expect(rolePermissions.OWNER).toContain('*');
    expect(rolePermissions.PLATFORM_ADMIN).toContain('*');
    expect(rolePermissions.COMPANY_EXECUTIVE).toContain('*');
    expect(hasPermission('OWNER', 'members:read')).toBe(true);
    expect(hasPermission('PLATFORM_ADMIN', 'any:perm')).toBe(true);
  });

  it('VIEWER cannot invite members', () => {
    expect(hasPermission('VIEWER', 'members:invite')).toBe(false);
    expect(hasPermission('VIEWER', 'property:read')).toBe(true);
  });

  it('LANDLORD has own-scoped perms only', () => {
    expect(hasPermission('LANDLORD', 'property:read:own')).toBe(true);
    expect(hasPermission('LANDLORD', 'property:manage')).toBe(false);
    expect(hasPermission('LANDLORD', 'members:invite')).toBe(false);
  });

  it('TENANT can create own maintenance', () => {
    expect(hasPermission('TENANT', 'maintenance:create:own')).toBe(true);
    expect(hasPermission('TENANT', 'property:manage')).toBe(false);
  });

  it('AGENT can read but not manage organization', () => {
    expect(hasPermission('AGENT', 'property:read')).toBe(true);
    expect(hasPermission('AGENT', 'organization:manage')).toBe(false);
  });

  it('PROPERTY_MANAGER can manage property and maintenance', () => {
    expect(hasPermission('PROPERTY_MANAGER', 'property:manage')).toBe(true);
    expect(hasPermission('PROPERTY_MANAGER', 'maintenance:manage')).toBe(true);
  });

  it('extra permissions augment role', () => {
    expect(hasPermission('VIEWER', 'members:read', ['members:read'])).toBe(true);
    expect(hasPermission('STAFF', 'audit:read', [])).toBe(false);
  });

  it('all Nestora roles are defined', () => {
    const required: string[] = ['OWNER','ADMIN','MANAGER','STAFF','VIEWER','PLATFORM_ADMIN','COMPANY_EXECUTIVE','PROPERTY_MANAGER','AGENT','LANDLORD','TENANT','SERVICE_PROVIDER'];
    for (const r of required) expect(rolePermissions[r as keyof typeof rolePermissions]).toBeDefined();
  });
});
