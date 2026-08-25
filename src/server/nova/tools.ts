import 'server-only';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';

/**
 * Nova Tool Registry — Phase 7
 * Every tool enforces tenant isolation + authorization independently.
 * No tool fabricates; returns empty/zero when insufficient data (data reality rule).
 */

export type ToolContext = { organizationId: string; userId: string; role: string };

export interface NovaTool {
  name: string;
  description: string;
  requiredPermission?: string;
  execute: (ctx: ToolContext, input: any) => Promise<any>;
}

async function ensureMember(ctx: ToolContext) {
  const member = await prisma.organizationMember.findFirst({ where: { userId: ctx.userId, organizationId: ctx.organizationId } });
  if (!member) throw new AppError('AUTHORIZATION_DENIED', 403, 'Not a member.');
  return member;
}

export const novaTools: Record<string, NovaTool> = {
  getPropertySummary: {
    name: 'getPropertySummary',
    description: 'Count and list properties for org',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const [count, properties] = await Promise.all([
        prisma.property.count({ where: { organizationId: ctx.organizationId } }),
        prisma.property.findMany({ where: { organizationId: ctx.organizationId }, select: { id: true, name: true, status: true }, take: 10 }),
      ]);
      return { count, properties, insufficientData: count === 0 };
    },
  },
  getTenantSummary: {
    name: 'getTenantSummary',
    description: 'Tenant count',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const count = await prisma.person.count({ where: { organizationId: ctx.organizationId, type: 'TENANT' } });
      return { tenantCount: count, insufficientData: count === 0 };
    },
  },
  getOutstandingRent: {
    name: 'getOutstandingRent',
    description: 'Arrears total',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const now = new Date();
      const invoices = await prisma.invoice.findMany({ where: { organizationId: ctx.organizationId, status: { in: ['SENT', 'OVERDUE'] }, dueDate: { lt: now }, balance: { gt: 0 } }, select: { balance: true } });
      const total = invoices.reduce((s, i) => s + i.balance, 0);
      return { totalArrears: total, count: invoices.length, insufficientData: invoices.length === 0 };
    },
  },
  getLeaseExpirations: {
    name: 'getLeaseExpirations',
    description: 'Leases expiring in next 60 days',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const now = new Date();
      const in60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
      const leases = await prisma.lease.findMany({ where: { organizationId: ctx.organizationId, endDate: { gte: now, lte: in60 } }, select: { id: true, endDate: true, tenant: { select: { firstName: true, lastName: true } } }, take: 20 });
      return { count: leases.length, leases };
    },
  },
  getMaintenanceSummary: {
    name: 'getMaintenanceSummary',
    description: 'Maintenance counts by status',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const grouped = await prisma.maintenanceRequest.groupBy({ by: ['status'], where: { organizationId: ctx.organizationId }, _count: { status: true } });
      const map: Record<string, number> = {};
      for (const g of grouped) map[g.status] = g._count.status;
      return { total: grouped.reduce((s, g) => s + g._count.status, 0), byStatus: map };
    },
  },
  getMaintenanceDetails: {
    name: 'getMaintenanceDetails',
    description: 'Recent maintenance requests',
    execute: async (ctx, input: { maintenanceId?: string }) => {
      await ensureMember(ctx);
      if (input?.maintenanceId) {
        const m = await prisma.maintenanceRequest.findFirst({ where: { id: input.maintenanceId, organizationId: ctx.organizationId }, include: { property: { select: { name: true } } } });
        if (!m) throw new AppError('NOT_FOUND', 404, 'Maintenance not found.');
        return m;
      }
      const list = await prisma.maintenanceRequest.findMany({ where: { organizationId: ctx.organizationId }, orderBy: { createdAt: 'desc' }, take: 5 });
      return { recent: list };
    },
  },
  getPortfolioSummary: {
    name: 'getPortfolioSummary',
    description: 'Portfolio metrics',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const [properties, units, leases] = await Promise.all([
        prisma.property.count({ where: { organizationId: ctx.organizationId } }),
        prisma.unit.count({ where: { organizationId: ctx.organizationId } }),
        prisma.lease.count({ where: { organizationId: ctx.organizationId, status: 'ACTIVE' } }),
      ]);
      return { properties, units, activeLeases: leases };
    },
  },
  getDocumentMetadata: {
    name: 'getDocumentMetadata',
    description: 'Evidence metadata count',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const count = await prisma.maintenanceEvidence.count({ where: { organizationId: ctx.organizationId } });
      return { evidenceCount: count };
    },
  },
};

export function getTool(name: string): NovaTool | undefined {
  return novaTools[name];
}
