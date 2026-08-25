export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { createConversation, listConversations } from '@/server/communication/conversation.service';

const createSchema = z.object({
  organizationId: z.string().optional(),
  title: z.string().trim().max(120).optional().nullable(),
  participantUserIds: z.array(z.string().cuid()).min(1).max(20),
  propertyId: z.string().cuid().optional().nullable(),
  maintenanceId: z.string().cuid().optional().nullable(),
});

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId, userId } = await resolveTenantContext(request);
    const conversations = await listConversations(organizationId, userId);
    return success({ conversations }, 200, correlationId);
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid conversation.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const convo = await createConversation({
      organizationId,
      actorId: userId,
      title: parsed.data.title,
      participantUserIds: parsed.data.participantUserIds,
      propertyId: parsed.data.propertyId,
      maintenanceId: parsed.data.maintenanceId,
      correlationId,
    });
    return success({ conversation: convo }, 201, correlationId);
  });
}

