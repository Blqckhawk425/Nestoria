import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';

const select = {
  id: true,
  organizationId: true,
  propertyId: true,
  buildingId: true,
  unitNumber: true,
  floor: true,
  bedrooms: true,
  bathrooms: true,
  areaSqFt: true,
  rentAmount: true,
  currency: true,
  status: true,
  description: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UnitSelect;

export async function createUnit(input: {
  organizationId: string;
  actorId: string;
  propertyId: string;
  buildingId?: string | null;
  unitNumber: string;
  floor?: number | null;
  bedrooms?: number;
  bathrooms?: number;
  areaSqFt?: number | null;
  rentAmount?: number;
  currency?: string;
  status?: string;
  description?: string;
  correlationId?: string;
}) {
  // Verify property belongs to org
  const property = await prisma.property.findFirst({ where: { id: input.propertyId, organizationId: input.organizationId }, select: { id: true } });
  if (!property) throw new AppError('NOT_FOUND', 404, 'Property not found.');
  if (input.buildingId) {
    const building = await prisma.building.findFirst({ where: { id: input.buildingId, propertyId: input.propertyId, organizationId: input.organizationId } });
    if (!building) throw new AppError('NOT_FOUND', 404, 'Building not found for this property.');
  }
  try {
    const unit = await prisma.unit.create({
      data: {
        organizationId: input.organizationId,
        propertyId: input.propertyId,
        buildingId: input.buildingId || null,
        unitNumber: input.unitNumber.trim(),
        floor: input.floor ?? null,
        bedrooms: input.bedrooms ?? 1,
        bathrooms: input.bathrooms ?? 1,
        areaSqFt: input.areaSqFt ?? null,
        rentAmount: input.rentAmount ?? 0,
        currency: input.currency || 'NGN',
        status: (input.status as any) ?? 'VACANT',
        description: input.description?.trim() || null,
      },
      select,
    });
    await prisma.auditLog.create({
      data: { actorId: input.actorId, organizationId: input.organizationId, action: 'UNIT_CREATED', resourceType: 'unit', resourceId: unit.id, correlationId: input.correlationId },
    });
    return unit;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new AppError('CONFLICT', 409, 'Unit number already exists for this property.');
    throw e;
  }
}

export async function listUnits(organizationId: string, propertyId: string, opts?: { status?: string; buildingId?: string }) {
  // verify property ownership
  const property = await prisma.property.findFirst({ where: { id: propertyId, organizationId }, select: { id: true } });
  if (!property) throw new AppError('NOT_FOUND', 404, 'Property not found.');
  const where: Prisma.UnitWhereInput = { organizationId, propertyId };
  if (opts?.status) where.status = opts.status as any;
  if (opts?.buildingId) where.buildingId = opts.buildingId;
  return prisma.unit.findMany({ where, select, orderBy: { unitNumber: 'asc' } });
}

export async function getUnit(organizationId: string, unitId: string) {
  const unit = await prisma.unit.findFirst({ where: { id: unitId, organizationId }, select });
  if (!unit) throw new AppError('NOT_FOUND', 404, 'Unit not found.');
  return unit;
}

export async function updateUnit(organizationId: string, unitId: string, actorId: string, data: Partial<{ unitNumber: string; floor: number; bedrooms: number; bathrooms: number; areaSqFt: number; rentAmount: number; currency: string; status: string; description: string; buildingId: string }>, correlationId?: string) {
  await getUnit(organizationId, unitId);
  const updated = await prisma.unit.update({
    where: { id: unitId },
    data: {
      ...(data.unitNumber ? { unitNumber: data.unitNumber.trim() } : {}),
      ...(data.floor !== undefined ? { floor: data.floor } : {}),
      ...(data.bedrooms !== undefined ? { bedrooms: data.bedrooms } : {}),
      ...(data.bathrooms !== undefined ? { bathrooms: data.bathrooms } : {}),
      ...(data.areaSqFt !== undefined ? { areaSqFt: data.areaSqFt } : {}),
      ...(data.rentAmount !== undefined ? { rentAmount: data.rentAmount } : {}),
      ...(data.currency ? { currency: data.currency } : {}),
      ...(data.status ? { status: data.status as any } : {}),
      ...(data.description !== undefined ? { description: data.description?.trim() || null } : {}),
      ...(data.buildingId !== undefined ? { buildingId: data.buildingId || null } : {}),
    },
    select,
  });
  await prisma.auditLog.create({ data: { actorId, organizationId, action: 'UNIT_UPDATED', resourceType: 'unit', resourceId: unitId, correlationId } });
  return updated;
}

export async function deleteUnit(organizationId: string, unitId: string, actorId: string, correlationId?: string) {
  await getUnit(organizationId, unitId);
  const leaseCount = await prisma.lease.count({ where: { unitId, organizationId } });
  if (leaseCount > 0) throw new AppError('CONFLICT', 409, 'Cannot delete unit with active leases.');
  await prisma.unit.delete({ where: { id: unitId } });
  await prisma.auditLog.create({ data: { actorId, organizationId, action: 'UNIT_DELETED', resourceType: 'unit', resourceId: unitId, correlationId } });
}
