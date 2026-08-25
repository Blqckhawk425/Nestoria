export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { createBuilding, listBuildings } from '@/server/properties/building.service';

const createSchema = z.object({
  organizationId: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  floors: z.number().int().min(1).max(200).optional(),
  description: z.string().trim().max(1000).optional(),
});

export async function GET(request: NextRequest, { params }: { params: { propertyId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request, 'property:read');
    const buildings = await listBuildings(organizationId, params.propertyId);
    return success({ buildings }, 200, correlationId);
  });
}
export async function POST(request: NextRequest, { params }: { params: { propertyId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid building.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId, 'property:manage');
    const building = await createBuilding({ organizationId, actorId: userId, propertyId: params.propertyId, name: parsed.data.name, floors: parsed.data.floors, description: parsed.data.description, correlationId });
    return success({ building }, 201, correlationId);
  });
}
