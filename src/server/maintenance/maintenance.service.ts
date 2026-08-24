import 'server-only';
import { Prisma, MaintenanceStatus, MaintenanceCategory, MaintenancePriority, EvidenceType } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';

// Allowed MIME and size limits (server-side validation)
const ALLOWED_MIME: Record<EvidenceType, string[]> = {
  PHOTO: ['image/jpeg', 'image/png', 'image/webp'],
  VIDEO: ['video/mp4', 'video/webm', 'video/quicktime'],
  VOICE: ['audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/wav', 'audio/webm'],
  DOCUMENT: ['application/pdf', 'image/jpeg', 'image/png'],
};
const MAX_SIZE: Record<EvidenceType, number> = {
  PHOTO: 10 * 1024 * 1024,
  VIDEO: 50 * 1024 * 1024,
  VOICE: 20 * 1024 * 1024,
  DOCUMENT: 10 * 1024 * 1024,
};

const TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  REPORTED: ['TRIAGED', 'CLOSED'],
  TRIAGED: ['ASSIGNED', 'CLOSED'],
  ASSIGNED: ['ACCEPTED', 'CLOSED'],
  ACCEPTED: ['IN_PROGRESS', 'CLOSED'],
  IN_PROGRESS: ['COMPLETED', 'CLOSED'],
  COMPLETED: ['TENANT_CONFIRMED', 'CLOSED'],
  TENANT_CONFIRMED: ['CLOSED'],
  CLOSED: [],
};

export function isValidTransition(from: MaintenanceStatus, to: MaintenanceStatus) {
  return (TRANSITIONS[from] || []).includes(to);
}

export function validateEvidence(type: EvidenceType, mimeType: string, sizeBytes: number) {
  const allowed = ALLOWED_MIME[type];
  if (!allowed.includes(mimeType.toLowerCase())) throw new AppError('VALIDATION_ERROR', 400, `MIME ${mimeType} not allowed for ${type}. Allowed: ${allowed.join(', ')}`);
  if (sizeBytes > MAX_SIZE[type]) throw new AppError('VALIDATION_ERROR', 400, `${type} exceeds ${MAX_SIZE[type] / 1024 / 1024}MB limit.`);
  if (sizeBytes <= 0) throw new AppError('VALIDATION_ERROR', 400, 'File size must be > 0.');
}

