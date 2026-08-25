export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { resolveTenantContext } from '@/server/http/tenant';
import { prisma } from '@/server/db/prisma';

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId, userId } = await resolveTenantContext(request);
    const unreadOnly = request.nextUrl.searchParams.get('unread') === 'true';
    const where: any = { organizationId, userId };
    if (unreadOnly) where.isRead = false;
    const notifications = await prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, take: 50 });
    return success({ notifications }, 200, correlationId);
  });
}

