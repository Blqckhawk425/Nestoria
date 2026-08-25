export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { handleRoute } from '@/server/http/route';
import { success } from '@/server/http/api-response';
import { parseJson } from '@/server/http/request';
import { AppError } from '@/server/errors/app-error';
import { resolveTenantContext, resolveTenantFromBody } from '@/server/http/tenant';
import { createPerson, listPersons } from '@/server/people/person.service';

const createSchema = z.object({
  organizationId: z.string().optional(),
  type: z.enum(['LANDLORD', 'TENANT', 'AGENT', 'SERVICE_PROVIDER']),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export async function GET(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const { organizationId } = await resolveTenantContext(request);
    const type = request.nextUrl.searchParams.get('type') as any || undefined;
    const search = request.nextUrl.searchParams.get('search') || undefined;
    const persons = await listPersons(organizationId, type, { search });
    return success({ persons }, 200, correlationId);
  });
}

export async function POST(request: NextRequest) {
  return handleRoute(request, async (correlationId) => {
    const body = await parseJson(request);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, 'Invalid person.', parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
    const { userId, organizationId } = await resolveTenantFromBody(request, parsed.data.organizationId);
    const person = await createPerson({
      organizationId,
      actorId: userId,
      type: parsed.data.type as any,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      address: parsed.data.address,
      notes: parsed.data.notes,
      correlationId,
    });
    return success({ person }, 201, correlationId);
  });
}

