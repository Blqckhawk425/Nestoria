import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';

const select = {
  id: true,
  organizationId: true,
  name: true,
  type: true,
  status: true,
  address: true,
  city: true,
  state: true,
  country: true,
  description: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PropertySelect;

export type PublicProperty = Prisma.PropertyGetPayload<{ select: typeof select }>;

export async function createProperty(input: {
  organizationId: string;
  actorId: string;
  name: string;
  type?: string;
  status?: string;
  address: string;
  city?: string;
  state?: string;
  country?: string;
  description?: string;
  correlationId?: string;
}) {
  const property = await prisma.property.create({
    data: {
      organizationId: input.organizationId,
      name: input.name.trim(),
      type: (input.type as any) ?? 'RESIDENTIAL',
      status: (input.status as any) ?? 'ACTIVE',
      address: input.address.trim(),
      city: input.city?.trim() || 'Lagos',
      state: input.state?.trim() || null,
      country: input.country?.trim() || 'Nigeria',
      description: input.description?.trim() || null,
      createdById: input.actorId,
    },
    select,
  });
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      organizationId: input.organizationId,
      action: 'PROPERTY_CREATED',
      resourceType: 'property',
      resourceId: property.id,
      correlationId: input.correlationId,
      metadata: { name: property.name } as any,
    },
  });
  return property;
}

export async function listProperties(organizationId: string, opts?: { status?: string; search?: string; limit?: number; offset?: number }) {
  const where: Prisma.PropertyWhereInput = { organizationId };
  if (opts?.status) where.status = opts.status as any;
  if (opts?.search) where.name = { contains: opts.search, mode: 'insensitive' };
  return prisma.property.findMany({
    where,
    select,
    orderBy: { createdAt: 'desc' },
    take: Math.min(opts?.limit ?? 50, 100),
    skip: opts?.offset ?? 0,
  });
}

export async function getProperty(organizationId: string, propertyId: string) {
  const property = await prisma.property.findFirst({ where: { id: propertyId, organizationId }, select });
  if (!property) throw new AppError('NOT_FOUND', 404, 'Property not found.');
  return property;
}

export async function updateProperty(organizationId: string, propertyId: string, actorId: string, data: Partial<{ name: string; type: string; status: string; address: string; city: string; state: string; country: string; description: string }>, correlationId?: string) {
  await getProperty(organizationId, propertyId);
  const updated = await prisma.property.update({
    where: { id: propertyId },
    data: {
      ...(data.name ? { name: data.name.trim() } : {}),
      ...(data.type ? { type: data.type as any } : {}),
      ...(data.status ? { status: data.status as any } : {}),
      ...(data.address ? { address: data.address.trim() } : {}),
      ...(data.city ? { city: data.city.trim() } : {}),
      ...(data.state !== undefined ? { state: data.state?.trim() || null } : {}),
      ...(data.country ? { country: data.country.trim() } : {}),
      ...(data.description !== undefined ? { description: data.description?.trim() || null } : {}),
    },
    select,
  });
  await prisma.auditLog.create({
    data: { actorId, organizationId, action: 'PROPERTY_UPDATED', resourceType: 'property', resourceId: propertyId, correlationId },
  });
  return updated;
}

export async function deleteProperty(organizationId: string, propertyId: string, actorId: string, correlationId?: string) {
  const property = await getProperty(organizationId, propertyId);
  // Prevent delete if dependencies exist (units/leases)
  const unitCount = await prisma.unit.count({ where: { propertyId, organizationId } });
  if (unitCount > 0) throw new AppError('CONFLICT', 409, 'Cannot delete property with existing units. Delete units first.');
  await prisma.property.delete({ where: { id: propertyId } });
  await prisma.auditLog.create({
    data: { actorId, organizationId, action: 'PROPERTY_DELETED', resourceType: 'property', resourceId: propertyId, correlationId, metadata: { name: property.name } as any },
  });
}
