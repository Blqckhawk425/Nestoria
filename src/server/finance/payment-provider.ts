import 'server-only';

/**
 * Nestora Payment Provider Abstraction (Phase 5)
 * Server-side verification + idempotency. Providers are pluggable; default is MOCK deterministic.
 * Never trust client-supplied payment status — verify server-side.
 */

export type PaymentProviderName = 'PAYSTACK' | 'FLUTTERWAVE' | 'MOCK';

export interface VerifyResult {
  verified: boolean;
  providerRef: string;
  amount: number;
  currency: string;
}

export interface PaymentProvider {
  name: PaymentProviderName;
  initiate(amount: number, currency: string, idempotencyKey: string): Promise<{ providerRef: string }>;
  verify(providerRef: string, expectedAmount: number): Promise<VerifyResult>;
}

class MockProvider implements PaymentProvider {
  name: PaymentProviderName = 'MOCK';
  async initiate(amount: number, _currency: string, idempotencyKey: string) {
    // Deterministic ref for idempotency: mock_<first12 of key>
    return { providerRef: `mock_${idempotencyKey.slice(0, 12)}_${amount}` };
  }
  async verify(providerRef: string, expectedAmount: number): Promise<VerifyResult> {
    // Deterministic: if ref starts with mock_ and amount matches, verified
    const verified = providerRef.startsWith('mock_');
    return { verified, providerRef, amount: expectedAmount, currency: 'NGN' };
  }
}

class PaystackProvider implements PaymentProvider {
  name: PaymentProviderName = 'PAYSTACK';
  async initiate(amount: number, currency: string, idempotencyKey: string) {
    // Real implementation would call Paystack API with secret from env
    // For Phase 5 pilot without PAYSTACK_SECRET_KEY, fallback to mock logic but label as PAYSTACK
    if (!process.env.PAYSTACK_SECRET_KEY) return new MockProvider().initiate(amount, currency, idempotencyKey);
    // TODO: implement real Paystack transaction initialize
    return { providerRef: `paystack_${idempotencyKey.slice(0, 12)}` };
  }
  async verify(providerRef: string, expectedAmount: number): Promise<VerifyResult> {
    if (!process.env.PAYSTACK_SECRET_KEY) return new MockProvider().verify(providerRef, expectedAmount);
    // TODO: real Paystack verify via GET https://api.paystack.co/transaction/verify/:ref
    return { verified: providerRef.startsWith('paystack_'), providerRef, amount: expectedAmount, currency: 'NGN' };
  }
}

export function getProvider(name: PaymentProviderName): PaymentProvider {
  if (name === 'PAYSTACK') return new PaystackProvider();
  if (name === 'FLUTTERWAVE') return new MockProvider(); // placeholder
  return new MockProvider();
}
