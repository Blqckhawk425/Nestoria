'use client';

/**
 * Codenza School - Tuition & Term Fee Tracking
 */

import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Receipt,
  CheckCircle2,
  Clock,
  Plus,
  ArrowRight,
  Download,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { SchoolFeeInvoice } from '@/types/school';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';

export default function SchoolFeesPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [fees, setFees] = useState<SchoolFeeInvoice[]>([]);

  useEffect(() => {
    async function loadFees() {
      try {
        const data = await api.get<SchoolFeeInvoice[]>('/school/fees');
        setFees(data || []);
      } catch {
        // Fallback
      }
    }
    if (activeOrganization) {
      loadFees();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  const totalCollected = fees.reduce((sum, f) => sum + f.amountPaid, 0);
  const totalBalance = fees.reduce((sum, f) => sum + f.balanceDue, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Tuition Fees & Term Invoicing
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Tuition fee schedules, payment balances, and official academic receipts.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-6 border-l-4 border-l-emerald-600">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-charcoal-400">Total Fees Collected</p>
          <h3 className="font-heading font-extrabold text-2xl sm:text-3xl text-brand-charcoal-900 dark:text-white mt-1">
            {formatCurrency(totalCollected, currency)}
          </h3>
        </Card>

        <Card className="p-6 border-l-4 border-l-amber-500">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-charcoal-400">Outstanding Balances</p>
          <h3 className="font-heading font-extrabold text-2xl sm:text-3xl text-brand-charcoal-900 dark:text-white mt-1">
            {formatCurrency(totalBalance, currency)}
          </h3>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Academic Term Tuition Invoices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student Name</TableHead>
                <TableHead>Grade & Term</TableHead>
                <TableHead>Total Fee</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Balance Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fees.map((fee) => (
                <TableRow key={fee.id}>
                  <TableCell className="font-semibold text-xs text-brand-charcoal-900 dark:text-white">
                    {fee.studentName}
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300">
                    {fee.gradeLevel} • {fee.term}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-brand-charcoal-900 dark:text-white">
                    {formatCurrency(fee.totalAmount, fee.currency)}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-emerald-600">
                    {formatCurrency(fee.amountPaid, fee.currency)}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-rose-600">
                    {formatCurrency(fee.balanceDue, fee.currency)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={fee.status === 'paid' ? 'emerald' : 'amber'} size="sm" dot>
                      {fee.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {fee.receiptNumber ? (
                      <button
                        onClick={() => toast.success('Receipt Downloaded', `Exported receipt ${fee.receiptNumber}`)}
                        className="text-xs text-purple-600 dark:text-purple-400 font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>{fee.receiptNumber}</span>
                      </button>
                    ) : (
                      <span className="text-xs text-brand-charcoal-400">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
