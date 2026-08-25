export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantFromBody, resolveTenantContext } from '@/server/http/tenant';
import { prisma } from '@/server/db/prisma';

const schema = z.object({
  organizationId: z.string().optional(),
  emailEnabled: z.boolean().optional(),
  whatsappEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId, userId } = await resolveTenantContext(request);
    const pref = await prisma.notificationPreference.findFirst({ where: { organizationId, userId } });
    return success({ preference: pref ?? { emailEnabled: true, whatsappEnabled: false, inAppEnabled: true } }, 200, correlationId);
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid preference.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const pref = await prisma.notificationPreference.upsert({
      where: { organizationId_userId: { organizationId, userId } },
      create: { organizationId, userId, emailEnabled: parsed.data.emailEnabled ?? true, whatsappEnabled: parsed.data.whatsappEnabled ?? false, inAppEnabled: parsed.data.inAppEnabled ?? true },
      update: { emailEnabled: parsed.data.emailEnabled, whatsappEnabled: parsed.data.whatsappEnabled, inAppEnabled: parsed.data.inAppEnabled },
    });
    return success({ preference: pref }, 200, correlationId);
  });
}

