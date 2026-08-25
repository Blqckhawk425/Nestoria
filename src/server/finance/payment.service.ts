import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/server/db/prisma';
import { AppError } from '@/server/errors/app-error';
import { getProvider, type PaymentProviderName } from '@/server/finance/payment-provider';

export async function initiatePayment(input: {
  organizationId: string;
  actorId: string;
  invoiceId: string;
  amount: number;
  currency?: string;
  provider?: PaymentProviderName;
  idempotencyKey: string;
  correlationId?: string;
}) {
  if (input.amount <= 0) throw new AppError('VALIDATION_ERROR', 400, 'Payment amount must be > 0.');
  const invoice = await prisma.invoice.findFirst({ where: { id: input.invoiceId, organizationId: input.organizationId } });
  if (!invoice) throw new AppError('NOT_FOUND', 404, 'Invoice not found.');
  if (invoice.status === 'PAID') throw new AppError('CONFLICT', 409, 'Invoice already paid.');
  if (input.amount > invoice.balance) throw new AppError('VALIDATION_ERROR', 400, `Payment exceeds balance ${invoice.balance}.`);

  // Idempotency: return existing payment if same key
  const existing = await prisma.payment.findFirst({ where: { organizationId: input.organizationId, idempotencyKey: input.idempotencyKey } });
  if (existing) return existing;

  const providerName = input.provider ?? 'MOCK';
  const provider = getProvider(providerName);
  const { providerRef } = await provider.initiate(input.amount, input.currency || invoice.currency, input.idempotencyKey);

  try {
    const payment = await prisma.payment.create({
      data: {
        organizationId: input.organizationId,
        invoiceId: input.invoiceId,
        tenantId: invoice.tenantId,
        amount: input.amount,
        currency: input.currency || invoice.currency,
        provider: providerName as any,
        providerRef,
        idempotencyKey: input.idempotencyKey,
        status: 'PENDING',
        createdById: input.actorId,
      },
    });
    await prisma.auditLog.create({ data: { actorId: input.actorId, organizationId: input.organizationId, action: 'PAYMENT_INITIATED', resourceType: 'payment', resourceId: payment.id, correlationId: input.correlationId, metadata: { amount: input.amount, provider: providerName } as any } });
    return payment;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      // Race: return existing
      const race = await prisma.payment.findFirst({ where: { organizationId: input.organizationId, idempotencyKey: input.idempotencyKey } });
      if (race) return race;
    }
    throw e;
  }
}

export async function verifyPayment(organizationId: string, paymentId: string, actorId: string, correlationId?: string) {
  const payment = await prisma.payment.findFirst({ where: { id: paymentId, organizationId } });
  if (!payment) throw new AppError('NOT_FOUND', 404, 'Payment not found.');
  if (payment.status === 'VERIFIED') return payment; // idempotent verify

  const invoice = await prisma.invoice.findFirst({ where: { id: payment.invoiceId, organizationId } });
  if (!invoice) throw new AppError('NOT_FOUND', 404, 'Invoice not found.');

  const provider = getProvider(payment.provider as PaymentProviderName);
  const result = await provider.verify(payment.providerRef || '', payment.amount);
  if (!result.verified) {
    await prisma.payment.update({ where: { id: paymentId }, data: { status: 'FAILED' } });
    await prisma.auditLog.create({ data: { actorId, organizationId, action: 'PAYMENT_FAILED', resourceType: 'payment', resourceId: paymentId, correlationId } });
    throw new AppError('VALIDATION_ERROR', 400, 'Payment verification failed with provider.');
  }

  // Verified — apply to invoice atomically, create receipt idempotently
  const updated = await prisma.$transaction(async (tx) => {
    const newPaid = invoice.amountPaid + payment.amount;
    const newBalance = invoice.totalAmount - newPaid;
    const newStatus = newBalance <= 0 ? 'PAID' : invoice.status;
    await tx.invoice.update({ where: { id: invoice.id }, data: { amountPaid: newPaid, balance: Math.max(0, newBalance), status: newStatus as any } });
    const verifiedPayment = await tx.payment.update({ where: { id: paymentId }, data: { status: 'VERIFIED', verifiedAt: new Date() } });
    // Receipt — create if not exists
    const existingReceipt = await tx.receipt.findFirst({ where: { paymentId } });
    if (!existingReceipt) {
      const receiptNumber = `RCP-${Date.now().toString(36).toUpperCase()}`;
      await tx.receipt.create({
        data: { organizationId, invoiceId: invoice.id, paymentId, receiptNumber, amount: payment.amount, currency: payment.currency },
      });
    }
    await tx.auditLog.create({ data: { actorId, organizationId, action: 'PAYMENT_VERIFIED', resourceType: 'payment', resourceId: paymentId, correlationId, metadata: { invoiceId: invoice.id } as any } });
    if (newStatus === 'PAID') {
      await tx.auditLog.create({ data: { actorId, organizationId, action: 'INVOICE_PAID', resourceType: 'invoice', resourceId: invoice.id, correlationId } });
    }
    return verifiedPayment;
  });
  return updated;
}

export async function listPayments(organizationId: string, opts?: { invoiceId?: string; status?: string }) {
  const where: Prisma.PaymentWhereInput = { organizationId };
  if (opts?.invoiceId) where.invoiceId = opts.invoiceId;
  if (opts?.status) where.status = opts.status as any;
  return prisma.payment.findMany({ where, orderBy: { createdAt: 'desc' }, take: 100 });
}
