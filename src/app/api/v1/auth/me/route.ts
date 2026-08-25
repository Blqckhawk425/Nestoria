export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';

import { publicUserSelect } from '@/server/auth/auth.service';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';
import { success } from '@/server/http/api-response';
import { handleRoute } from '@/server/http/route';
import { getAuthenticatedUserId } from '@/server/security/session';

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const userId = await getAuthenticatedUserId();
    const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect });
    if (!user) throw new AppError('AUTHENTICATION_REQUIRED', 401, 'Authentication is required.');
    return success({ user }, 200, correlationId);
  });
}

