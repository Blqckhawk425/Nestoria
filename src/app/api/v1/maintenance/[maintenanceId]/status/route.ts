export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantFromBody } from '@/server/http/tenant';
import { updateMaintenanceStatus, assignMaintenance } from '@/server/maintenance/maintenance.service';

const statusSchema = z.object({
  organizationId: z.string().optional(),
  toStatus: z.enum(['REPORTED', 'TRIAGED', 'ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'TENANT_CONFIRMED', 'CLOSED']),
  notes: z.string().trim().max(1000).optional(),
});

const assignSchema = z.object({
  organizationId: z.string().optional(),
  assignedToId: z.string().cuid(),
});

export async function POST(request: NextRequest, { params }: { params: { maintenanceId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    // Try assign first if assignedToId present
    const assignParsed = assignSchema.safeParse(body);
    if (assignParsed.success && (body as any).toStatus === undefined) {
      const { userId, organizationId } = await resolveTenantFromBody(request, assignParsed.data.organizationId, 'maintenance:manage');
      const maintenance = await assignMaintenance(organizationId, params.maintenanceId, userId, assignParsed.data.assignedToId, correlationId);
      return success({ maintenance }, 200, correlationId);
    }
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid status transition.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId, 'maintenance:manage');
    const maintenance = await updateMaintenanceStatus(organizationId, params.maintenanceId, userId, parsed.data.toStatus as any, parsed.data.notes, correlationId);
    return success({ maintenance }, 200, correlationId);
  });
}
