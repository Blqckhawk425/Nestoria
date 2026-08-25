export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';

import { getAuthenticatedUserId } from '@/server/security/session';
import { createOrganization, listOrganizations } from '@/server/organizations/organization.service';
import { AppError } from '@/server/errors/app-error';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { handleRoute } from '@/server/http/route';

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  defaultCurrency: z.enum(['NGN', 'USD', 'GBP', 'EUR']).default('NGN'),
});

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const userId = await getAuthenticatedUserId();
    return success({ organizations: await listOrganizations(userId) }, 200, correlationId);
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const userId = await getAuthenticatedUserId();
    const result = createSchema.safeParse(await parseJson(request));
    if (!result.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid organization details.', result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })));
    return success({ organization: await createOrganization(userId, result.data) }, 201, correlationId);
  });
}

