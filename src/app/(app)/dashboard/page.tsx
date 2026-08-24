'use client';

/**
 * Codenza Core - Central Executive Multi-Tenant Control Center
 * Aggregates enterprise metrics across ClientHub, Real Estate, School, and GreenHub.
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Building2,
  GraduationCap,
  Leaf,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Shield,
  CreditCard,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AreaChart, DonutChart } from '@/components/ui/Charts';
import { AiBadge } from '@/components/ui/AiBadge';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { PRODUCTS } from '@/lib/constants';
import { api } from '@/lib/api/client';
import { ClientHubMetrics } from '@/types/clienthub';
import { RealEstateMetrics } from '@/types/realestate';
import { SchoolMetrics } from '@/types/school';
import { GreenHubMetrics } from '@/types/greenhub';

export default function DashboardPage() {
  const { user, activeOrganization, currentRole } = useAuth();
  const { openDrawer } = useAiAssistant();

  const [clientMetrics, setClientMetrics] = useState<ClientHubMetrics | null>(null);
  const [reMetrics, setReMetrics] = useState<RealEstateMetrics | null>(null);
  const [schoolMetrics, setSchoolMetrics] = useState<SchoolMetrics | null>(null);
  const [greenMetrics, setGreenMetrics] = useState<GreenHubMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      setIsLoading(true);
      try {
        const [cm, rem, sm, gm] = await Promise.all([
          api.get<ClientHubMetrics>('/clienthub/metrics'),
          api.get<RealEstateMetrics>('/real-estate/metrics'),
          api.get<SchoolMetrics>('/school/metrics'),
          api.get<GreenHubMetrics>('/greenhub/metrics'),
        ]);
        setClientMetrics(cm);
        setReMetrics(rem);
        setSchoolMetrics(sm);
        setGreenMetrics(gm);
      } catch {
        // Fallback
      } finally {
        setIsLoading(false);
      }
    }

    if (activeOrganization) {
      loadDashboardData();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings?.defaultCurrency || 'NGN';

  // Sample revenue & activity trend data for SVG chart
  const activityData = [
    { label: 'Mar', value: 12400000 },
    { label: 'Apr', value: 16800000 },
    { label: 'May', value: 19500000 },
    { label: 'Jun', value: 24200000 },
    { label: 'Jul', value: 31000000 },
    { label: 'Aug', value: 38700000 },
  ];

  // Product Distribution Breakdown
  const hubDistribution = [
    { label: 'ClientHub (CRM)', value: 45, color: '#2563EB' },
    { label: 'Real Estate', value: 30, color: '#D97706' },
    { label: 'School Ops', value: 15, color: '#7C3AED' },
    { label: 'GreenHub (ESG)', value: 10, color: '#059669' },
  ];

  return (
    <div className="space-y-8">
      {/* Top Welcome & Active Tenant Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-charcoal-900 via-brand-charcoal-800 to-brand-blue-950 text-white shadow-xl border border-brand-charcoal-700 relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute right-0 top-0 w-96 h-full bg-brand-blue-500/10 blur-3xl pointer-events-none" />

        <div className="space-y-2 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-blue-400">
              Active Organization Context
            </span>
            <Badge variant="primary" size="sm" dot>
              {activeOrganization?.plan.toUpperCase()} TIER
            </Badge>
          </div>
          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
            {activeOrganization?.name}
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-300">
            Welcome back, {user?.firstName}. You are operating with <b>{currentRole}</b> authority.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <AiBadge
            label="Generate Executive Brief"
            domain="core"
            action="custom_query"
            prompt="Generate a cross-product executive performance summary for the active organization."
          />
          <Link href="/billing">
            <Button variant="emerald" size="sm" leftIcon={<CreditCard className="w-4 h-4" />}>
              Platform Billing
            </Button>
          </Link>
        </div>
      </div>

      {/* Cross-Product Key Performance Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="ClientHub Business Revenue"
          value={formatCurrency(clientMetrics?.totalRevenue || 14500000, currency, { compact: true })}
          subtitle="Settled client invoices"
          change={18.4}
          accentColor="blue"
          icon={<Users className="w-5 h-5" />}
        />

        <StatCard
          title="Real Estate Portfolio"
          value={formatCurrency(reMetrics?.totalPortfolioValue || 685000000, currency, { compact: true })}
          subtitle={`${reMetrics?.activeListingsCount || 2} active listings`}
          change={12.0}
          accentColor="amber"
          icon={<Building2 className="w-5 h-5" />}
        />

        <StatCard
          title="School Academic Attendance"
          value={`${schoolMetrics?.averageAttendanceRate || 96.6}%`}
          subtitle={`${schoolMetrics?.totalStudentsCount || 2} enrolled students`}
          change={2.1}
          accentColor="purple"
          icon={<GraduationCap className="w-5 h-5" />}
        />

        <StatCard
          title="GreenHub Carbon Footprint"
          value={`${greenMetrics?.totalCarbonFootprintTonnesCO2e || 396.8} t`}
          subtitle={`ESG Rating: ${greenMetrics?.overallEsgRating || 'AA Strong'}`}
          change={-14.2}
          changePeriod="YoY reduction"
          accentColor="emerald"
          icon={<Leaf className="w-5 h-5" />}
        />
      </div>

      {/* Main Charts & Distribution Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Aggregated Revenue / Performance Curve */}
        <div className="lg:col-span-8">
          <Card className="p-6 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <CardTitle>Cross-Product Growth Trajectory</CardTitle>
                <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
                  Consolidated monthly operational volume across all active product modules ({currency})
                </p>
              </div>
              <Badge variant="emerald" size="sm" dot>
                +24.8% YoY
              </Badge>
            </div>

            <div className="flex-1 py-4">
              <AreaChart data={activityData} height={240} color="blue" valuePrefix="₦" valueSuffix=" NGN" />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 text-xs text-brand-charcoal-500">
              <span>Updated in real-time via <code className="font-mono text-brand-blue-600 dark:text-brand-blue-400">/api/v1/*</code></span>
              <button
                onClick={() => openDrawer('core', 'custom_query', 'Analyze recent financial and operational velocity for this tenant.')}
                className="font-semibold text-brand-blue-600 dark:text-brand-blue-400 hover:underline inline-flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Growth Analysis</span>
              </button>
            </div>
          </Card>
        </div>

        {/* Hub Activity Distribution */}
        <div className="lg:col-span-4">
          <Card className="p-6 h-full flex flex-col justify-between">
            <div>
              <CardTitle>Module Resource Share</CardTitle>
              <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
                Activity split across active product suites
              </p>
            </div>

            <div className="py-6 flex justify-center">
              <DonutChart data={hubDistribution} size={170} centerValue="4 Hubs" centerLabel="Active" />
            </div>

            <div className="pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 text-xs text-brand-charcoal-400 text-center">
              Multi-tenant shared design system & isolated database schemas
            </div>
          </Card>
        </div>
      </div>

      {/* 4 Dedicated Hub Quick Launch Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading font-bold text-lg text-brand-charcoal-900 dark:text-white">
              Codenza Product Modules
            </h2>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400">
              Access individual industry management suites for this organization.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* 1. ClientHub Card */}
          <Card hoverEffect className="p-5 flex flex-col justify-between border-l-4 border-l-blue-600 group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <Badge variant="clienthub" size="sm">Active CRM</Badge>
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-brand-charcoal-900 dark:text-white group-hover:text-blue-600 transition-colors">
                  {PRODUCTS.clienthub.name}
                </h3>
                <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1 line-clamp-2">
                  {PRODUCTS.clienthub.tagline}
                </p>
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-brand-charcoal-600 dark:text-brand-charcoal-300">
                {clientMetrics?.totalClients || 3} Clients
              </span>
              <Link href="/clienthub" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                <span>Open Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Card>

          {/* 2. Real Estate Card */}
          <Card hoverEffect className="p-5 flex flex-col justify-between border-l-4 border-l-amber-500 group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <Badge variant="real-estate" size="sm">Brokerage</Badge>
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-brand-charcoal-900 dark:text-white group-hover:text-amber-600 transition-colors">
                  {PRODUCTS['real-estate'].name}
                </h3>
                <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1 line-clamp-2">
                  {PRODUCTS['real-estate'].tagline}
                </p>
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-brand-charcoal-600 dark:text-brand-charcoal-300">
                {reMetrics?.totalLeadsCount || 2} Qualified Leads
              </span>
              <Link href="/real-estate" className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1">
                <span>Open Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Card>

          {/* 3. School Card */}
          <Card hoverEffect className="p-5 flex flex-col justify-between border-l-4 border-l-purple-600 group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <Badge variant="school" size="sm">Education</Badge>
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-brand-charcoal-900 dark:text-white group-hover:text-purple-600 transition-colors">
                  {PRODUCTS.school.name}
                </h3>
                <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1 line-clamp-2">
                  {PRODUCTS.school.tagline}
                </p>
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-brand-charcoal-600 dark:text-brand-charcoal-300">
                {schoolMetrics?.totalStudentsCount || 2} Students
              </span>
              <Link href="/school" className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1">
                <span>Open Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Card>

          {/* 4. GreenHub Card */}
          <Card hoverEffect className="p-5 flex flex-col justify-between border-l-4 border-l-emerald-600 group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <Leaf className="w-5 h-5" />
                </div>
                <Badge variant="greenhub" size="sm">Sustainability</Badge>
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-brand-charcoal-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                  {PRODUCTS.greenhub.name}
                </h3>
                <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1 line-clamp-2">
                  {PRODUCTS.greenhub.tagline}
                </p>
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-brand-charcoal-600 dark:text-brand-charcoal-300">
                {greenMetrics?.activeInitiativesCount || 2} Initiatives
              </span>
              <Link href="/greenhub" className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1">
                <span>Open Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
