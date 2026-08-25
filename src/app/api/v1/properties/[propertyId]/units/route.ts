export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { createUnit, listUnits } from '@/server/properties/unit.service';

const createSchema = z.object({
  organizationId: z.string().optional(),
  unitNumber: z.string().trim().min(1).max(20),
  floor: z.number().int().optional().nullable(),
  bedrooms: z.number().int().min(0).max(20).optional(),
  bathrooms: z.number().int().min(0).max(20).optional(),
  areaSqFt: z.number().int().min(0).max(100000).optional().nullable(),
  rentAmount: z.number().int().min(0).max(1000000000).optional(),
  currency: z.enum(['NGN', 'USD', 'GBP', 'EUR']).optional(),
  status: z.enum(['VACANT', 'OCCUPIED', 'RESERVED', 'UNDER_MAINTENANCE', 'INACTIVE']).optional(),
  description: z.string().trim().max(1000).optional(),
  buildingId: z.string().optional().nullable(),
});

export async function GET(request: NextRequest, { params }: { params: { propertyId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request, 'property:read');
    const status = request.nextUrl.searchParams.get('status') || undefined;
    const units = await listUnits(organizationId, params.propertyId, { status });
    return success({ units }, 200, correlationId);
  });
}

export async function POST(request: NextRequest, { params }: { params: { propertyId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid unit.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId, 'property:manage');
    const unit = await createUnit({
      organizationId,
      actorId: userId,
      propertyId: params.propertyId,
      buildingId: parsed.data.buildingId,
      unitNumber: parsed.data.unitNumber,
      floor: parsed.data.floor,
      bedrooms: parsed.data.bedrooms,
      bathrooms: parsed.data.bathrooms,
      areaSqFt: parsed.data.areaSqFt,
      rentAmount: parsed.data.rentAmount,
      currency: parsed.data.currency,
      status: parsed.data.status,
      description: parsed.data.description,
      correlationId,
    });
    return success({ unit }, 201, correlationId);
  });
}
