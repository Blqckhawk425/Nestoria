export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { resolveTenantContext } from '@/server/http/tenant';
import { getMaintenance } from '@/server/maintenance/maintenance.service';

export async function GET(request: NextRequest, { params }: { params: { maintenanceId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const maintenance = await getMaintenance(organizationId, params.maintenanceId);
    return success({ maintenance }, 200, correlationId);
  });
}
