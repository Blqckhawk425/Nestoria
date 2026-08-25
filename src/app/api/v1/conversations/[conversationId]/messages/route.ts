export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { getConversation, sendMessage } from '@/server/communication/conversation.service';

export async function GET(request: NextRequest, { params }: { params: { conversationId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId, userId } = await resolveTenantContext(request);
    const convo = await getConversation(organizationId, params.conversationId, userId);
    return success({ conversation: convo }, 200, correlationId);
  });
}

const schema = z.object({
  organizationId: z.string().optional(),
  body: z.string().trim().min(1).max(5000),
  channel: z.enum(['in_app', 'email', 'whatsapp']).optional(),
});

export async function POST(request: NextRequest, { params }: { params: { conversationId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid message.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const message = await sendMessage({
      organizationId,
      conversationId: params.conversationId,
      senderId: userId,
      body: parsed.data.body,
      channel: parsed.data.channel,
      correlationId,
    });
    return success({ message }, 201, correlationId);
  });
}
