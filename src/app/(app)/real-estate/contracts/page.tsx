'use client';

/**
 * Codenza Real Estate - Closing Contracts & Escrow Tracking
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldCheck,
  Plus,
  CheckCircle2,
  Clock,
  ExternalLink,
  DollarSign,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { PropertyContract } from '@/types/realestate';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';

export default function ContractsPage() {
  const { activeOrganization } = useAuth();
  const [contracts, setContracts] = useState<PropertyContract[]>([]);

  const fetchContracts = async () => {
    try {
      const data = await api.get<PropertyContract[]>('/real-estate/contracts');
      setContracts(data || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchContracts();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Deals & Escrow Closing Pipeline
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Active brokerage sales agreements, title deeds, escrow funds, and agent commissions.
          </p>
        </div>
      </div>

      {/* Contracts Table */}
      <Card>
        <CardHeader>
          <CardTitle>Active Deal Agreements</CardTitle>
          <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
            Confirmed legal contracts currently in closing or escrow.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Contract #</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Buyer</TableHead>
                <TableHead>Sale Price</TableHead>
                <TableHead>Escrow Deposit</TableHead>
                <TableHead>Closing Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contracts.map((cntr) => (
                <TableRow key={cntr.id}>
                  <TableCell className="font-mono text-xs font-semibold text-brand-charcoal-900 dark:text-white">
                    {cntr.contractNumber}
                  </TableCell>
                  <TableCell className="text-xs font-medium text-brand-charcoal-800 dark:text-brand-charcoal-200">
                    {cntr.propertyTitle}
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300">
                    {cntr.buyerName}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-brand-charcoal-900 dark:text-white">
                    {formatCurrency(cntr.salePrice, cntr.currency)}
                  </TableCell>
                  <TableCell className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                    {formatCurrency(cntr.escrowDeposit, cntr.currency)}
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-500">
                    {formatDate(cntr.closingDate)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={cntr.status === 'in_escrow' ? 'amber' : 'emerald'} size="sm" dot>
                      {cntr.status.replace('_', ' ').toUpperCase()}
                    </Badge>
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
