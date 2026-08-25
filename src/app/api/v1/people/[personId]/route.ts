export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { getPerson, updatePerson, deletePerson } from '@/server/people/person.service';

const updateSchema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email().max(254).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest, { params }: { params: { personId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const person = await getPerson(organizationId, params.personId);
    return success({ person }, 200, correlationId);
  });
}

export async function PATCH(request: NextRequest, { params }: { params: { personId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid update.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, null);
    const person = await updatePerson(organizationId, params.personId, userId, parsed.data as any, correlationId);
    return success({ person }, 200, correlationId);
  });
}

export async function DELETE(request: NextRequest, { params }: { params: { personId: string } }) {
  return handleRoute(request, async (correlationId) => {
    const { userId, organizationId } = await resolveTenantContext(request);
    await deletePerson(organizationId, params.personId, userId, correlationId);
    return success({ ok: true }, 200, correlationId);
  });
}
