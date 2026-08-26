import 'server-only';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';
import type { NovaTool, ToolContext } from '@/types/nova';

/**
 * NOVA Tool Registry -- Expanded
 * Every tool enforces tenant isolation + authorization independently.
 * No tool fabricates; returns empty/zero when insufficient data.
 */

async function ensureMember(ctx: ToolContext) {
  const member = await prisma.organizationMember.findFirst({
    where: { userId: ctx.userId, organizationId: ctx.organizationId },
  });
  if (!member) throw new AppError('AUTHORIZATION_DENIED', 403, 'Not a member.');
  return member;
}

export const novaTools: Record<string, NovaTool> = {
  // === PROPERTY TOOLS ===
  getPropertySummary: {
    name: 'getPropertySummary',
    description: 'Count and list properties for the organization',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const [count, properties] = await Promise.all([
        prisma.property.count({ where: { organizationId: ctx.organizationId } }),
        prisma.property.findMany({
          where: { organizationId: ctx.organizationId },
          select: { id: true, name: true, type: true, status: true, city: true },
          take: 20,
        }),
      ]);
      return { count, properties, insufficientData: count === 0 };
    },
  },

  getPropertyDetails: {
    name: 'getPropertyDetails',
    description: 'Get detailed information about a specific property',
    execute: async (ctx, input: { propertyId?: string }) => {
      await ensureMember(ctx);
      if (!input?.propertyId) return { error: 'propertyId required' };
      const property = await prisma.property.findFirst({
        where: { id: input.propertyId, organizationId: ctx.organizationId },
        include: {
          buildings: { select: { id: true, name: true, floors: true } },
          units: { select: { id: true, unitNumber: true, status: true, rentAmount: true, bedrooms: true } },
          _count: { select: { maintenanceRequests: true, invoices: true, leases: true } },
        },
      });
      if (!property) throw new AppError('NOT_FOUND', 404, 'Property not found.');
      return property;
    },
  },

  // === TENANT TOOLS ===
  getTenantSummary: {
    name: 'getTenantSummary',
    description: 'Tenant count and basic info',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const [count, tenants] = await Promise.all([
        prisma.person.count({ where: { organizationId: ctx.organizationId, type: 'TENANT' } }),
        prisma.person.findMany({
          where: { organizationId: ctx.organizationId, type: 'TENANT' },
          select: { id: true, firstName: true, lastName: true, email: true, phone: true },
          take: 20,
        }),
      ]);
      return { tenantCount: count, tenants, insufficientData: count === 0 };
    },
  },

  // === MAINTENANCE TOOLS ===
  getMaintenanceRequests: {
    name: 'getMaintenanceRequests',
    description: 'List all maintenance requests',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const requests = await prisma.maintenanceRequest.findMany({
        where: { organizationId: ctx.organizationId },
        select: {
          id: true, title: true, status: true, priority: true, category: true,
          createdAt: true,
          property: { select: { name: true } },
          tenant: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      return { count: requests.length, requests, insufficientData: requests.length === 0 };
    },
  },

  getUrgentMaintenance: {
    name: 'getUrgentMaintenance',
    description: 'Get high/urgent priority open maintenance requests',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const requests = await prisma.maintenanceRequest.findMany({
        where: {
          organizationId: ctx.organizationId,
          priority: { in: ['HIGH', 'URGENT'] },
          status: { in: ['REPORTED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS'] },
        },
        select: {
          id: true, title: true, status: true, priority: true, category: true,
          createdAt: true,
          property: { select: { name: true } },
          tenant: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
      return { count: requests.length, requests, insufficientData: requests.length === 0 };
    },
  },

  getMaintenanceSummary: {
    name: 'getMaintenanceSummary',
    description: 'Maintenance counts grouped by status',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const grouped = await prisma.maintenanceRequest.groupBy({
        by: ['status'],
        where: { organizationId: ctx.organizationId },
        _count: { status: true },
      });
      const byStatus: Record<string, number> = {};
      for (const g of grouped) byStatus[g.status] = g._count.status;
      return { total: grouped.reduce((s, g) => s + g._count.status, 0), byStatus };
    },
  },

  getMaintenanceDetails: {
    name: 'getMaintenanceDetails',
    description: 'Get details of a specific maintenance request or recent 5',
    execute: async (ctx, input: { maintenanceId?: string }) => {
      await ensureMember(ctx);
      if (input?.maintenanceId) {
        const m = await prisma.maintenanceRequest.findFirst({
          where: { id: input.maintenanceId, organizationId: ctx.organizationId },
          include: {
            property: { select: { name: true } },
            unit: { select: { unitNumber: true } },
            tenant: { select: { firstName: true, lastName: true } },
            assignedTo: { select: { firstName: true, lastName: true } },
            history: { orderBy: { createdAt: 'asc' } },
          },
        });
        if (!m) throw new AppError('NOT_FOUND', 404, 'Maintenance not found.');
        return m;
      }
      const list = await prisma.maintenanceRequest.findMany({
        where: { organizationId: ctx.organizationId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { property: { select: { name: true } } },
      });
      return { recent: list };
    },
  },

  // === FINANCE TOOLS ===
  getRentStatus: {
    name: 'getRentStatus',
    description: 'Overview of rent collection status',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const now = new Date();
      const [activeLeases, overdueInvoices, totalRevenue] = await Promise.all([
        prisma.lease.count({ where: { organizationId: ctx.organizationId, status: 'ACTIVE' } }),
        prisma.invoice.findMany({
          where: {
            organizationId: ctx.organizationId,
            status: { in: ['SENT', 'OVERDUE'] },
            dueDate: { lt: now },
            balance: { gt: 0 },
          },
          select: { id: true, invoiceNumber: true, totalAmount: true, balance: true, dueDate: true },
        }),
        prisma.payment.aggregate({
          where: { organizationId: ctx.organizationId, status: 'VERIFIED' },
          _sum: { amount: true },
        }),
      ]);
      const totalArrears = overdueInvoices.reduce((s, i) => s + i.balance, 0);
      return {
        activeLeases,
        overdueCount: overdueInvoices.length,
        overdueInvoices,
        totalArrears,
        totalCollected: totalRevenue._sum.amount ?? 0,
        insufficientData: activeLeases === 0,
      };
    },
  },

  getOutstandingPayments: {
    name: 'getOutstandingPayments',
    description: 'Get all outstanding/unpaid invoice balances',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const invoices = await prisma.invoice.findMany({
        where: {
          organizationId: ctx.organizationId,
          status: { in: ['SENT', 'OVERDUE'] },
          balance: { gt: 0 },
        },
        select: {
          id: true, invoiceNumber: true, totalAmount: true, amountPaid: true, balance: true,
          dueDate: true, status: true,
          tenant: { select: { firstName: true, lastName: true } },
          property: { select: { name: true } },
        },
        orderBy: { dueDate: 'asc' },
      });
      const totalOutstanding = invoices.reduce((s, i) => s + i.balance, 0);
      return { count: invoices.length, totalOutstanding, invoices, insufficientData: invoices.length === 0 };
    },
  },

  getOutstandingRent: {
    name: 'getOutstandingRent',
    description: 'Total arrears from overdue invoices',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const now = new Date();
      const invoices = await prisma.invoice.findMany({
        where: {
          organizationId: ctx.organizationId,
          status: { in: ['SENT', 'OVERDUE'] },
          dueDate: { lt: now },
          balance: { gt: 0 },
        },
        select: { balance: true },
      });
      const total = invoices.reduce((s, i) => s + i.balance, 0);
      return { totalArrears: total, count: invoices.length, insufficientData: invoices.length === 0 };
    },
  },

  getInvoice: {
    name: 'getInvoice',
    description: 'Get details of a specific invoice or recent invoices',
    execute: async (ctx, input: { invoiceId?: string }) => {
      await ensureMember(ctx);
      if (input?.invoiceId) {
        const inv = await prisma.invoice.findFirst({
          where: { id: input.invoiceId, organizationId: ctx.organizationId },
          include: {
            lines: true,
            payments: { select: { id: true, amount: true, status: true, createdAt: true } },
            tenant: { select: { firstName: true, lastName: true } },
            property: { select: { name: true } },
          },
        });
        if (!inv) throw new AppError('NOT_FOUND', 404, 'Invoice not found.');
        return inv;
      }
      const list = await prisma.invoice.findMany({
        where: { organizationId: ctx.organizationId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { tenant: { select: { firstName: true, lastName: true } } },
      });
      return { recent: list };
    },
  },

  getPaymentHistory: {
    name: 'getPaymentHistory',
    description: 'List recent payments',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const payments = await prisma.payment.findMany({
        where: { organizationId: ctx.organizationId },
        select: {
          id: true, amount: true, currency: true, status: true, provider: true, createdAt: true,
          invoice: { select: { invoiceNumber: true } },
          tenant: { select: { firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      return { count: payments.length, payments, insufficientData: payments.length === 0 };
    },
  },

  getLeaseExpirations: {
    name: 'getLeaseExpirations',
    description: 'Leases expiring in the next 60 days',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const now = new Date();
      const in60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
      const leases = await prisma.lease.findMany({
        where: { organizationId: ctx.organizationId, endDate: { gte: now, lte: in60 } },
        select: {
          id: true, endDate: true, rentAmount: true, status: true,
          tenant: { select: { firstName: true, lastName: true } },
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
        take: 20,
      });
      return { count: leases.length, leases, insufficientData: leases.length === 0 };
    },
  },

  // === PORTFOLIO TOOLS ===
  getPortfolioSummary: {
    name: 'getPortfolioSummary',
    description: 'High-level portfolio metrics',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const [properties, units, activeLeases, tenants, openMaintenance] = await Promise.all([
        prisma.property.count({ where: { organizationId: ctx.organizationId } }),
        prisma.unit.count({ where: { organizationId: ctx.organizationId } }),
        prisma.lease.count({ where: { organizationId: ctx.organizationId, status: 'ACTIVE' } }),
        prisma.person.count({ where: { organizationId: ctx.organizationId, type: 'TENANT' } }),
        prisma.maintenanceRequest.count({
          where: { organizationId: ctx.organizationId, status: { in: ['REPORTED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS'] } },
        }),
      ]);
      return { properties, units, activeLeases, tenants, openMaintenance };
    },
  },

  getDashboardSummary: {
    name: 'getDashboardSummary',
    description: 'Comprehensive dashboard data summary',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const now = new Date();
      const [properties, units, activeLeases, tenants, totalMaintenance, openMaintenance, totalInvoices, overdueInvoices, totalPayments, totalRevenue] = await Promise.all([
        prisma.property.count({ where: { organizationId: ctx.organizationId } }),
        prisma.unit.count({ where: { organizationId: ctx.organizationId } }),
        prisma.lease.count({ where: { organizationId: ctx.organizationId, status: 'ACTIVE' } }),
        prisma.person.count({ where: { organizationId: ctx.organizationId, type: 'TENANT' } }),
        prisma.maintenanceRequest.count({ where: { organizationId: ctx.organizationId } }),
        prisma.maintenanceRequest.count({
          where: { organizationId: ctx.organizationId, status: { in: ['REPORTED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS'] } },
        }),
        prisma.invoice.count({ where: { organizationId: ctx.organizationId } }),
        prisma.invoice.count({
          where: { organizationId: ctx.organizationId, status: { in: ['SENT', 'OVERDUE'] }, dueDate: { lt: now }, balance: { gt: 0 } },
        }),
        prisma.payment.count({ where: { organizationId: ctx.organizationId, status: 'VERIFIED' } }),
        prisma.payment.aggregate({ where: { organizationId: ctx.organizationId, status: 'VERIFIED' }, _sum: { amount: true } }),
      ]);
      return {
        properties, units, activeLeases, tenants,
        totalMaintenance, openMaintenance,
        totalInvoices, overdueInvoices,
        totalPayments, totalRevenue: totalRevenue._sum.amount ?? 0,
      };
    },
  },

  // === NOTIFICATION TOOLS ===
  getNotifications: {
    name: 'getNotifications',
    description: 'Recent notifications for the user',
    execute: async (ctx) => {
      await ensureMember(ctx);
      const notifications = await prisma.notification.findMany({
        where: { organizationId: ctx.organizationId, userId: ctx.userId },
        select: { id: true, title: true, body: true, type: true, isRead: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      const unread = notifications.filter((n) => !n.isRead).length;
      return { count: notifications.length, unread, notifications, insufficientData: notifications.length === 0 };
    },
  },

  // === DOCUMENT TOOLS ===
  getDocumentMetadata: {
    name: 'getDocumentMetadata',
    description: 'Evidence/document metadata count',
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

export function listTools(): Array<{ name: string; description: string; requiredPermission?: string }> {
  return Object.values(novaTools).map((t) => ({
    name: t.name,
    description: t.description,
    requiredPermission: t.requiredPermission,
  }));
}
