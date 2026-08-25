export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { createMaintenance, listMaintenance, getMaintenanceStats } from '@/server/maintenance/maintenance.service';

const createSchema = z.object({
  organizationId: z.string().optional(),
  propertyId: z.string().cuid(),
  unitId: z.string().cuid().optional().nullable(),
  tenantId: z.string().cuid().optional().nullable(),
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(2000),
  category: z.enum(['PLUMBING', 'ELECTRICAL', 'HVAC', 'GENERAL', 'SECURITY', 'CLEANING', 'OTHER']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
});

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const status = request.nextUrl.searchParams.get('status') as any || undefined;
    const propertyId = request.nextUrl.searchParams.get('propertyId') || undefined;
    const stats = request.nextUrl.searchParams.get('stats') === 'true';
    if (stats) {
      const data = await getMaintenanceStats(organizationId);
      return success({ stats: data }, 200, correlationId);
    }
    const items = await listMaintenance(organizationId, { status, propertyId });
    return success({ maintenance: items }, 200, correlationId);
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid maintenance.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const maintenance = await createMaintenance({
      organizationId,
      reportedById: userId,
      propertyId: parsed.data.propertyId,
      unitId: parsed.data.unitId,
      tenantId: parsed.data.tenantId,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category as any,
      priority: parsed.data.priority as any,
      correlationId,
    });
    return success({ maintenance }, 201, correlationId);
  });
}

