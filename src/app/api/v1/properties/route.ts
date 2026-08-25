export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { createProperty, listProperties } from '@/server/properties/property.service';

const createSchema = z.object({
  organizationId: z.string().optional(),
  name: z.string().trim().min(2).max(120),
  type: z.enum(['RESIDENTIAL', 'COMMERCIAL', 'MIXED_USE', 'INDUSTRIAL', 'LAND']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'UNDER_MAINTENANCE', 'SOLD']).optional(),
  address: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().max(80).optional(),
  country: z.string().trim().max(80).optional(),
  description: z.string().trim().max(1000).optional(),
});

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request, 'property:read');
    const status = request.nextUrl.searchParams.get('status') || undefined;
    const search = request.nextUrl.searchParams.get('search') || undefined;
    const limit = request.nextUrl.searchParams.get('limit') ? Number(request.nextUrl.searchParams.get('limit')) : undefined;
    const offset = request.nextUrl.searchParams.get('offset') ? Number(request.nextUrl.searchParams.get('offset')) : undefined;
    const properties = await listProperties(organizationId, { status, search, limit, offset });
    return success({ properties }, 200, correlationId);
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid property details.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId, 'property:manage');
    const property = await createProperty({
      organizationId,
      actorId: userId,
      name: parsed.data.name,
      type: parsed.data.type,
      status: parsed.data.status,
      address: parsed.data.address,
      city: parsed.data.city,
      state: parsed.data.state,
      country: parsed.data.country,
      description: parsed.data.description,
      correlationId,
    });
    return success({ property }, 201, correlationId);
  });
}

