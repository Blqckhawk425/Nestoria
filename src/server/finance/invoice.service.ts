import 'server-only';
import { Prisma, InvoiceStatus } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';

const select = {
  id: true,
  organizationId: true,
  invoiceNumber: true,
  leaseId: true,
  propertyId: true,
  unitId: true,
  tenantId: true,
  landlordId: true,
  status: true,
  issueDate: true,
  dueDate: true,
  currency: true,
  subtotal: true,
  taxAmount: true,
  totalAmount: true,
  amountPaid: true,
  balance: true,
  notes: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.InvoiceSelect;

function generateInvoiceNumber() {
  return `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export async function createInvoice(input: {
  organizationId: string;
  actorId: string;
  leaseId?: string | null;
  propertyId?: string | null;
  unitId?: string | null;
  tenantId: string;
  landlordId?: string | null;
  issueDate?: string;
  dueDate: string;
  currency?: string;
  lines: Array<{ description: string; quantity: number; unitPrice: number }>;
  notes?: string | null;
  correlationId?: string;
}) {
  // Validate tenant belongs to org
  const tenant = await prisma.person.findFirst({ where: { id: input.tenantId, organizationId: input.organizationId } });
  if (!tenant) throw new AppError('NOT_FOUND', 404, 'Tenant not found.');
  if (input.leaseId) {
    const lease = await prisma.lease.findFirst({ where: { id: input.leaseId, organizationId: input.organizationId } });
    if (!lease) throw new AppError('NOT_FOUND', 404, 'Lease not found.');
  }
  if (input.propertyId) {
    const prop = await prisma.property.findFirst({ where: { id: input.propertyId, organizationId: input.organizationId } });
    if (!prop) throw new AppError('NOT_FOUND', 404, 'Property not found.');
  }

  const subtotal = input.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
  const taxAmount = 0;
  const totalAmount = subtotal + taxAmount;
  if (totalAmount <= 0) throw new AppError('VALIDATION_ERROR', 400, 'Invoice total must be > 0.');

  const due = new Date(input.dueDate);
  if (isNaN(due.getTime())) throw new AppError('VALIDATION_ERROR', 400, 'Invalid dueDate.');
  const issue = input.issueDate ? new Date(input.issueDate) : new Date();

  const invoice = await prisma.$transaction(async (tx) => {
    const inv = await tx.invoice.create({
      data: {
        organizationId: input.organizationId,
        invoiceNumber: generateInvoiceNumber(),
        leaseId: input.leaseId || null,
        propertyId: input.propertyId || null,
        unitId: input.unitId || null,
        tenantId: input.tenantId,
        landlordId: input.landlordId || null,
        status: 'SENT',
        issueDate: issue,
        dueDate: due,
        currency: input.currency || 'NGN',
        subtotal,
        taxAmount,
        totalAmount,
        amountPaid: 0,
        balance: totalAmount,
        notes: input.notes?.trim() || null,
        createdById: input.actorId,
        lines: { create: input.lines.map((l) => ({ description: l.description.trim(), quantity: l.quantity, unitPrice: l.unitPrice, amount: l.quantity * l.unitPrice })) },
      },
      select,
    });
    await tx.auditLog.create({ data: { actorId: input.actorId, organizationId: input.organizationId, action: 'INVOICE_CREATED', resourceType: 'invoice', resourceId: inv.id, correlationId: input.correlationId, metadata: { totalAmount } as any } });
    return inv;
  });
  return invoice;
}

export async function listInvoices(organizationId: string, opts?: { status?: InvoiceStatus; tenantId?: string; propertyId?: string; overdueOnly?: boolean; limit?: number; offset?: number }) {
  const where: Prisma.InvoiceWhereInput = { organizationId };
  if (opts?.status) where.status = opts.status;
  if (opts?.tenantId) where.tenantId = opts.tenantId;
  if (opts?.propertyId) where.propertyId = opts.propertyId;
  if (opts?.overdueOnly) where.AND = [{ status: { in: ['SENT', 'OVERDUE'] } }, { dueDate: { lt: new Date() } }, { balance: { gt: 0 } }];
  return prisma.invoice.findMany({
    where,
    select: { ...select, tenant: { select: { id: true, firstName: true, lastName: true } }, property: { select: { id: true, name: true } }, lines: true },
    orderBy: { dueDate: 'asc' },
    take: Math.min(opts?.limit ?? 50, 100),
    skip: opts?.offset ?? 0,
  });
}

export async function getInvoice(organizationId: string, invoiceId: string) {
  const inv = await prisma.invoice.findFirst({ where: { id: invoiceId, organizationId }, select: { ...select, lines: true, payments: true, tenant: { select: { id: true, firstName: true, lastName: true } } } });
  if (!inv) throw new AppError('NOT_FOUND', 404, 'Invoice not found.');
  return inv;
}

export async function getArrears(organizationId: string) {
  const now = new Date();
  const arrears = await prisma.invoice.findMany({
    where: { organizationId, status: { in: ['SENT', 'OVERDUE'] }, dueDate: { lt: now }, balance: { gt: 0 } },
    select,
    orderBy: { dueDate: 'asc' },
  });
  const totalArrears = arrears.reduce((s, i) => s + i.balance, 0);
  return { arrears, totalArrears, count: arrears.length };
}

export async function getLandlordStatement(organizationId: string, landlordId: string, opts?: { from?: string; to?: string }) {
  const landlord = await prisma.person.findFirst({ where: { id: landlordId, organizationId, type: 'LANDLORD' } });
  if (!landlord) throw new AppError('NOT_FOUND', 404, 'Landlord not found.');
  const where: Prisma.InvoiceWhereInput = { organizationId, landlordId };
  if (opts?.from || opts?.to) {
    where.issueDate = {};
    if (opts.from) (where.issueDate as any).gte = new Date(opts.from);
    if (opts.to) (where.issueDate as any).lte = new Date(opts.to);
  }
  const invoices = await prisma.invoice.findMany({ where, select, orderBy: { issueDate: 'desc' } });
  const totalInvoiced = invoices.reduce((s, i) => s + i.totalAmount, 0);
  const totalPaid = invoices.reduce((s, i) => s + i.amountPaid, 0);
  const totalOutstanding = invoices.reduce((s, i) => s + i.balance, 0);
  return { landlord, invoices, totalInvoiced, totalPaid, totalOutstanding };
}
