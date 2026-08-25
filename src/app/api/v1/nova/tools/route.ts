export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { resolveTenantContext } from '@/server/http/tenant';
import { novaTools } from '@/server/nova/tools';

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    await resolveTenantContext(request);
    const tools = Object.values(novaTools).map((t) => ({ name: t.name, description: t.description, requiredPermission: t.requiredPermission }));
    return success({ tools }, 200, correlationId);
  });
}

