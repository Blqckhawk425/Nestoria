import { NextRequest } from 'next/server';
import { AppError } from '@/server/errors/app-error';
import { getAuthenticatedUserId } from '@/server/security/session';
import { requireOrganizationAccess } from '@/server/authorization/organization-access';
import { prisma } from '@/server/db/prisma';

/**
 * Resolve tenant organizationId from header or query.
 * Enforces server-side membership check — never trust browser-supplied ID alone.
 */
export async function resolveTenantContext(request: NextRequest, requiredPermission?: string) {
  const userId = await getAuthenticatedUserId();
  // Prefer header X-Organization-Id (set by client), fallback to query ?organizationId=
  const headerOrg = request.headers.get('x-organization-id');
  const queryOrg = request.nextUrl.searchParams.get('organizationId');
  let organizationId = headerOrg || queryOrg || null;

  // If no org supplied, try to resolve user's first active org (convenience for single-org users)
  if (!organizationId) {
    const membership = await prisma.organizationMember.findFirst({
      where: { userId, organization: { isActive: true } },
      select: { organizationId: true },
      orderBy: { createdAt: 'asc' },
    });
    if (!membership) throw new AppError('AUTHORIZATION_DENIED', 403, 'No organization membership.');
    organizationId = membership.organizationId;
  }

  const membership = await requireOrganizationAccess(userId, organizationId, requiredPermission);
  return { userId, organizationId, membership };
}

export async function resolveTenantFromBody(request: NextRequest, bodyOrganizationId?: string | null, requiredPermission?: string) {
  const userId = await getAuthenticatedUserId();
  let organizationId = bodyOrganizationId || request.headers.get('x-organization-id') || request.nextUrl.searchParams.get('organizationId');
  if (!organizationId) {
    const membership = await prisma.organizationMember.findFirst({
      where: { userId, organization: { isActive: true } },
      select: { organizationId: true },
    });
    if (!membership) throw new AppError('AUTHORIZATION_DENIED', 403, 'No organization membership.');
    organizationId = membership.organizationId;
  }
  const membership = await requireOrganizationAccess(userId, organizationId, requiredPermission);
  return { userId, organizationId, membership };
}
