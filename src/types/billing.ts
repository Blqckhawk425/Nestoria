/**
 * Codenza Core - Billing & Subscriptions Types
 * STRICT SEPARATION:
 * 1. Platform Billing (Subscription to Codenza platform tiers)
 * 2. Business Invoices (Monies received from client/customer invoices)
 */

// ==========================================
// 1. PLATFORM BILLING (Organization to Codenza)
// ==========================================
export type SubscriptionTier = 'starter' | 'growth' | 'enterprise';
export type BillingCycle = 'monthly' | 'yearly';
export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled' | 'unpaid';

export interface PlanFeature {
  name: string;
  included: boolean;
  limit?: string | number;
}

export interface PlatformPlan {
  id: SubscriptionTier;
  name: string;
  description: string;
  priceMonthly: {
    NGN: number;
    USD: number;
    EUR: number;
    GBP: number;
  };
  priceYearly: {
    NGN: number;
    USD: number;
    EUR: number;
    GBP: number;
  };
  features: string[];
  limits: {
    members: number;
    storageGb: number;
    aiRequestsPerMonth: number;
    productsEnabled: number | 'unlimited';
  };
  isPopular?: boolean;
}

export interface PlatformSubscription {
  id: string;
  organizationId: string;
  plan: SubscriptionTier;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  amount: number;
  paymentMethod?: {
    type: 'card' | 'bank_transfer' | 'paystack';
    last4?: string;
    brand?: string;
    expMonth?: number;
    expYear?: number;
  };
  usage: {
    membersUsed: number;
    storageUsedGb: number;
    aiRequestsUsed: number;
  };
}

export interface PlatformBillingInvoice {
  id: string;
  invoiceNumber: string;
  organizationId: string;
  amount: number;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  status: 'paid' | 'pending' | 'failed';
  billingDate: string;
  paidAt?: string;
  downloadUrl?: string;
  description: string;
}

// ==========================================
// 2. BUSINESS BILLING (Customer Invoices in Products)
// ==========================================
export type BusinessInvoiceStatus = 'draft' | 'pending' | 'paid' | 'overdue' | 'canceled';

export interface BusinessInvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface BusinessInvoice {
  id: string;
  invoiceNumber: string;
  organizationId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  productOrigin: 'clienthub' | 'real-estate' | 'school' | 'greenhub';
  status: BusinessInvoiceStatus;
  issueDate: string;
  dueDate: string;
  currency: 'NGN' | 'USD' | 'EUR' | 'GBP';
  items: BusinessInvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount?: number;
  totalAmount: number;
  amountPaid: number;
  notes?: string;
  paymentLink?: string;
  paidAt?: string;
}
