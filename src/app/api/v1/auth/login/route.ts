export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';

import { authenticateUser } from '@/server/auth/auth.service';
import { AppError } from '@/server/errors/app-error';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { handleRoute } from '@/server/http/route';
import { assertRateLimit } from '@/server/security/rate-limit';
import { createSession } from '@/server/security/session';

const schema = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(128) });

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    assertRateLimit(`login:${request.headers.get('x-forwarded-for') ?? 'unknown'}`, 10, 60_000);
    const result = schema.safeParse(await parseJson(request));
    if (!result.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid login details.', result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })));
    const user = await authenticateUser(result.data.email, result.data.password);
    await createSession(user.id);
    return success({ user }, 200, correlationId);
  });
}

