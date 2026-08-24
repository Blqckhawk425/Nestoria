'use client';

/**
 * Codenza GreenHub - ESG Governance, Carbon Accounting & Sustainability
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Leaf,
  BarChart3,
  FileText,
  Sparkles,
  Plus,
  ArrowRight,
  TrendingDown,
  ShieldCheck,
  Zap,
  Globe,
  Recycle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { api } from '@/lib/api/client';
import { GreenHubMetrics, EmissionRecord, SustainabilityAudit, GreenInitiative } from '@/types/greenhub';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { AreaChart, DonutChart } from '@/components/ui/Charts';
import { AiBadge } from '@/components/ui/AiBadge';

export default function GreenHubDashboard() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const [metrics, setMetrics] = useState<GreenHubMetrics | null>(null);
  const [emissions, setEmissions] = useState<EmissionRecord[]>([]);
  const [audits, setAudits] = useState<SustainabilityAudit[]>([]);
  const [initiatives, setInitiatives] = useState<GreenInitiative[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadGreenHubData() {
      setIsLoading(true);
      try {
        const [m, e, a, init] = await Promise.all([
          api.get<GreenHubMetrics>('/greenhub/metrics'),
          api.get<EmissionRecord[]>('/greenhub/emissions'),
          api.get<SustainabilityAudit[]>('/greenhub/audits'),
          api.get<GreenInitiative[]>('/greenhub/initiatives'),
        ]);
        setMetrics(m);
        setEmissions(e || []);
        setAudits(a || []);
        setInitiatives(init || []);
      } catch {
        // Fallback
      } finally {
        setIsLoading(false);
      }
    }

    if (activeOrganization) {
      loadGreenHubData();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  const emissionsTrend = [
    { label: 'Q1', value: 480 },
    { label: 'Q2', value: 440 },
    { label: 'Q3', value: 415 },
    { label: 'Q4', value: 396 },
  ];

  const scopeSplit = [
    { label: 'Scope 1 (Direct)', value: 42.4, color: '#F59E0B' },
    { label: 'Scope 2 (Electricity)', value: 118.6, color: '#3B82F6' },
    { label: 'Scope 3 (Supply Chain)', value: 235.8, color: '#10B981' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Leaf className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
              Codenza GreenHub
            </h1>
            <Badge variant="greenhub" size="sm">ESG & Carbon</Badge>
          </div>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Scope 1/2/3 carbon emissions accounting, automated ESG audits, and decarbonization project tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <AiBadge
            label="Decarbonization AI"
            domain="greenhub"
            action="esg_recommendation"
            prompt="Generate top ROI capital project recommendations to eliminate peak diesel emissions."
          />
          <Link href="/greenhub/emissions">
            <Button variant="emerald" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Log Emission Record
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Carbon Footprint"
          value={`${metrics?.totalCarbonFootprintTonnesCO2e || 396.8} t`}
          subtitle="Total Tonnes CO2e"
          change={-14.2}
          changePeriod="YoY reduction"
          accentColor="emerald"
          icon={<Leaf className="w-5 h-5" />}
        />

        <StatCard
          title="Renewable Energy Share"
          value={`${metrics?.renewableEnergySharePercent || 48.5}%`}
          subtitle="Rooftop Solar PV share"
          change={18.0}
          accentColor="blue"
          icon={<Zap className="w-5 h-5" />}
        />

        <StatCard
          title="Waste Diverted from Landfill"
          value={`${metrics?.wasteDivertedRatePercent || 76.0}%`}
          subtitle="Circular recycling rate"
          accentColor="amber"
          icon={<Recycle className="w-5 h-5" />}
        />

        <StatCard
          title="ESG Compliance Rating"
          value={metrics?.overallEsgRating || 'AA Strong'}
          subtitle="GHG Protocol Verified"
          accentColor="purple"
          icon={<ShieldCheck className="w-5 h-5" />}
        />
      </div>

      {/* Charts & Scope Distribution Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <CardTitle>Total Carbon Footprint Decarbonization (t CO2e)</CardTitle>
                <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
                  Quarterly gross operational emissions trajectory across enterprise facilities
                </p>
              </div>
              <Badge variant="emerald" size="sm" dot>-14.2% Reduction</Badge>
            </div>
            <AreaChart data={emissionsTrend} height={220} color="emerald" valueSuffix=" t CO2e" />
          </Card>
        </div>

        {/* Scope 1, 2, 3 Split */}
        <div className="lg:col-span-4">
          <Card className="p-6 h-full flex flex-col justify-between">
            <div>
              <CardTitle>GHG Protocol Scope Breakdown</CardTitle>
              <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
                Emissions share by activity boundary
              </p>
            </div>

            <div className="py-4 flex justify-center">
              <DonutChart data={scopeSplit} size={160} centerValue="396.8 t" centerLabel="Total CO2e" />
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full mt-2"
              onClick={() => openDrawer('greenhub', 'esg_recommendation', 'Analyze Scope 1, 2, 3 split and propose target decarbonization initiatives.')}
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-emerald-500" />}
            >
              AI Decarbonization Roadmap
            </Button>
          </Card>
        </div>
      </div>

      {/* Active Green Initiatives Snapshot */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-bold text-lg text-brand-charcoal-900 dark:text-white">
            Active Sustainability Initiatives
          </h2>
          <Link href="/greenhub/initiatives" className="text-xs text-emerald-600 font-bold hover:underline">
            View All Initiatives →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {initiatives.map((init) => (
            <Card key={init.id} hoverEffect className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <Badge variant="emerald" size="sm">{init.category}</Badge>
                  <h3 className="font-heading font-bold text-base text-brand-charcoal-900 dark:text-white mt-1">
                    {init.title}
                  </h3>
                </div>
                <Badge variant="emerald" size="sm" dot>
                  {init.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>

              <p className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300 leading-relaxed">
                {init.description}
              </p>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-brand-charcoal-500">Reduction Progress</span>
                  <span className="text-emerald-600 font-bold">
                    {init.currentReductionTonnesCO2e} / {init.targetReductionTonnesCO2e} tonnes CO2e
                  </span>
                </div>
                <div className="w-full bg-brand-charcoal-200 dark:bg-brand-charcoal-700 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full"
                    style={{ width: `${(init.currentReductionTonnesCO2e / init.targetReductionTonnesCO2e) * 100}%` }}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between text-xs text-brand-charcoal-500">
                <span>Budget: {formatCurrency(init.budgetAmount, init.currency)}</span>
                <span>Target: {formatDate(init.targetCompletionDate)}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
