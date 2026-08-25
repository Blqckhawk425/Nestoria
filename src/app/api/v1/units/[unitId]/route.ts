export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { getUnit, updateUnit, deleteUnit } from '@/server/properties/unit.service';

const updateSchema = z.object({
  unitNumber: z.string().trim().min(1).max(20).optional(),
  floor: z.number().int().optional().nullable(),
  bedrooms: z.number().int().min(0).max(20).optional(),
  bathrooms: z.number().int().min(0).max(20).optional(),
  areaSqFt: z.number().int().min(0).max(100000).optional().nullable(),
  rentAmount: z.number().int().min(0).optional(),
  currency: z.enum(['NGN', 'USD', 'GBP', 'EUR']).optional(),
  status: z.enum(['VACANT', 'OCCUPIED', 'RESERVED', 'UNDER_MAINTENANCE', 'INACTIVE']).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  buildingId: z.string().optional().nullable(),
});

export async function GET(request: NextRequest, { params }: { params: { unitId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request, 'property:read');
    const unit = await getUnit(organizationId, params.unitId);
    return success({ unit }, 200, correlationId);
  });
}

export async function PATCH(request: NextRequest, { params }: { params: { unitId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid unit update.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, null, 'property:manage');
    const unit = await updateUnit(organizationId, params.unitId, userId, parsed.data as any, correlationId);
    return success({ unit }, 200, correlationId);
  });
}

export async function DELETE(request: NextRequest, { params }: { params: { unitId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { userId, organizationId } = await resolveTenantContext(request, 'property:manage');
    await deleteUnit(organizationId, params.unitId, userId, correlationId);
    return success({ ok: true }, 200, correlationId);
  });
}
