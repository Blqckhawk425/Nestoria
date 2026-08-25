export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { resolveTenantContext } from '@/server/http/tenant';
import { getLandlordStatement } from '@/server/finance/invoice.service';

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const landlordId = request.nextUrl.searchParams.get('landlordId');
    if (!landlordId) return success({ error: 'landlordId required' }, 400, correlationId);
    const from = request.nextUrl.searchParams.get('from') || undefined;
    const to = request.nextUrl.searchParams.get('to') || undefined;
    const statement = await getLandlordStatement(organizationId, landlordId, { from, to });
    return success({ statement }, 200, correlationId);
  });
}

