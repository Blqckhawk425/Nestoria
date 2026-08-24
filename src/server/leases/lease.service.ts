import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';

const select = {
  id: true,
  organizationId: true,
  propertyId: true,
  unitId: true,
  tenantId: true,
  landlordId: true,
  agentId: true,
  startDate: true,
  endDate: true,
  rentAmount: true,
  currency: true,
  depositAmount: true,
  status: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.LeaseSelect;

export async function createLease(input: {
  organizationId: string;
  actorId: string;
  propertyId: string;
  unitId?: string | null;
  tenantId: string;
  landlordId?: string | null;
  agentId?: string | null;
  startDate: string;
  endDate: string;
  rentAmount: number;
  currency?: string;
  depositAmount?: number;
  status?: string;
  notes?: string | null;
  correlationId?: string;
}) {
  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) throw new AppError('VALIDATION_ERROR', 400, 'Invalid lease dates.');
  if (end <= start) throw new AppError('VALIDATION_ERROR', 400, 'Lease end must be after start.');

  // Verify tenant belongs to org and is TENANT type
  const tenant = await prisma.person.findFirst({ where: { id: input.tenantId, organizationId: input.organizationId } });
  if (!tenant) throw new AppError('NOT_FOUND', 404, 'Tenant not found.');
  if (tenant.type !== 'TENANT') throw new AppError('VALIDATION_ERROR', 400, 'Person is not a TENANT.');

  // Verify property belongs to org
  const property = await prisma.property.findFirst({ where: { id: input.propertyId, organizationId: input.organizationId }, select: { id: true } });
  if (!property) throw new AppError('NOT_FOUND', 404, 'Property not found.');

  if (input.unitId) {
    const unit = await prisma.unit.findFirst({ where: { id: input.unitId, propertyId: input.propertyId, organizationId: input.organizationId } });
    if (!unit) throw new AppError('NOT_FOUND', 404, 'Unit not found for this property.');
    // Check unit not already leased active
    const activeLease = await prisma.lease.findFirst({ where: { unitId: input.unitId, organizationId: input.organizationId, status: 'ACTIVE' } });
    if (activeLease) throw new AppError('CONFLICT', 409, 'Unit already has an active lease.');
  }

  if (input.landlordId) {
    const landlord = await prisma.person.findFirst({ where: { id: input.landlordId, organizationId: input.organizationId } });
    if (!landlord) throw new AppError('NOT_FOUND', 404, 'Landlord not found.');
  }

  const lease = await prisma.lease.create({
    data: {
      organizationId: input.organizationId,
      propertyId: input.propertyId,
      unitId: input.unitId || null,
      tenantId: input.tenantId,
      landlordId: input.landlordId || null,
      agentId: input.agentId || null,
      startDate: start,
      endDate: end,
      rentAmount: input.rentAmount,
      currency: input.currency || 'NGN',
      depositAmount: input.depositAmount ?? 0,
      status: (input.status as any) ?? 'DRAFT',
      notes: input.notes?.trim() || null,
    },
    select,
  });

  // If lease is ACTIVE, mark unit OCCUPIED
  if (lease.status === 'ACTIVE' && lease.unitId) {
    await prisma.unit.update({ where: { id: lease.unitId }, data: { status: 'OCCUPIED' } });
  }

  await prisma.auditLog.create({
    data: { actorId: input.actorId, organizationId: input.organizationId, action: 'LEASE_CREATED', resourceType: 'lease', resourceId: lease.id, correlationId: input.correlationId },
  });
  return lease;
}

export async function listLeases(organizationId: string, opts?: { propertyId?: string; tenantId?: string; status?: string; limit?: number; offset?: number }) {
  const where: Prisma.LeaseWhereInput = { organizationId };
  if (opts?.propertyId) where.propertyId = opts.propertyId;
  if (opts?.tenantId) where.tenantId = opts.tenantId;
  if (opts?.status) where.status = opts.status as any;
  return prisma.lease.findMany({
    where,
    select: {
      ...select,
      property: { select: { id: true, name: true } },
      unit: { select: { id: true, unitNumber: true } },
      tenant: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: Math.min(opts?.limit ?? 50, 100),
    skip: opts?.offset ?? 0,
  });
}

export async function getLease(organizationId: string, leaseId: string) {
  const lease = await prisma.lease.findFirst({
    where: { id: leaseId, organizationId },
    select: { ...select, property: { select: { id: true, name: true } }, unit: { select: { id: true, unitNumber: true } }, tenant: { select: { id: true, firstName: true, lastName: true } } },
  });
  if (!lease) throw new AppError('NOT_FOUND', 404, 'Lease not found.');
  return lease;
}

export async function updateLease(organizationId: string, leaseId: string, actorId: string, data: Partial<{ status: string; rentAmount: number; endDate: string; notes: string }>, correlationId?: string) {
  const lease = await getLease(organizationId, leaseId);
  const updated = await prisma.lease.update({
    where: { id: leaseId },
    data: {
      ...(data.status ? { status: data.status as any } : {}),
      ...(data.rentAmount !== undefined ? { rentAmount: data.rentAmount } : {}),
      ...(data.endDate ? { endDate: new Date(data.endDate) } : {}),
      ...(data.notes !== undefined ? { notes: data.notes?.trim() || null } : {}),
    },
    select,
  });

  const action = data.status === 'TERMINATED' ? 'LEASE_TERMINATED' : 'LEASE_UPDATED';
  await prisma.auditLog.create({ data: { actorId, organizationId, action: action as any, resourceType: 'lease', resourceId: leaseId, correlationId } });

  // Handle unit status on termination
  if (data.status === 'TERMINATED' && lease.unitId) {
    await prisma.unit.update({ where: { id: lease.unitId }, data: { status: 'VACANT' } });
  }
  return updated;
}
