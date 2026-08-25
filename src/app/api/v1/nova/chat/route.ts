export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantFromBody } from '@/server/http/tenant';
import { handleNovaChat } from '@/server/nova/nova.service';

const schema = z.object({
  organizationId: z.string().optional(),
  conversationId: z.string().cuid().optional().nullable(),
  message: z.string().trim().min(1).max(4000),
  requestedTools: z.array(z.string()).max(5).optional(),
});

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid Nova chat.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const result = await handleNovaChat({ organizationId, userId, conversationId: parsed.data.conversationId, message: parsed.data.message, requestedTools: parsed.data.requestedTools, correlationId });
    return success(result, 200, correlationId);
  });
}

