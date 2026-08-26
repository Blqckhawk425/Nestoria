export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { resolveTenantContext } from '@/server/http/tenant';
import { listTools } from '@/server/nova/tools';
import { listActions } from '@/server/nova/actions';

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    await resolveTenantContext(request);
    const tools = listTools();
    const actions = listActions();
    return success({ tools, actions }, 200, correlationId);
  });
}
