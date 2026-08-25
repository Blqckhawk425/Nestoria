export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { createInvoice, listInvoices, getArrears } from '@/server/finance/invoice.service';

const createSchema = z.object({
  organizationId: z.string().optional(),
  leaseId: z.string().cuid().optional().nullable(),
  propertyId: z.string().cuid().optional().nullable(),
  unitId: z.string().cuid().optional().nullable(),
  tenantId: z.string().cuid(),
  landlordId: z.string().cuid().optional().nullable(),
  dueDate: z.string().min(4),
  issueDate: z.string().optional(),
  currency: z.enum(['NGN', 'USD', 'GBP', 'EUR']).optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
  lines: z.array(z.object({ description: z.string().trim().min(1).max(200), quantity: z.number().int().min(1).max(1000), unitPrice: z.number().int().min(0) })).min(1).max(20),
});

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const status = request.nextUrl.searchParams.get('status') as any || undefined;
    const tenantId = request.nextUrl.searchParams.get('tenantId') || undefined;
    const overdueOnly = request.nextUrl.searchParams.get('overdue') === 'true';
    const arrearsOnly = request.nextUrl.searchParams.get('arrears') === 'true';
    if (arrearsOnly) {
      const data = await getArrears(organizationId);
      return success({ arrears: data.arrears, totalArrears: data.totalArrears, count: data.count }, 200, correlationId);
    }
    const invoices = await listInvoices(organizationId, { status, tenantId, overdueOnly });
    return success({ invoices }, 200, correlationId);
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid invoice.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const invoice = await createInvoice({
      organizationId,
      actorId: userId,
      leaseId: parsed.data.leaseId,
      propertyId: parsed.data.propertyId,
      unitId: parsed.data.unitId,
      tenantId: parsed.data.tenantId,
      landlordId: parsed.data.landlordId,
      dueDate: parsed.data.dueDate,
      issueDate: parsed.data.issueDate,
      currency: parsed.data.currency,
      notes: parsed.data.notes,
      lines: parsed.data.lines,
      correlationId,
    });
    return success({ invoice }, 201, correlationId);
  });
}

