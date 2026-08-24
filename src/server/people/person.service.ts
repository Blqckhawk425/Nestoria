import 'server-only';
import { Prisma, PersonType } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';

const select = {
  id: true,
  organizationId: true,
  type: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  address: true,
  notes: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PersonSelect;

export type PublicPerson = Prisma.PersonGetPayload<{ select: typeof select }>;

export async function createPerson(input: {
  organizationId: string;
  actorId: string;
  type: PersonType;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
  correlationId?: string;
}) {
  const person = await prisma.person.create({
    data: {
      organizationId: input.organizationId,
      type: input.type,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      email: input.email?.trim().toLowerCase() || null,
      phone: input.phone?.trim() || null,
      address: input.address?.trim() || null,
      notes: input.notes?.trim() || null,
    },
    select,
  });
  await prisma.auditLog.create({
    data: { actorId: input.actorId, organizationId: input.organizationId, action: 'PERSON_CREATED', resourceType: 'person', resourceId: person.id, correlationId: input.correlationId, metadata: { type: person.type } as any },
  });
  return person;
}

export async function listPersons(organizationId: string, type?: PersonType, opts?: { search?: string; limit?: number; offset?: number }) {
  const where: Prisma.PersonWhereInput = { organizationId };
  if (type) where.type = type;
  if (opts?.search) {
    where.OR = [
      { firstName: { contains: opts.search, mode: 'insensitive' } },
      { lastName: { contains: opts.search, mode: 'insensitive' } },
      { email: { contains: opts.search, mode: 'insensitive' } },
    ];
  }
  return prisma.person.findMany({
    where,
    select,
    orderBy: { createdAt: 'desc' },
    take: Math.min(opts?.limit ?? 50, 100),
    skip: opts?.offset ?? 0,
  });
}

export async function getPerson(organizationId: string, personId: string) {
  const person = await prisma.person.findFirst({ where: { id: personId, organizationId }, select });
  if (!person) throw new AppError('NOT_FOUND', 404, 'Person not found.');
  return person;
}

export async function updatePerson(organizationId: string, personId: string, actorId: string, data: Partial<{ firstName: string; lastName: string; email: string; phone: string; address: string; notes: string; isActive: boolean }>, correlationId?: string) {
  await getPerson(organizationId, personId);
  const updated = await prisma.person.update({
    where: { id: personId },
    data: {
      ...(data.firstName ? { firstName: data.firstName.trim() } : {}),
      ...(data.lastName ? { lastName: data.lastName.trim() } : {}),
      ...(data.email !== undefined ? { email: data.email?.trim().toLowerCase() || null } : {}),
      ...(data.phone !== undefined ? { phone: data.phone?.trim() || null } : {}),
      ...(data.address !== undefined ? { address: data.address?.trim() || null } : {}),
      ...(data.notes !== undefined ? { notes: data.notes?.trim() || null } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
    select,
  });
  await prisma.auditLog.create({ data: { actorId, organizationId, action: 'PERSON_UPDATED', resourceType: 'person', resourceId: personId, correlationId } });
  return updated;
}

export async function deletePerson(organizationId: string, personId: string, actorId: string, correlationId?: string) {
  await getPerson(organizationId, personId);
  const leaseCount = await prisma.lease.count({ where: { organizationId, OR: [{ tenantId: personId }, { landlordId: personId }, { agentId: personId }] } });
  if (leaseCount > 0) throw new AppError('CONFLICT', 409, 'Cannot delete person linked to leases.');
  await prisma.person.delete({ where: { id: personId } });
  await prisma.auditLog.create({ data: { actorId, organizationId, action: 'PERSON_DELETED', resourceType: 'person', resourceId: personId, correlationId } });
}
