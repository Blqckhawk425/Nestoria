'use client';

/**
 * Nestora — Property Operations Control Center (standalone, not Codenza Core)
 * Tenant-isolated metrics: Properties, Units, Leases, Maintenance, Arrears — all from real DB.
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  FileText,
  Wrench,
  CreditCard,
  Users,
  Sparkles,
  ArrowRight,
  Home,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api/client';
import { PRODUCTS } from '@/lib/constants';

export default function DashboardPage() {
  const { user, activeOrganization } = useAuth();
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!activeOrganization) return;
      setLoading(true);
      try {
        const [props, leases, maintStats, arrears, people] = await Promise.all([
          api.get<{ properties: any[] }>('/properties').then((r: any) => r.properties ?? r).catch(() => []),
          api.get<{ leases: any[] }>('/leases').then((r: any) => r.leases ?? r).catch(() => []),
          api.get<{ stats: any }>('/maintenance?stats=true').then((r: any) => r.stats ?? r).catch(() => null),
          api.get('/invoices?arrears=true').then((r: any) => r).catch(() => null),
          api.get('/people').then((r: any) => r.persons ?? r.people ?? r).catch(() => []),
        ]);
        setStats({
          properties: Array.isArray(props) ? props.length : 0,
          leases: Array.isArray(leases) ? leases.length : 0,
          maintenance: maintStats,
          arrears,
          people: Array.isArray(people) ? people.length : 0,
        });
      } finally { setLoading(false); }
    }
    load();
  }, [activeOrganization]);

  if (loading) return <div className="p-8 text-sm text-brand-charcoal-500">Loading Nestora operations…</div>;

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-charcoal-900 via-brand-charcoal-800 to-brand-blue-950 text-white shadow-xl border border-brand-charcoal-700 relative overflow-hidden">
        <div className="space-y-2 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-blue-400">Nestora Property Operations</span>
            <Badge variant="primary" size="sm" dot>Tenant-isolated</Badge>
          </div>
          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">{activeOrganization?.name}</h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-300">Welcome back, {user?.firstName}. Run your property business from one intelligent system.</p>
        </div>
        <div className="flex gap-2 relative z-10">
          <Link href="/properties"><Button variant="primary" size="sm" leftIcon={<Building2 className="w-4 h-4" />}>Properties</Button></Link>
          <Link href="/nova"><Button variant="outline" size="sm" leftIcon={<Sparkles className="w-4 h-4" />} className="text-white border-white/20">Ask Nova</Button></Link>
        </div>
      </div>

      {/* Real metrics — no fake numbers, empty states handled */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Properties" value={String(stats.properties ?? 0)} subtitle="Portfolio" icon={<Building2 className="w-5 h-5" />} />
        <StatCard title="Active Leases" value={String(stats.leases ?? 0)} subtitle="Tenancy" icon={<FileText className="w-5 h-5" />} />
        <StatCard title="Open Maintenance" value={String(stats.maintenance?.reported ?? 0)} subtitle={`${stats.maintenance?.total ?? 0} total`} icon={<Wrench className="w-5 h-5" />} />
        <StatCard title="Arrears" value={`₦${(stats.arrears?.totalArrears ?? 0).toLocaleString()}`} subtitle={`${stats.arrears?.count ?? 0} overdue`} icon={<CreditCard className="w-5 h-5" />} />
      </div>

      {/* Nestora modules */}
      <div className="space-y-4">
        <div>
          <h2 className="font-heading font-bold text-lg text-brand-charcoal-900 dark:text-white">Nestora Operations</h2>
          <p className="text-xs text-brand-charcoal-500">Tenant-isolated workflows — properties, people, leases, maintenance, finance, messages, Nova.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { href: '/properties', label: 'Properties', desc: PRODUCTS.properties.tagline, icon: Building2, count: `${stats.properties ?? 0} properties` },
            { href: '/maintenance', label: 'Maintenance', desc: PRODUCTS.maintenance.tagline, icon: Wrench, count: `${stats.maintenance?.total ?? 0} requests` },
            { href: '/invoices', label: 'Finance', desc: PRODUCTS.invoices.tagline, icon: CreditCard, count: `${stats.arrears?.count ?? 0} arrears` },
            { href: '/people', label: 'People', desc: PRODUCTS.people.tagline, icon: Users, count: `${stats.people ?? 0} people` },
            { href: '/leases', label: 'Leases', desc: PRODUCTS.leases.tagline, icon: FileText, count: `${stats.leases ?? 0} leases` },
            { href: '/nova', label: 'Nova', desc: PRODUCTS.nova.tagline, icon: Sparkles, count: 'Authorized AI' },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <Card key={m.href} hoverEffect className="p-5 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-brand-blue-50 dark:bg-brand-blue-950/50 text-brand-blue-600 flex items-center justify-center"><Icon className="w-5 h-5" /></div>
                  <h3 className="font-heading font-bold text-sm">{m.label}</h3>
                  <p className="text-xs text-brand-charcoal-500 line-clamp-2">{m.desc}</p>
                </div>
                <div className="pt-4 mt-4 border-t flex items-center justify-between">
                  <span className="text-xs font-semibold text-brand-charcoal-600">{m.count}</span>
                  <Link href={m.href} className="text-xs font-bold text-brand-blue-600 hover:underline flex items-center gap-1">Open <ArrowRight className="w-3.5 h-3.5" /></Link>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
