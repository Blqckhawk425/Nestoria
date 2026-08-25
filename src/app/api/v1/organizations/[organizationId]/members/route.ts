export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';

import { requireOrganizationAccess } from '@/server/authorization/organization-access';
import { AppError } from '@/server/errors/app-error';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { handleRoute } from '@/server/http/route';
import { getAuthenticatedUserId } from '@/server/security/session';
import { changeMemberRole, listMembers } from '@/server/organizations/organization.service';

const paramsSchema = z.object({ organizationId: z.string().cuid() });
const roleSchema = z.object({ memberId: z.string().cuid(), role: z.enum(['ADMIN', 'MANAGER', 'STAFF', 'VIEWER']) });

export async function GET(request: NextRequest, { params }: { params: { organizationId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const parsedParams = paramsSchema.safeParse(params);
    if (!parsedParams.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid organization identifier.');
    const userId = await getAuthenticatedUserId();
    await requireOrganizationAccess(userId, parsedParams.data.organizationId, 'members:read');
    return success({ members: await listMembers(parsedParams.data.organizationId) }, 200, correlationId);
  });
}

export async function PATCH(request: NextRequest, { params }: { params: { organizationId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const parsedParams = paramsSchema.safeParse(params);
    if (!parsedParams.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid organization identifier.');
    const body = roleSchema.safeParse(await parseJson(request));
    if (!body.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid member role update.', body.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })));
    const userId = await getAuthenticatedUserId();
    await requireOrganizationAccess(userId, parsedParams.data.organizationId, 'members:update');
    const member = await changeMemberRole(parsedParams.data.organizationId, body.data.memberId, body.data.role);
    return success({ member }, 200, correlationId);
  });
}
