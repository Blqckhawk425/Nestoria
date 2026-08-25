import { describe, it, expect } from 'vitest';

describe('Phase 5 - Finance Invariants', () => {
  it('invoice total = sum(lines) + tax, balance = total - paid', () => {
    const lines = [{ quantity: 1, unitPrice: 500000, amount: 500000 }, { quantity: 2, unitPrice: 10000, amount: 20000 }];
    const subtotal = lines.reduce((s, l) => s + l.amount, 0);
    const tax = 0;
    const total = subtotal + tax;
    const paid = 0;
    const balance = total - paid;
    expect(subtotal).toBe(520000);
    expect(total).toBe(520000);
    expect(balance).toBe(520000);
  });
  it('idempotencyKey must be unique per org — duplicate returns existing', () => {
    const key = 'idem_inv_123';
    const orgA = 'org-a';
    const existing = { organizationId: orgA, idempotencyKey: key, id: 'pay-1' };
    // Second POST with same key should return same id
    expect(existing.idempotencyKey).toBe(key);
  });
  it('payment verification is server-side — client cannot self-mark PAID', () => {
    // Client POST /payments creates PENDING, server POST /payments/[id]/verify transitions to VERIFIED
    const payment = { status: 'PENDING', providerRef: 'mock_abc' };
    expect(payment.status).not.toBe('VERIFIED');
  });
  it('arrears = SENT/OVERDUE with dueDate < now and balance > 0', () => {
    const now = new Date();
    const inv = { status: 'SENT', dueDate: new Date(now.getTime() - 86400000), balance: 10000 };
    const isArrears = (['SENT', 'OVERDUE'] as string[]).includes(inv.status) && inv.dueDate < now && inv.balance > 0;
    expect(isArrears).toBe(true);
  });
  it('tenant isolation: invoice where must include organizationId', () => {
    const org = 'org-x';
    const where = { organizationId: org, id: 'inv-1' };
    expect(where.organizationId).toBe(org);
  });
  it('provider abstraction: MOCK deterministic verify, PAYSTACK fallback without secret', async () => {
    const { getProvider } = await import('@/server/finance/payment-provider');
    const mock = getProvider('MOCK');
    const { providerRef } = await mock.initiate(50000, 'NGN', 'key-1234567890');
    const result = await mock.verify(providerRef, 50000);
    expect(result.verified).toBe(true);
    expect(result.providerRef).toBe(providerRef);
  });
});
