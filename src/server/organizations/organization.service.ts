import 'server-only';

import { Prisma } from '@prisma/client';

import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';

const organizationSelect = {
  id: true,
  name: true,
  slug: true,
  defaultCurrency: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.OrganizationSelect;

export type PublicOrganization = Prisma.OrganizationGetPayload<{ select: typeof organizationSelect }>;

function createSlug(name: string) {
  const root = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 48) || 'organization';
  return `${root}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function createOrganization(userId: string, input: { name: string; defaultCurrency: string }) {
  return prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: { name: input.name.trim(), slug: createSlug(input.name), defaultCurrency: input.defaultCurrency },
      select: organizationSelect,
    });
    await tx.organizationMember.create({ data: { organizationId: organization.id, userId, role: 'OWNER', permissions: ['*'] } });
    await tx.auditLog.create({
      data: { actorId: userId, organizationId: organization.id, action: 'ORGANIZATION_CREATED', resourceType: 'organization', resourceId: organization.id },
    });
    return organization;
  });
}

export async function listOrganizations(userId: string) {
  return prisma.organization.findMany({
    where: { isActive: true, members: { some: { userId } } },
    select: organizationSelect,
    orderBy: { name: 'asc' },
  });
}

export async function listMembers(organizationId: string) {
  return prisma.organizationMember.findMany({
    where: { organizationId },
    select: {
      id: true,
      role: true,
      permissions: true,
      createdAt: true,
      user: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function changeMemberRole(organizationId: string, memberId: string, role: 'ADMIN' | 'MANAGER' | 'STAFF' | 'VIEWER') {
  const member = await prisma.organizationMember.findFirst({ where: { id: memberId, organizationId }, select: { id: true } });
  if (!member) throw new AppError('NOT_FOUND', 404, 'Member not found.');
  return prisma.organizationMember.update({ where: { id: member.id }, data: { role } });
}
