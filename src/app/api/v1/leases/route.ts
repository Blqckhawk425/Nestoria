export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { createLease, listLeases } from '@/server/leases/lease.service';

const createSchema = z.object({
  organizationId: z.string().optional(),
  propertyId: z.string().cuid(),
  unitId: z.string().cuid().optional().nullable(),
  tenantId: z.string().cuid(),
  landlordId: z.string().cuid().optional().nullable(),
  agentId: z.string().cuid().optional().nullable(),
  startDate: z.string().min(4),
  endDate: z.string().min(4),
  rentAmount: z.number().int().min(0),
  currency: z.enum(['NGN', 'USD', 'GBP', 'EUR']).optional(),
  depositAmount: z.number().int().min(0).optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED', 'PENDING']).optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const propertyId = request.nextUrl.searchParams.get('propertyId') || undefined;
    const tenantId = request.nextUrl.searchParams.get('tenantId') || undefined;
    const status = request.nextUrl.searchParams.get('status') || undefined;
    const leases = await listLeases(organizationId, { propertyId, tenantId, status });
    return success({ leases }, 200, correlationId);
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid lease.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const lease = await createLease({
      organizationId,
      actorId: userId,
      propertyId: parsed.data.propertyId,
      unitId: parsed.data.unitId,
      tenantId: parsed.data.tenantId,
      landlordId: parsed.data.landlordId,
      agentId: parsed.data.agentId,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      rentAmount: parsed.data.rentAmount,
      currency: parsed.data.currency,
      depositAmount: parsed.data.depositAmount,
      status: parsed.data.status,
      notes: parsed.data.notes,
      correlationId,
    });
    return success({ lease }, 201, correlationId);
  });
}

