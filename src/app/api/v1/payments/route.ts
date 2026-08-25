export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantFromBody, resolveTenantContext } from '@/server/http/tenant';
import { initiatePayment, listPayments } from '@/server/finance/payment.service';

const schema = z.object({
  organizationId: z.string().optional(),
  invoiceId: z.string().cuid(),
  amount: z.number().int().min(1),
  currency: z.enum(['NGN', 'USD', 'GBP', 'EUR']).optional(),
  provider: z.enum(['PAYSTACK', 'FLUTTERWAVE', 'MOCK']).optional(),
  idempotencyKey: z.string().trim().min(8).max(100),
});

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const invoiceId = request.nextUrl.searchParams.get('invoiceId') || undefined;
    const payments = await listPayments(organizationId, { invoiceId });
    return success({ payments }, 200, correlationId);
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid payment.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const payment = await initiatePayment({
      organizationId,
      actorId: userId,
      invoiceId: parsed.data.invoiceId,
      amount: parsed.data.amount,
      currency: parsed.data.currency,
      provider: parsed.data.provider as any,
      idempotencyKey: parsed.data.idempotencyKey,
      correlationId,
    });
    return success({ payment }, 201, correlationId);
  });
}

