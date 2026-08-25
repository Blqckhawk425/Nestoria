export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { getProperty, updateProperty, deleteProperty } from '@/server/properties/property.service';

const updateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  type: z.enum(['RESIDENTIAL', 'COMMERCIAL', 'MIXED_USE', 'INDUSTRIAL', 'LAND']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'UNDER_MAINTENANCE', 'SOLD']).optional(),
  address: z.string().trim().min(5).max(300).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().max(80).optional(),
  country: z.string().trim().max(80).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
});

export async function GET(request: NextRequest, { params }: { params: { propertyId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request, 'property:read');
    const property = await getProperty(organizationId, params.propertyId);
    return success({ property }, 200, correlationId);
  });
}

export async function PATCH(request: NextRequest, { params }: { params: { propertyId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid update.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, null, 'property:manage');
    const property = await updateProperty(organizationId, params.propertyId, userId, parsed.data as any, correlationId);
    return success({ property }, 200, correlationId);
  });
}

export async function DELETE(request: NextRequest, { params }: { params: { propertyId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { userId, organizationId } = await resolveTenantContext(request, 'property:manage');
    await deleteProperty(organizationId, params.propertyId, userId, correlationId);
    return success({ ok: true }, 200, correlationId);
  });
}
