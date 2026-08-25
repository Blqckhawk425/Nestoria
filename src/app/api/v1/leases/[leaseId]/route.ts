export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { getLease, updateLease } from '@/server/leases/lease.service';

const updateSchema = z.object({
  status: z.enum(['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED', 'PENDING']).optional(),
  rentAmount: z.number().int().min(0).optional(),
  endDate: z.string().optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export async function GET(request: NextRequest, { params }: { params: { leaseId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const lease = await getLease(organizationId, params.leaseId);
    return success({ lease }, 200, correlationId);
  });
}

export async function PATCH(request: NextRequest, { params }: { params: { leaseId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid update.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, null);
    const lease = await updateLease(organizationId, params.leaseId, userId, parsed.data as any, correlationId);
    return success({ lease }, 200, correlationId);
  });
}
