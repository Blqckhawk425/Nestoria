import 'server-only';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';
import { rolePermissions } from '@/server/authorization/organization-access';
import type { NovaContext } from '@/types/nova';

/**
 * NOVA Context Builder
 * Constructs authorized context from authenticated user + organization.
 * Never trusts client-supplied organizationId alone.
 * Only includes information the user is authorized to see.
 */

export async function buildNovaContext(input: {
  organizationId: string;
  userId: string;
  page?: string;
  propertyContext?: string;
}): Promise<NovaContext> {
  const member = await prisma.organizationMember.findFirst({
    where: { userId: input.organizationId, organization: { isActive: true } },
    select: { role: true, permissions: true, organizationId: true, userId: true },
  });

  // Verify membership
  const membership = await prisma.organizationMember.findFirst({
    where: { userId: input.userId, organizationId: input.organizationId },
    select: { role: true, permissions: true },
  });

  if (!membership) throw new AppError('AUTHORIZATION_DENIED', 403, 'Not a member of this organization.');

  const org = await prisma.organization.findFirst({
    where: { id: input.organizationId },
    select: { id: true, name: true },
  });

  const user = await prisma.user.findFirst({
    where: { id: input.userId },
    select: { firstName: true, lastName: true },
  });

  // Merge role-based permissions with member-specific overrides
  const rolePerms = rolePermissions[membership.role] ?? [];
  const memberPerms = membership.permissions ?? [];
  const allPerms = Array.from(new Set([...rolePerms, ...memberPerms]));

  return {
    organizationId: input.organizationId,
    userId: input.userId,
    role: membership.role,
    orgName: org?.name ?? 'Organization',
    userFirstName: user?.firstName ?? '',
    userLastName: user?.lastName ?? '',
    permissions: allPerms,
    page: input.page,
    propertyContext: input.propertyContext,
  };
}

/**
 * Build minimal context for tool authorization checks.
 */
export async function buildToolContext(organizationId: string, userId: string) {
  const membership = await prisma.organizationMember.findFirst({
    where: { userId, organizationId },
    select: { role: true, permissions: true },
  });
  if (!membership) throw new AppError('AUTHORIZATION_DENIED', 403, 'Not a member.');

  const rolePerms = rolePermissions[membership.role] ?? [];
  const memberPerms = membership.permissions ?? [];
  const allPerms = Array.from(new Set([...rolePerms, ...memberPerms]));

  return {
    organizationId,
    userId,
    role: membership.role,
    permissions: allPerms,
  };
}

/**
 * Check if context has a specific permission.
 */
export function hasPermission(ctx: { role: string; permissions: string[] }, permission: string): boolean {
  if (ctx.permissions.includes('*')) return true;
  return ctx.permissions.includes(permission);
}
