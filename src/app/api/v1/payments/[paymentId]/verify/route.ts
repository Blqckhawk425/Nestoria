export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantFromBody } from '@/server/http/tenant';
import { verifyPayment } from '@/server/finance/payment.service';

const schema = z.object({ organizationId: z.string().optional() });

export async function POST(request: NextRequest, { params }: { params: { paymentId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request).catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid verify.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId as any);
    const payment = await verifyPayment(organizationId, params.paymentId, userId, correlationId);
    return success({ payment }, 200, correlationId);
  });
}
