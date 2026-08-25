export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantFromBody } from '@/server/http/tenant';
import { createPendingMutation, confirmMutation } from '@/server/nova/nova.service';

const createSchema = z.object({
  organizationId: z.string().optional(),
  action: z.string().trim().min(1).max(100),
  payload: z.any(),
});

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    // confirm flow: if pendingId present, confirm; otherwise create pending
    if ((body as any).pendingId) {
      const schema = z.object({ organizationId: z.string().optional(), pendingId: z.string().cuid(), confirmed: z.boolean() });
      const parsed = schema.safeParse(body);
      if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid confirm.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
      const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
      const result = await confirmMutation(organizationId, userId, parsed.data.pendingId, parsed.data.confirmed, correlationId);
      return success(result, 200, correlationId);
    }
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid pending mutation.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const pending = await createPendingMutation({ organizationId, userId, action: parsed.data.action, payload: parsed.data.payload });
    // Preview required â€” do NOT execute yet
    return success({ pendingId: pending.id, status: pending.status, preview: pending.payload }, 201, correlationId);
  });
}

