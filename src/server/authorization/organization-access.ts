import 'server-only';

import { OrganizationRole, Prisma } from '@prisma/client';

import { prisma } from '@/server/db/prisma';
import { forbidden } from '@/server/errors/app-error';

/**
 * Nestora RBAC — Phase 1
 * OWNER is legacy alias for COMPANY_EXECUTIVE / full tenant owner.
 * PLATFORM_ADMIN and COMPANY_EXECUTIVE have wildcard.
 * All other roles are least-privilege; fine-grained perms added in later phases.
 */
export const rolePermissions: Record<OrganizationRole, readonly string[]> = {
  OWNER: ['*'],
  PLATFORM_ADMIN: ['*'],
  COMPANY_EXECUTIVE: ['*'],
  ADMIN: ['members:read', 'members:invite', 'members:update', 'organization:manage', 'audit:read'],
  PROPERTY_MANAGER: ['members:read', 'members:invite', 'organization:manage', 'property:manage', 'maintenance:manage', 'audit:read'],
  MANAGER: ['members:read', 'property:read', 'maintenance:read'],
  AGENT: ['property:read', 'tenant:read', 'maintenance:read', 'maintenance:update'],
  STAFF: ['property:read', 'maintenance:read'],
  LANDLORD: ['property:read:own', 'finance:read:own', 'maintenance:read:own'],
  TENANT: ['property:read:own', 'lease:read:own', 'maintenance:create:own', 'maintenance:read:own'],
  SERVICE_PROVIDER: ['maintenance:read:assigned', 'maintenance:update:assigned'],
  VIEWER: ['property:read'],
};

export type TenantContext = Prisma.OrganizationMemberGetPayload<{
  select: { id: true; organizationId: true; userId: true; role: true; permissions: true };
}>;

export async function requireOrganizationAccess(userId: string, organizationId: string, permission?: string): Promise<TenantContext> {
  if (!organizationId || typeof organizationId !== 'string') throw forbidden();
  const membership = await prisma.organizationMember.findFirst({
    where: { userId, organizationId, organization: { isActive: true } },
    select: { id: true, organizationId: true, userId: true, role: true, permissions: true },
  });
  if (!membership) throw forbidden();

  if (!permission) return membership;
  const effectivePermissions = new Set([...rolePermissions[membership.role], ...membership.permissions]);
  if (!effectivePermissions.has('*') && !effectivePermissions.has(permission)) throw forbidden();
  return membership;
}

export function hasPermission(role: OrganizationRole, permission: string, extraPermissions: string[] = []): boolean {
  const effective = new Set([...(rolePermissions[role] ?? []), ...extraPermissions]);
  return effective.has('*') || effective.has(permission);
}

export function getTenantWhereClause(organizationId: string) {
  if (!organizationId) throw forbidden();
  return { organizationId } as const;
}