const select = {
  id: true,
  organizationId: true,
  propertyId: true,
  unitId: true,
  tenantId: true,
  reportedById: true,
  title: true,
  description: true,
  category: true,
  priority: true,
  status: true,
  assignedToId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MaintenanceRequestSelect;

export async function createMaintenance(input: {
  organizationId: string;
  reportedById: string;
  propertyId: string;
  unitId?: string | null;
  tenantId?: string | null;
  title: string;
  description: string;
  category?: MaintenanceCategory;
  priority?: MaintenancePriority;
  correlationId?: string;
}) {
  // Verify property belongs to org
  const property = await prisma.property.findFirst({ where: { id: input.propertyId, organizationId: input.organizationId }, select: { id: true } });
  if (!property) throw new AppError('NOT_FOUND', 404, 'Property not found.');
  if (input.unitId) {
    const unit = await prisma.unit.findFirst({ where: { id: input.unitId, propertyId: input.propertyId, organizationId: input.organizationId } });
    if (!unit) throw new AppError('NOT_FOUND', 404, 'Unit not found for this property.');
  }
  if (input.tenantId) {
    const tenant = await prisma.person.findFirst({ where: { id: input.tenantId, organizationId: input.organizationId } });
    if (!tenant) throw new AppError('NOT_FOUND', 404, 'Tenant not found.');
  }

  const maintenance = await prisma.$transaction(async (tx) => {
    const m = await tx.maintenanceRequest.create({
      data: {
        organizationId: input.organizationId,
        propertyId: input.propertyId,
        unitId: input.unitId || null,
        tenantId: input.tenantId || null,
        reportedById: input.reportedById,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category ?? 'GENERAL',
        priority: input.priority ?? 'MEDIUM',
        status: 'REPORTED',
      },
      select,
    });
    await tx.maintenanceStatusHistory.create({
      data: { organizationId: input.organizationId, maintenanceId: m.id, fromStatus: null, toStatus: 'REPORTED', changedById: input.reportedById, notes: 'Reported' },
    });
    await tx.auditLog.create({
      data: { actorId: input.reportedById, organizationId: input.organizationId, action: 'MAINTENANCE_CREATED', resourceType: 'maintenance', resourceId: m.id, correlationId: input.correlationId },
    });
    await tx.notification.create({
      data: { organizationId: input.organizationId, title: 'New maintenance reported', body: `${input.title} at ${input.propertyId}`, type: 'maintenance', maintenanceId: m.id },
    });
    return m;
  });
  return maintenance;
}

export async function listMaintenance(organizationId: string, filters?: { status?: MaintenanceStatus; propertyId?: string; assignedToId?: string; tenantId?: string; limit?: number; offset?: number }) {
  const where: Prisma.MaintenanceRequestWhereInput = { organizationId };
  if (filters?.status) where.status = filters.status;
  if (filters?.propertyId) where.propertyId = filters.propertyId;
  if (filters?.assignedToId) where.assignedToId = filters.assignedToId;
  if (filters?.tenantId) where.tenantId = filters.tenantId;
  return prisma.maintenanceRequest.findMany({
    where,
    select: { ...select, property: { select: { id: true, name: true } }, unit: { select: { id: true, unitNumber: true } }, assignedTo: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' },
    take: Math.min(filters?.limit ?? 50, 100),
    skip: filters?.offset ?? 0,
  });
}

export async function getMaintenance(organizationId: string, id: string) {
  const m = await prisma.maintenanceRequest.findFirst({
    where: { id, organizationId },
    select: { ...select, property: { select: { id: true, name: true } }, unit: { select: { id: true, unitNumber: true } }, evidences: true, history: { orderBy: { createdAt: 'asc' } }, assignedTo: { select: { id: true, firstName: true, lastName: true } } },
  });
  if (!m) throw new AppError('NOT_FOUND', 404, 'Maintenance request not found.');
  return m;
}

export async function updateMaintenanceStatus(organizationId: string, id: string, actorId: string, toStatus: MaintenanceStatus, notes?: string, correlationId?: string) {
  const current = await getMaintenance(organizationId, id);
  if (!isValidTransition(current.status as MaintenanceStatus, toStatus)) throw new AppError('VALIDATION_ERROR', 400, `Transition ${current.status} → ${toStatus} not allowed. Allowed: ${(TRANSITIONS[current.status as MaintenanceStatus] || []).join(', ') || 'none'}.`);
  // Permission guard: only privileged roles should move beyond REPORTED? Enforced at API layer via requiredPermission; here just enforce lifecycle.
  const updated = await prisma.$transaction(async (tx) => {
    const m = await tx.maintenanceRequest.update({ where: { id }, data: { status: toStatus }, select });
    await tx.maintenanceStatusHistory.create({ data: { organizationId, maintenanceId: id, fromStatus: current.status as any, toStatus, changedById: actorId, notes: notes || null } });
    await tx.auditLog.create({ data: { actorId, organizationId, action: 'MAINTENANCE_STATUS_CHANGED', resourceType: 'maintenance', resourceId: id, correlationId, metadata: { from: current.status, to: toStatus } as any } });
    await tx.notification.create({ data: { organizationId, title: `Maintenance ${toStatus}`, body: `${current.title} moved to ${toStatus}`, type: 'maintenance', maintenanceId: id } });
    return m;
  });
  return updated;
}

export async function assignMaintenance(organizationId: string, id: string, actorId: string, assignedToId: string, correlationId?: string) {
  const current = await getMaintenance(organizationId, id);
  if (current.status !== 'TRIAGED' && current.status !== 'REPORTED') throw new AppError('VALIDATION_ERROR', 400, 'Can only assign from TRIAGED/REPORTED.');
  const assignee = await prisma.person.findFirst({ where: { id: assignedToId, organizationId, type: 'SERVICE_PROVIDER' } });
  if (!assignee) throw new AppError('NOT_FOUND', 404, 'Service provider not found.');
  const updated = await prisma.maintenanceRequest.update({ where: { id }, data: { assignedToId, status: 'ASSIGNED' }, select });
  await prisma.maintenanceStatusHistory.create({ data: { organizationId, maintenanceId: id, fromStatus: current.status as any, toStatus: 'ASSIGNED', changedById: actorId } });
  await prisma.auditLog.create({ data: { actorId, organizationId, action: 'MAINTENANCE_ASSIGNED', resourceType: 'maintenance', resourceId: id, correlationId, metadata: { assignedToId } as any } });
  await prisma.notification.create({ data: { organizationId, title: 'Maintenance assigned', body: `${current.title} assigned`, type: 'maintenance', maintenanceId: id } });
  return updated;
}

export async function addEvidence(organizationId: string, maintenanceId: string, actorId: string, input: { type: EvidenceType; fileName: string; mimeType: string; sizeBytes: number; storageKey: string }, correlationId?: string) {
  await getMaintenance(organizationId, maintenanceId);
  validateEvidence(input.type, input.mimeType, input.sizeBytes);
  const evidence = await prisma.maintenanceEvidence.create({
    data: {
      organizationId,
      maintenanceId,
      type: input.type,
      fileName: input.fileName,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      storageKey: input.storageKey,
      uploadedById: actorId,
    },
  });
  await prisma.auditLog.create({ data: { actorId, organizationId, action: 'MAINTENANCE_EVIDENCE_ADDED', resourceType: 'maintenance_evidence', resourceId: evidence.id, correlationId } });
  return evidence;
}

export async function getMaintenanceStats(organizationId: string) {
  const [total, byStatus, overdue] = await Promise.all([
    prisma.maintenanceRequest.count({ where: { organizationId } }),
    prisma.maintenanceRequest.groupBy({ by: ['status'], where: { organizationId }, _count: { status: true } }),
    prisma.maintenanceRequest.count({ where: { organizationId, status: { in: ['REPORTED', 'TRIAGED', 'ASSIGNED'] }, createdAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
  ]);
  const map: Record<string, number> = {};
  for (const g of byStatus) map[g.status] = g._count.status;
  return {
    total,
    reported: map['REPORTED'] ?? 0,
    triaged: map['TRIAGED'] ?? 0,
    assigned: map['ASSIGNED'] ?? 0,
    inProgress: map['IN_PROGRESS'] ?? 0,
    completed: map['COMPLETED'] ?? 0,
    closed: map['CLOSED'] ?? 0,
    overdue,
  };
}
