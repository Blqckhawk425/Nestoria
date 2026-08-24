'use client';

/**
 * Codenza Core - Platform Billing & Subscriptions
 * Section 9: Strict architectural separation of Platform Subscription from Business Invoices.
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Shield,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Zap,
  ArrowRight,
  Receipt,
  FileText,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { PlatformSubscription, PlatformBillingInvoice, SubscriptionTier, BillingCycle } from '@/types/billing';
import { PLATFORM_PLANS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';

export default function PlatformBillingPage() {
  const { activeOrganization } = useAuth();
  const [subscription, setSubscription] = useState<PlatformSubscription | null>(null);
  const [invoices, setInvoices] = useState<PlatformBillingInvoice[]>([]);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [selectedPlanForUpgrade, setSelectedPlanForUpgrade] = useState<SubscriptionTier>('growth');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'checkout' | 'verifying' | 'success'>('checkout');
  const toast = useToast();

  const fetchBillingData = async () => {
    try {
      const [sub, inv] = await Promise.all([
        api.get<PlatformSubscription>('/billing/subscription'),
        api.get<PlatformBillingInvoice[]>('/billing/invoices'),
      ]);
      setSubscription(sub);
      setInvoices(inv || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchBillingData();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings?.defaultCurrency || 'NGN';

  const handleSimulatePayment = async () => {
    setIsProcessingPayment(true);
    setPaymentStep('verifying');

    // Simulate Paystack webhook / verification delay
    setTimeout(async () => {
      try {
        const upgraded = await api.post<PlatformSubscription>('/billing/upgrade', {
          plan: selectedPlanForUpgrade,
          cycle: billingCycle,
        });
        setSubscription(upgraded);
        setPaymentStep('success');
        toast.success('Subscription Upgraded', `Your organization is now on the ${selectedPlanForUpgrade.toUpperCase()} tier.`);
        setTimeout(() => {
          setIsUpgradeModalOpen(false);
          setPaymentStep('checkout');
          setIsProcessingPayment(false);
          fetchBillingData();
        }, 1500);
      } catch (err: any) {
        toast.error('Upgrade Failed', err.message);
        setPaymentStep('checkout');
        setIsProcessingPayment(false);
      }
    }, 1800);
  };

  return (
    <div className="space-y-8">
      {/* Platform vs Business Billing Clarification Banner */}
      <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-blue-900 dark:text-blue-200">
              Platform Subscription Space
            </p>
            <p className="text-[11px] text-blue-700 dark:text-blue-300">
              This screen manages <b>{activeOrganization?.name}&apos;s</b> own platform plan subscription to Codenza.
            </p>
          </div>
        </div>
        <Link href="/clienthub/invoices">
          <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
            Switch to Client Invoices
          </Button>
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Platform Subscription & Tiers
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Manage your organization&apos;s active subscription tier, member quotas, and billing invoices.
          </p>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="inline-flex p-1 bg-brand-charcoal-100 dark:bg-brand-charcoal-800 rounded-xl">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
              billingCycle === 'monthly'
                ? 'bg-white dark:bg-brand-charcoal-900 text-brand-charcoal-900 dark:text-white shadow-sm'
                : 'text-brand-charcoal-600 dark:text-brand-charcoal-400'
            )}
          >
            Monthly Billing
          </button>
          <button
            onClick={() => setBillingCycle('yearly')}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1',
              billingCycle === 'yearly'
                ? 'bg-white dark:bg-brand-charcoal-900 text-brand-charcoal-900 dark:text-white shadow-sm'
                : 'text-brand-charcoal-600 dark:text-brand-charcoal-400'
            )}
          >
            <span>Annual (Save 20%)</span>
          </button>
        </div>
      </div>

      {/* Active Subscription Summary & Usage Quota */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-1 flex flex-col justify-between border-l-4 border-l-brand-blue-600">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-brand-charcoal-400 uppercase tracking-wider">
                Current Plan
              </span>
              <Badge variant="emerald" size="sm" dot>Active</Badge>
            </div>
            <h3 className="font-heading font-extrabold text-2xl text-brand-charcoal-900 dark:text-white mt-1 uppercase">
              {subscription?.plan || 'Growth'} Tier
            </h3>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
              Renews automatically on {formatDate(subscription?.currentPeriodEnd || new Date().toISOString())}
            </p>
          </div>

          <div className="pt-6 mt-6 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-brand-charcoal-400">Rate</span>
              <p className="text-sm font-bold text-brand-charcoal-900 dark:text-white">
                {formatCurrency(subscription?.amount || 125000, currency)} / {subscription?.billingCycle || 'month'}
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setSelectedPlanForUpgrade('enterprise');
                setIsUpgradeModalOpen(true);
              }}
            >
              Upgrade Plan
            </Button>
          </div>
        </Card>

        {/* Quota Meters */}
        <Card className="p-6 lg:col-span-2 space-y-4">
          <CardTitle>Enterprise Quota & Resource Usage</CardTitle>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60 space-y-2">
              <span className="text-xs font-semibold text-brand-charcoal-500">Seats Utilized</span>
              <div className="text-xl font-heading font-bold text-brand-charcoal-900 dark:text-white">
                {subscription?.usage.membersUsed || 14} / 25
              </div>
              <div className="w-full bg-brand-charcoal-200 dark:bg-brand-charcoal-700 h-2 rounded-full overflow-hidden">
                <div className="bg-brand-blue-600 h-full rounded-full" style={{ width: '56%' }} />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60 space-y-2">
              <span className="text-xs font-semibold text-brand-charcoal-500">Encrypted Storage</span>
              <div className="text-xl font-heading font-bold text-brand-charcoal-900 dark:text-white">
                {subscription?.usage.storageUsedGb || 42.8} / 100 GB
              </div>
              <div className="w-full bg-brand-charcoal-200 dark:bg-brand-charcoal-700 h-2 rounded-full overflow-hidden">
                <div className="bg-brand-emerald-500 h-full rounded-full" style={{ width: '43%' }} />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60 space-y-2">
              <span className="text-xs font-semibold text-brand-charcoal-500">AI Actions Used</span>
              <div className="text-xl font-heading font-bold text-brand-charcoal-900 dark:text-white">
                {subscription?.usage.aiRequestsUsed || 1840} / 5,000
              </div>
              <div className="w-full bg-brand-charcoal-200 dark:bg-brand-charcoal-700 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full rounded-full" style={{ width: '37%' }} />
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Available Platform Tiers Matrix */}
      <div className="space-y-4">
        <h2 className="font-heading font-bold text-lg text-brand-charcoal-900 dark:text-white">
          Available Subscription Tiers
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLATFORM_PLANS.map((plan) => {
            const isCurrent = subscription?.plan === plan.id;
            const price = billingCycle === 'monthly' ? plan.priceMonthly[currency] : plan.priceYearly[currency];

            return (
              <Card
                key={plan.id}
                className={cn(
                  'p-6 flex flex-col justify-between relative transition-all duration-200',
                  plan.isPopular && 'border-brand-blue-500 ring-2 ring-brand-blue-500/20 shadow-lg',
                  isCurrent && 'bg-brand-blue-50/20 dark:bg-brand-blue-950/20'
                )}
              >
                {plan.isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-brand-blue-600 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                    Most Popular
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <h3 className="font-heading font-bold text-xl text-brand-charcoal-900 dark:text-white">
                      {plan.name}
                    </h3>
                    <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
                      {plan.description}
                    </p>
                  </div>

                  <div>
                    <span className="font-heading font-extrabold text-3xl text-brand-charcoal-900 dark:text-white">
                      {formatCurrency(price, currency)}
                    </span>
                    <span className="text-xs text-brand-charcoal-500 ml-1">
                      /{billingCycle === 'monthly' ? 'mo' : 'yr'}
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 text-xs">
                    {plan.features.map((f, i) => (
                      <div key={i} className="flex items-center gap-2 text-brand-charcoal-700 dark:text-brand-charcoal-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
                  {isCurrent ? (
                    <Button variant="outline" size="md" className="w-full" disabled>
                      Active Current Plan
                    </Button>
                  ) : (
                    <Button
                      variant={plan.isPopular ? 'primary' : 'outline'}
                      size="md"
                      className="w-full"
                      onClick={() => {
                        setSelectedPlanForUpgrade(plan.id);
                        setIsUpgradeModalOpen(true);
                      }}
                    >
                      Select {plan.name}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Platform Subscription Billing History */}
      <Card>
        <CardHeader>
          <CardTitle>Platform Invoices & Payment History</CardTitle>
          <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
            Confirmed subscription receipts paid by this organization to Codenza.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice ID</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Billing Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-mono text-xs font-semibold text-brand-charcoal-900 dark:text-white">
                    {inv.invoiceNumber}
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-700 dark:text-brand-charcoal-300">
                    {inv.description}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-brand-charcoal-900 dark:text-white">
                    {formatCurrency(inv.amount, inv.currency)}
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-500">
                    {formatDate(inv.billingDate)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="emerald" size="sm">
                      {inv.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      onClick={() => toast.info('Receipt Generated', `Downloading official invoice ${inv.invoiceNumber}`)}
                      className="text-xs text-brand-blue-600 dark:text-brand-blue-400 font-semibold hover:underline inline-flex items-center gap-1"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Upgrade & Paystack Payment Simulation Modal */}
      <Modal
        isOpen={isUpgradeModalOpen}
        onClose={() => {
          if (!isProcessingPayment) setIsUpgradeModalOpen(false);
        }}
        title="Upgrade Organization Plan"
        description="Verify subscription tier details and initiate secure Paystack settlement."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/80 border border-brand-charcoal-200 dark:border-brand-charcoal-700 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-brand-charcoal-500">Selected Tier</span>
              <span className="font-bold uppercase text-brand-charcoal-900 dark:text-white">{selectedPlanForUpgrade} Tier</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-brand-charcoal-500">Billing Cadence</span>
              <span className="font-semibold capitalize text-brand-charcoal-900 dark:text-white">{billingCycle}</span>
            </div>
            <div className="flex justify-between items-center text-xs pt-2 border-t border-brand-charcoal-200 dark:border-brand-charcoal-700">
              <span className="font-bold text-brand-charcoal-900 dark:text-white">Amount Due Today</span>
              <span className="font-heading font-extrabold text-base text-brand-blue-600 dark:text-brand-blue-400">
                {formatCurrency(
                  selectedPlanForUpgrade === 'enterprise' ? (currency === 'NGN' ? 350000 : 399) : (currency === 'NGN' ? 125000 : 149),
                  currency
                )}
              </span>
            </div>
          </div>

          {/* Payment Status State Feedback */}
          {paymentStep === 'verifying' && (
            <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-center space-y-2 animate-pulse">
              <Zap className="w-6 h-6 text-brand-blue-600 mx-auto animate-spin" />
              <p className="text-xs font-semibold text-blue-900 dark:text-blue-200">
                Contacting Paystack Gateway & Verifying Server Settlement...
              </p>
              <p className="text-[10px] text-blue-700 dark:text-blue-400">
                Section 9 Rule: Waiting for authoritative server confirmation.
              </p>
            </div>
          )}

          {paymentStep === 'success' && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                Payment Authorized & Verified!
              </p>
            </div>
          )}

          {paymentStep === 'checkout' && (
            <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
              <Button variant="outline" onClick={() => setIsUpgradeModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="emerald"
                isLoading={isProcessingPayment}
                onClick={handleSimulatePayment}
                leftIcon={<CreditCard className="w-4 h-4" />}
              >
                Authorize Payment
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
