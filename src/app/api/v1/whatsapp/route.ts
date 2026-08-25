export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext } from '@/server/http/tenant';
import { prisma } from '@/server/db/prisma';

/**
 * Phase 6 â€” WhatsApp Channel Architecture
 * System of record is Nestora. WhatsApp is dispatch channel.
 * This endpoint manages channel config + placeholder webhook verification.
 * Real WhatsApp Business API integration requires PHONE_NUMBER_ID + ACCESS_TOKEN (server-only).
 */

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const channel = await prisma.whatsAppChannel.findFirst({ where: { organizationId } });
    return success({ channel: channel ?? { isEnabled: false, webhookVerified: false } }, 200, correlationId);
  });
}

const schema = z.object({
  isEnabled: z.boolean(),
  phoneNumberId: z.string().trim().max(100).optional().nullable(),
});

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid channel.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { organizationId, userId } = await resolveTenantContext(request);
    const channel = await prisma.whatsAppChannel.upsert({
      where: { organizationId },
      create: { organizationId, isEnabled: parsed.data.isEnabled, phoneNumberId: parsed.data.phoneNumberId || null, accessTokenSet: !!process.env.WHATSAPP_ACCESS_TOKEN, webhookVerified: false },
      update: { isEnabled: parsed.data.isEnabled, phoneNumberId: parsed.data.phoneNumberId || null },
    });
    await prisma.auditLog.create({ data: { actorId: userId, organizationId, action: 'WHATSAPP_DISPATCHED', resourceType: 'whatsapp_channel', resourceId: channel.id, correlationId, metadata: { isEnabled: channel.isEnabled } as any } });
    return success({ channel }, 200, correlationId);
  });
}

