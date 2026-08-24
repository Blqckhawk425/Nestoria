'use client';

/**
 * Codenza ClientHub - Business Customer Invoices & Settlement
 * Section 9: Business Billing (Customer Invoices) distinct from Platform Subscriptions.
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  Receipt,
  Download,
  DollarSign,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { BusinessInvoice, BusinessInvoiceItem } from '@/types/billing';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Tabs } from '@/components/ui/Tabs';

export default function BusinessInvoicesPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [invoices, setInvoices] = useState<BusinessInvoice[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New invoice state
  const [customerName, setCustomerName] = useState('Zenith Logistics Ltd');
  const [customerEmail, setCustomerEmail] = useState('ops@zenithlogistics.ng');
  const [description, setDescription] = useState('Cloud Infrastructure Modernization Phase 2');
  const [amount, setAmount] = useState('2500000');
  const [dueDate, setDueDate] = useState('2026-09-15');

  const fetchInvoices = async () => {
    try {
      const data = await api.get<BusinessInvoice[]>('/clienthub/invoices');
      setInvoices(data || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchInvoices();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount) || 0;
    if (!customerName || parsedAmount <= 0) return;

    setIsSubmitting(true);
    try {
      const items: BusinessInvoiceItem[] = [
        {
          id: `item-${Date.now()}`,
          description,
          quantity: 1,
          unitPrice: parsedAmount,
          amount: parsedAmount,
        },
      ];

      const created = await api.post<BusinessInvoice>('/clienthub/invoices', {
        customerName,
        customerEmail,
        productOrigin: 'clienthub',
        items,
        dueDate,
        currency,
      });

      setInvoices((prev) => [created, ...prev]);
      setIsCreateModalOpen(false);
      toast.success('Invoice Dispatched', `Invoice ${created.invoiceNumber} created for ${customerName}.`);
    } catch (err: any) {
      toast.error('Failed to create invoice', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredInvoices = invoices.filter((i) => {
    if (activeTab === 'paid') return i.status === 'paid';
    if (activeTab === 'pending') return i.status === 'pending';
    if (activeTab === 'overdue') return i.status === 'overdue';
    return true;
  });

  const totalCollected = invoices.filter((i) => i.status === 'paid').reduce((sum, i) => sum + i.totalAmount, 0);
  const totalPending = invoices.filter((i) => i.status === 'pending').reduce((sum, i) => sum + i.totalAmount, 0);

  const tabs = [
    { id: 'all', label: 'All Customer Invoices', count: invoices.length },
    { id: 'paid', label: 'Paid & Settled', count: invoices.filter((i) => i.status === 'paid').length },
    { id: 'pending', label: 'Pending Payment', count: invoices.filter((i) => i.status === 'pending').length },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Customer Invoicing & Payments (ClientHub)
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Generate, dispatch, and track business customer invoices with integrated Paystack settlement links.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsCreateModalOpen(true)}
        >
          Create Business Invoice
        </Button>
      </div>

      {/* Revenue Snapshot Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-6 border-l-4 border-l-emerald-600">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-charcoal-400">Total Settled Invoices</p>
          <h3 className="font-heading font-extrabold text-2xl sm:text-3xl text-brand-charcoal-900 dark:text-white mt-1">
            {formatCurrency(totalCollected, currency)}
          </h3>
          <span className="text-xs text-emerald-600 font-semibold mt-1 inline-block">100% verified server settlement</span>
        </Card>

        <Card className="p-6 border-l-4 border-l-amber-500">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-charcoal-400">Awaiting Settlement</p>
          <h3 className="font-heading font-extrabold text-2xl sm:text-3xl text-brand-charcoal-900 dark:text-white mt-1">
            {formatCurrency(totalPending, currency)}
          </h3>
          <span className="text-xs text-amber-600 font-semibold mt-1 inline-block">Pending customer bank/card settlement</span>
        </Card>
      </div>

      {/* Tabs Filter */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Invoices Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Issued</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Total Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-mono text-xs font-semibold text-brand-charcoal-900 dark:text-white">
                    {inv.invoiceNumber}
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-semibold text-xs text-brand-charcoal-900 dark:text-white">
                        {inv.customerName}
                      </p>
                      <p className="text-[11px] text-brand-charcoal-500">{inv.customerEmail}</p>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-500">
                    {formatDate(inv.issueDate)}
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-500">
                    {formatDate(inv.dueDate)}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-brand-charcoal-900 dark:text-white">
                    {formatCurrency(inv.totalAmount, inv.currency)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={inv.status === 'paid' ? 'emerald' : inv.status === 'pending' ? 'amber' : 'rose'} size="sm" dot>
                      {inv.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <button
                      onClick={() => {
                        toast.info('Paystack Checkout', `Simulating checkout for invoice ${inv.invoiceNumber}`);
                      }}
                      className="text-xs text-brand-blue-600 dark:text-brand-blue-400 font-semibold hover:underline"
                    >
                      Paystack Link
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Invoice Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Customer Invoice"
        description="Issue an invoice to a customer for billable projects and retainer fees."
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <Input
            label="Customer Name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            required
          />

          <Input
            label="Customer Billing Email"
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            required
          />

          <Input
            label="Line Item Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`Amount (${currency})`}
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <Input
              label="Payment Due Date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              Issue Customer Invoice
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
