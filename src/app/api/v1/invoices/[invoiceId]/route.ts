export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { resolveTenantContext } from '@/server/http/tenant';
import { getInvoice } from '@/server/finance/invoice.service';

export async function GET(request: NextRequest, { params }: { params: { invoiceId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const invoice = await getInvoice(organizationId, params.invoiceId);
    return success({ invoice }, 200, correlationId);
  });
}
