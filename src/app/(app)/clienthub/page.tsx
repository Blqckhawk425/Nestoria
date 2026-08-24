'use client';

/**
 * Codenza ClientHub - Operations, Invoicing & CRM Dashboard
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  CreditCard,
  CheckSquare,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Plus,
  FileText,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { api } from '@/lib/api/client';
import { ClientHubMetrics, Client, ClientTask } from '@/types/clienthub';
import { BusinessInvoice } from '@/types/billing';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { AreaChart } from '@/components/ui/Charts';
import { AiBadge } from '@/components/ui/AiBadge';

export default function ClientHubDashboard() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const [metrics, setMetrics] = useState<ClientHubMetrics | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [invoices, setInvoices] = useState<BusinessInvoice[]>([]);
  const [tasks, setTasks] = useState<ClientTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadClientHubData() {
      setIsLoading(true);
      try {
        const [m, c, inv, t] = await Promise.all([
          api.get<ClientHubMetrics>('/clienthub/metrics'),
          api.get<Client[]>('/clienthub/clients'),
          api.get<BusinessInvoice[]>('/clienthub/invoices'),
          api.get<ClientTask[]>('/clienthub/tasks'),
        ]);
        setMetrics(m);
        setClients(c || []);
        setInvoices(inv || []);
        setTasks(t || []);
      } catch {
        // Fallback
      } finally {
        setIsLoading(false);
      }
    }

    if (activeOrganization) {
      loadClientHubData();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  const chartData = [
    { label: 'May', value: 4500000 },
    { label: 'Jun', value: 6800000 },
    { label: 'Jul', value: 9200000 },
    { label: 'Aug', value: 14500000 },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-brand-blue-600 dark:text-brand-blue-400" />
            <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
              Codenza ClientHub
            </h1>
            <Badge variant="clienthub" size="sm">CRM & Billing</Badge>
          </div>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Client portfolio operations, business customer invoicing, and sprint task delivery.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <AiBadge
            label="Client Brief Copilot"
            domain="clienthub"
            action="client_summary"
            prompt="Analyze account health and generate an executive client brief for Zenith Logistics."
          />
          <Link href="/clienthub/invoices">
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Create Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Client Revenue"
          value={formatCurrency(metrics?.totalRevenue || 14500000, currency)}
          subtitle="Settled customer invoices"
          change={22.5}
          accentColor="blue"
          icon={<CreditCard className="w-5 h-5" />}
        />

        <StatCard
          title="Active Client Accounts"
          value={metrics?.activeClientsCount || 2}
          subtitle={`${clients.length} Total Accounts`}
          change={14.0}
          accentColor="emerald"
          icon={<Users className="w-5 h-5" />}
        />

        <StatCard
          title="Outstanding Receivables"
          value={formatCurrency(metrics?.outstandingInvoicesAmount || 4515000, currency)}
          subtitle={`${metrics?.outstandingInvoicesCount || 1} Pending Invoices`}
          accentColor="amber"
          icon={<Clock className="w-5 h-5" />}
        />

        <StatCard
          title="Open Sprint Tasks"
          value={metrics?.openTasksCount || 2}
          subtitle="Project deliverables"
          accentColor="purple"
          icon={<CheckSquare className="w-5 h-5" />}
        />
      </div>

      {/* Charts & Pipeline Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <CardTitle>Invoicing & Settlement Velocity</CardTitle>
                <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
                  Monthly client revenue captured ({currency})
                </p>
              </div>
              <Badge variant="emerald" size="sm" dot>+34% Growth</Badge>
            </div>
            <AreaChart data={chartData} height={220} color="blue" valuePrefix="₦" />
          </Card>
        </div>

        {/* Quick Task Summary */}
        <div className="lg:col-span-4">
          <Card className="p-6 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <CardTitle>Priority Tasks</CardTitle>
                <Link href="/clienthub/tasks" className="text-xs text-brand-blue-600 font-semibold hover:underline">
                  View All
                </Link>
              </div>
              <div className="space-y-3 mt-4">
                {tasks.slice(0, 3).map((task) => (
                  <div
                    key={task.id}
                    className="p-3 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-brand-blue-600 dark:text-brand-blue-400">
                        {task.clientName || 'General'}
                      </span>
                      <span className="text-[10px] text-brand-charcoal-400 font-medium">
                        Due {formatDate(task.dueDate)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-brand-charcoal-900 dark:text-white truncate">
                      {task.title}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full mt-4"
              onClick={() => openDrawer('clienthub', 'task_breakdown', 'Decompose client deliverables into sprint tasks.')}
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-indigo-500" />}
            >
              AI Task Decomposer
            </Button>
          </Card>
        </div>
      </div>

      {/* Recent Client Directory Preview Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Client Directory</CardTitle>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              Active enterprise and retainership accounts.
            </p>
          </div>
          <Link href="/clienthub/clients">
            <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Full Directory
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client Name</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Total Revenue</TableHead>
                <TableHead>Assigned Lead</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id}>
                  <TableCell>
                    <div>
                      <p className="font-semibold text-xs text-brand-charcoal-900 dark:text-white">
                        {client.name}
                      </p>
                      <p className="text-[11px] text-brand-charcoal-500">{client.email}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={client.tier === 'enterprise' ? 'primary' : 'gray'} size="sm">
                      {client.tier.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={client.status === 'active' ? 'emerald' : 'amber'} size="sm" dot>
                      {client.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-bold text-xs">
                    {formatCurrency(client.totalRevenue, client.currency)}
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300">
                    {client.assignedTo?.name || 'Unassigned'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href="/clienthub/clients"
                      className="text-xs text-brand-blue-600 dark:text-brand-blue-400 font-semibold hover:underline"
                    >
                      View Profile →
                    </Link>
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
