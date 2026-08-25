export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';

import { registerUser } from '@/server/auth/auth.service';
import { AppError } from '@/server/errors/app-error';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { handleRoute } from '@/server/http/route';
import { createSession } from '@/server/security/session';
import { assertRateLimit } from '@/server/security/rate-limit';

const schema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(12).max(128),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
});

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    assertRateLimit(`register:${request.headers.get('x-forwarded-for') ?? 'unknown'}`, 5, 60_000);
    const result = schema.safeParse(await parseJson(request));
    if (!result.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid registration details.', result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })));
    const user = await registerUser(result.data);
    await createSession(user.id);
    return success({ user }, 201, correlationId);
  });
}

