'use client';

/**
 * Codenza Real Estate - Property Listings, Brokerage CRM & Deals
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  Users,
  FileText,
  Plus,
  Sparkles,
  ArrowRight,
  TrendingUp,
  MapPin,
  Eye,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { api } from '@/lib/api/client';
import { RealEstateMetrics, Property, PropertyLead } from '@/types/realestate';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AreaChart } from '@/components/ui/Charts';
import { AiBadge } from '@/components/ui/AiBadge';

export default function RealEstateDashboard() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const [metrics, setMetrics] = useState<RealEstateMetrics | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [leads, setLeads] = useState<PropertyLead[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadRealEstateData() {
      setIsLoading(true);
      try {
        const [m, p, l] = await Promise.all([
          api.get<RealEstateMetrics>('/real-estate/metrics'),
          api.get<Property[]>('/real-estate/properties'),
          api.get<PropertyLead[]>('/real-estate/leads'),
        ]);
        setMetrics(m);
        setProperties(p || []);
        setLeads(l || []);
      } catch {
        // Fallback
      } finally {
        setIsLoading(false);
      }
    }

    if (activeOrganization) {
      loadRealEstateData();
    }
  }, [activeOrganization]);

  const currency = activeOrganization?.settings.defaultCurrency || 'NGN';

  const chartData = [
    { label: 'Q1', value: 450000000 },
    { label: 'Q2', value: 580000000 },
    { label: 'Q3', value: 650000000 },
    { label: 'Q4 (Est)', value: 850000000 },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
              Codenza Real Estate
            </h1>
            <Badge variant="real-estate" size="sm">Brokerage Suite</Badge>
          </div>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Luxury property listings, AI-assisted descriptions, lead scoring CRM, and closing escrow pipelines.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <AiBadge
            label="Property Valuation AI"
            domain="real-estate"
            action="lead_scoring"
            prompt="Assess lead intent and property valuation for the Eko Atlantic Grandview Penthouse."
          />
          <Link href="/real-estate/properties">
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Add Property Listing
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Portfolio Valuation"
          value={formatCurrency(metrics?.totalPortfolioValue || 685000000, currency, { compact: true })}
          subtitle="Managed property assets"
          change={15.2}
          accentColor="amber"
          icon={<Building2 className="w-5 h-5" />}
        />

        <StatCard
          title="Active Listings"
          value={metrics?.activeListingsCount || 2}
          subtitle="Available for acquisition"
          accentColor="blue"
          icon={<Eye className="w-5 h-5" />}
        />

        <StatCard
          title="Qualified Buyer Leads"
          value={metrics?.qualifiedLeadsCount || 2}
          subtitle="AI Score >= 80"
          change={28.0}
          accentColor="emerald"
          icon={<Users className="w-5 h-5" />}
        />

        <StatCard
          title="Closing Pipeline"
          value={formatCurrency(metrics?.monthlyCommission || 32500000, currency, { compact: true })}
          subtitle="Projected agent commission"
          accentColor="purple"
          icon={<FileText className="w-5 h-5" />}
        />
      </div>

      {/* Charts & Lead Scoring Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <CardTitle>Portfolio Asset Value Growth</CardTitle>
                <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
                  Aggregate value of exclusive brokerage listings ({currency})
                </p>
              </div>
              <Badge variant="amber" size="sm" dot>Prime Valuation</Badge>
            </div>
            <AreaChart data={chartData} height={220} color="amber" valuePrefix="₦" />
          </Card>
        </div>

        {/* Lead CRM Highlights */}
        <div className="lg:col-span-4">
          <Card className="p-6 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <CardTitle>High-Score Leads</CardTitle>
                <Link href="/real-estate/leads" className="text-xs text-amber-600 font-semibold hover:underline">
                  View All
                </Link>
              </div>
              <div className="space-y-3 mt-4">
                {leads.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-3 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-brand-charcoal-900 dark:text-white truncate">
                        {lead.fullName}
                      </span>
                      <Badge variant="emerald" size="sm">
                        Score: {lead.aiScore}/100
                      </Badge>
                    </div>
                    <p className="text-[11px] text-brand-charcoal-500 dark:text-brand-charcoal-400 truncate">
                      Budget: {formatCurrency(lead.budgetMax, lead.currency, { compact: true })}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full mt-4"
              onClick={() => openDrawer('real-estate', 'lead_scoring', 'Evaluate high intent buyer leads and suggest walkthrough appointments.')}
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-amber-500" />}
            >
              AI Lead Qualification
            </Button>
          </Card>
        </div>
      </div>

      {/* Featured Properties Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-bold text-lg text-brand-charcoal-900 dark:text-white">
            Exclusive Listings Portfolio
          </h2>
          <Link href="/real-estate/properties" className="text-xs text-amber-600 font-bold hover:underline">
            View All Properties →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {properties.map((prop) => (
            <Card key={prop.id} hoverEffect className="overflow-hidden">
              <div className="h-48 w-full relative bg-brand-charcoal-800 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={prop.images[0]}
                  alt={prop.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3">
                  <Badge variant={prop.status === 'available' ? 'emerald' : 'amber'} size="sm">
                    {prop.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
                <div className="absolute bottom-3 right-3 px-3 py-1 rounded-xl bg-brand-charcoal-950/80 backdrop-blur-md text-white font-heading font-extrabold text-sm shadow-md">
                  {formatCurrency(prop.price, prop.currency)}
                </div>
              </div>

              <div className="p-5 space-y-3">
                <h3 className="font-heading font-bold text-base text-brand-charcoal-900 dark:text-white">
                  {prop.title}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-brand-charcoal-500">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span className="truncate">{prop.location.address}, {prop.location.city}</span>
                </div>

                <p className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300 line-clamp-2">
                  {prop.aiDescription || prop.description}
                </p>

                <div className="pt-3 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between text-xs text-brand-charcoal-500">
                  <span>{prop.features.bedrooms} Beds • {prop.features.bathrooms} Baths • {prop.features.areaSqFt} sq ft</span>
                  <Link href="/real-estate/properties" className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline">
                    Details →
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
