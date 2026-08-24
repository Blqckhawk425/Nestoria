import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';

const select = { id: true, organizationId: true, propertyId: true, name: true, floors: true, description: true, createdAt: true, updatedAt: true } satisfies Prisma.BuildingSelect;

export async function createBuilding(input: { organizationId: string; actorId: string; propertyId: string; name: string; floors?: number; description?: string; correlationId?: string }) {
  const property = await prisma.property.findFirst({ where: { id: input.propertyId, organizationId: input.organizationId }, select: { id: true } });
  if (!property) throw new AppError('NOT_FOUND', 404, 'Property not found.');
  const building = await prisma.building.create({ data: { organizationId: input.organizationId, propertyId: input.propertyId, name: input.name.trim(), floors: input.floors ?? 1, description: input.description?.trim() || null }, select });
  await prisma.auditLog.create({ data: { actorId: input.actorId, organizationId: input.organizationId, action: 'BUILDING_CREATED', resourceType: 'building', resourceId: building.id, correlationId: input.correlationId } });
  return building;
}

export async function listBuildings(organizationId: string, propertyId: string) {
  const property = await prisma.property.findFirst({ where: { id: propertyId, organizationId }, select: { id: true } });
  if (!property) throw new AppError('NOT_FOUND', 404, 'Property not found.');
  return prisma.building.findMany({ where: { organizationId, propertyId }, select, orderBy: { name: 'asc' } });
}
