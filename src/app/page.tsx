'use client';

/**
 * Codenza Core - Enterprise Marketing Landing Page
 * Section 1 & 6: Brand showcases, interactive product preview tabs, enterprise features, and live CTAs.
 */

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  Users,
  Building2,
  GraduationCap,
  Leaf,
  CheckCircle2,
  Lock,
  Layers,
  Globe,
  TrendingUp,
  Cpu,
  ChevronRight,
} from 'lucide-react';
import { BRAND, PRODUCTS } from '@/lib/constants';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';
import { HERO_VARIANTS, type HeroVariant } from '@/lib/cloudinary';

export default function MarketingPage() {
  const [activeTab, setActiveTab] = useState<'clienthub' | 'real-estate' | 'school' | 'greenhub'>('clienthub');
  const [heroVariant, setHeroVariant] = useState<HeroVariant>('A');

  const tabDetails = {
    clienthub: {
      name: 'Codenza ClientHub',
      tagline: 'Client Operations, Invoicing & CRM',
      description: 'Streamline customer relationships with automated Paystack invoicing, project milestone tracking, and AI-assisted client communications.',
      metrics: [
        { label: 'Active Invoices Managed', value: '₦48.5M+' },
        { label: 'Client Retention Rate', value: '98.4%' },
        { label: 'Avg Payment Collection Time', value: '1.8 Days' },
      ],
      features: ['Multi-currency Invoicing (NGN/USD/EUR)', 'Real-time Project Sprint Tasks', 'AI Client Brief & Summary Generator', 'Paystack Direct Settlement'],
      ctaHref: '/clienthub',
      badgeColor: 'emerald',
      accentColor: 'border-blue-500/40 bg-blue-500/10 text-blue-600',
    },
    'real-estate': {
      name: 'Codenza Real Estate',
      tagline: 'Property Listings, Lead CRM & Escrow Deals',
      description: 'High-speed brokerage infrastructure with automated lead qualification, virtual 3D tour embeds, and closing transaction tracking.',
      metrics: [
        { label: 'Portfolio Value Tracked', value: '₦1.2B+' },
        { label: 'Lead Conversion Boost', value: '+34%' },
        { label: 'Deals Closed This Quarter', value: '18 Deals' },
      ],
      features: ['Automated AI Listing Description Generator', 'Lead Qualification Scoring (0-100)', 'Virtual Tour Embed Support', 'Escrow Contract Closing Pipelines'],
      ctaHref: '/real-estate',
      badgeColor: 'amber',
      accentColor: 'border-amber-500/40 bg-amber-500/10 text-amber-600',
    },
    school: {
      name: 'Codenza School',
      tagline: 'Student Information, Classes & Fee Collection',
      description: 'Modern academic management system powering student enrollment, timetable scheduling, AI-assisted report cards, and tuition billing.',
      metrics: [
        { label: 'Tuition Collection Rate', value: '96.8%' },
        { label: 'Student Records Managed', value: '2,400+' },
        { label: 'Parent Engagement Score', value: '94/100' },
      ],
      features: ['Student Directory & Attendance Tracking', 'AI-Assisted Report Card Remarks', 'Class Timetables & Staff Allocations', 'Automated Term Fee Invoicing & Receipts'],
      ctaHref: '/school',
      badgeColor: 'purple',
      accentColor: 'border-purple-500/40 bg-purple-500/10 text-purple-600',
    },
    greenhub: {
      name: 'Codenza GreenHub',
      tagline: 'ESG Audits, Carbon Footprint & Sustainability',
      description: 'Comprehensive carbon accounting and ESG governance suite measuring Scope 1/2/3 emissions and tracking net-zero initiatives.',
      metrics: [
        { label: 'CO2e Reductions Verified', value: '180 Tonnes' },
        { label: 'Renewable Power Share', value: '48.5%' },
        { label: 'Audit Compliance Score', value: 'AA Strong' },
      ],
      features: ['Scope 1, 2, 3 Carbon Emissions Logging', 'AI Decarbonization Roadmap Recommendations', 'Automated GHG Protocol Audit Assurance', 'Renewable Energy Capital Project Tracker'],
      ctaHref: '/greenhub',
      badgeColor: 'emerald',
      accentColor: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600',
    },
  };

  const currentTab = tabDetails[activeTab];

  return (
    <div className="min-h-screen bg-brand-charcoal-950 text-white selection:bg-brand-blue-600 selection:text-white">
      {/* Top Marketing Navigation */}
      <header className="sticky top-0 z-40 h-20 w-full border-b border-brand-charcoal-800 bg-brand-charcoal-950/80 backdrop-blur-xl px-6 lg:px-12 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-blue-600 via-brand-blue-500 to-indigo-600 text-white flex items-center justify-center font-heading font-black text-lg shadow-glow-blue">
            C
          </div>
          <div>
            <span className="font-heading font-extrabold text-lg tracking-wider text-white">
              {BRAND.name}
            </span>
            <span className="block text-[10px] uppercase font-bold tracking-widest text-brand-blue-400 -mt-1">
              CORE PLATFORM
            </span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-brand-charcoal-300">
          <a href="#products" className="hover:text-white transition-colors">Product Ecosystem</a>
          <a href="#architecture" className="hover:text-white transition-colors">Architecture</a>
          <a href="#security" className="hover:text-white transition-colors">Enterprise Security</a>
          <Link href="/billing" className="hover:text-white transition-colors">Platform Plans</Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm" className="text-white hover:bg-brand-charcoal-800">
              Sign In
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Launch Platform
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section — A-D with linear gradients (Cloudinary wiring: HERO_VARIANTS) */}
      {(() => {
        const hero = HERO_VARIANTS[heroVariant];
        return (
          <section className="relative pt-20 pb-28 px-6 lg:px-12 max-w-7xl mx-auto flex flex-col items-center text-center overflow-hidden">
            {/* Background image (A/B/C) + linear gradient overlay (all) */}
            {hero.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={hero.image} alt="" className="absolute inset-0 w-full h-full object-cover -z-20" />
            ) : null}
            <div className={`absolute inset-0 ${hero.direction} ${hero.gradient} -z-10`} />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.18),transparent_65%)] -z-10 pointer-events-none" />
            {/* Glass variant picker (pilot can choose A-D without code change) */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
              {(Object.keys(HERO_VARIANTS) as HeroVariant[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setHeroVariant(k)}
                  className={cn(
                    'px-3 py-1 rounded-full text-[10px] font-bold tracking-wider border transition-all',
                    heroVariant === k
                      ? 'bg-white text-brand-charcoal-900 border-white shadow'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                  )}
                >
                  {HERO_VARIANTS[k].label}
                </button>
              ))}
            </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-brand-blue-500/30 bg-brand-blue-950/40 text-brand-blue-400 text-xs font-semibold mb-6 animate-pulse-subtle">
          <Sparkles className="w-4 h-4" />
          <span>Next-Generation Multi-Tenant SaaS Architecture</span>
        </div>

        <h1 className="font-heading font-extrabold text-4xl sm:text-6xl lg:text-7xl max-w-5xl tracking-tight leading-[1.1] text-white">
          {BRAND.tagline.split('One Line')[0]}
          <span className="bg-gradient-to-r from-brand-blue-400 via-indigo-300 to-brand-emerald-400 bg-clip-text text-transparent">
            One Line of Code at a Time.
          </span>
        </h1>

        <p className="text-sm sm:text-lg text-brand-charcoal-300 max-w-3xl mt-6 leading-relaxed">
          {BRAND.mission}
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 mt-10">
          <Link href="/dashboard">
            <Button variant="primary" size="lg" className="w-full sm:w-auto px-8 shadow-glow-blue" rightIcon={<ArrowRight className="w-5 h-5" />}>
              Explore Live Workspace
            </Button>
          </Link>
          <Link href="/register">
            <Button variant="outline" size="lg" className="w-full sm:w-auto border-brand-charcoal-700 hover:bg-brand-charcoal-800 text-white">
              Create Enterprise Tenant
            </Button>
          </Link>
        </div>

        {/* Brand Promise & Trust Badges */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 w-full max-w-4xl mt-16 pt-10 border-t border-brand-charcoal-800/80 text-left">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-brand-blue-400 font-bold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Multi-Tenant</span>
            </div>
            <p className="text-xs text-brand-charcoal-400">Strict organization isolation & RBAC</p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-brand-emerald-400 font-bold text-xs uppercase tracking-wider">
              <Zap className="w-4 h-4" />
              <span>API Contract First</span>
            </div>
            <p className="text-xs text-brand-charcoal-400">Zero backend leaks into client logic</p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Domain AI Copilot</span>
            </div>
            <p className="text-xs text-brand-charcoal-400">Automated summaries & non-destructive flows</p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-purple-400 font-bold text-xs uppercase tracking-wider">
              <Globe className="w-4 h-4" />
              <span>Global Ready</span>
            </div>
            <p className="text-xs text-brand-charcoal-400">Multi-currency (NGN, USD, EUR, GBP)</p>
          </div>
        </div>
      </section>
        );
      })()}

      {/* Interactive 4 Products Explorer */}
      <section id="products" className="py-20 px-6 lg:px-12 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-blue-400 mb-2">
            One Unified Architecture • Four Domain Engines
          </p>
          <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-white">
            Explore the Codenza Product Suite
          </h2>
          <p className="text-xs sm:text-sm text-brand-charcoal-400 mt-2">
            All four products share our atomic design system while serving specific enterprise industries.
          </p>
        </div>

        {/* Product Hub Tabs */}
        <div className="flex items-center justify-center gap-2 p-1.5 rounded-2xl bg-brand-charcoal-900 border border-brand-charcoal-800 max-w-2xl mx-auto mb-10 overflow-x-auto">
          {[
            { id: 'clienthub', name: 'ClientHub', icon: Users },
            { id: 'real-estate', name: 'Real Estate', icon: Building2 },
            { id: 'school', name: 'School', icon: GraduationCap },
            { id: 'greenhub', name: 'GreenHub', icon: Leaf },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 whitespace-nowrap',
                  isSelected
                    ? 'bg-brand-blue-600 text-white shadow-md'
                    : 'text-brand-charcoal-400 hover:text-white hover:bg-brand-charcoal-800'
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Active Product Showcase Card */}
        <div className="p-8 sm:p-12 rounded-3xl bg-brand-charcoal-900 border border-brand-charcoal-800 shadow-2xl relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Info Column */}
            <div className="lg:col-span-6 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-brand-charcoal-800 border border-brand-charcoal-700 text-brand-blue-400">
                <span>{currentTab.tagline}</span>
              </div>

              <h3 className="font-heading font-extrabold text-3xl text-white">
                {currentTab.name}
              </h3>

              <p className="text-sm text-brand-charcoal-300 leading-relaxed">
                {currentTab.description}
              </p>

              {/* Key Feature Bullets */}
              <div className="space-y-2.5 pt-2">
                {currentTab.features.map((feat, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs text-brand-charcoal-200">
                    <CheckCircle2 className="w-4 h-4 text-brand-emerald-400 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4">
                <Link href={currentTab.ctaHref}>
                  <Button variant="primary" size="md" rightIcon={<ChevronRight className="w-4 h-4" />}>
                    Launch {currentTab.name}
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Metrics Panel */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
              {currentTab.metrics.map((metric, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-brand-charcoal-950/80 border border-brand-charcoal-800 flex flex-col justify-between"
                >
                  <span className="text-xs text-brand-charcoal-400 font-medium">{metric.label}</span>
                  <span className="font-heading font-bold text-2xl sm:text-3xl text-white mt-2">
                    {metric.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Architecture & Engineering Standards Section */}
      <section id="architecture" className="py-20 px-6 lg:px-12 max-w-7xl mx-auto border-t border-brand-charcoal-800/80">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-emerald-400 mb-2">
            Engineered with Integrity
          </p>
          <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-white">
            Architecture Designed for Longevity
          </h2>
          <p className="text-xs sm:text-sm text-brand-charcoal-400 mt-2">
            Strict separation of UI concerns from server business rules and secrets.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-8 rounded-2xl bg-brand-charcoal-900 border border-brand-charcoal-800 space-y-4 text-left">
            <div className="w-12 h-12 rounded-xl bg-brand-blue-950 border border-brand-blue-800 text-brand-blue-400 flex items-center justify-center">
              <Layers className="w-6 h-6" />
            </div>
            <h4 className="font-heading font-bold text-lg text-white">Strict API Contract (Section 7)</h4>
            <p className="text-xs text-brand-charcoal-400 leading-relaxed">
              The frontend communicates strictly with versioned endpoints (<code className="text-brand-blue-400 font-mono">/api/v1/*</code>). No business rules or server secrets ever live on the client.
            </p>
          </div>

          <div className="p-8 rounded-2xl bg-brand-charcoal-900 border border-brand-charcoal-800 space-y-4 text-left">
            <div className="w-12 h-12 rounded-xl bg-brand-emerald-950 border border-brand-emerald-800 text-brand-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h4 className="font-heading font-bold text-lg text-white">Multi-Tenant Context Propagation</h4>
            <p className="text-xs text-brand-charcoal-400 leading-relaxed">
              Every request carries active organization context (<code className="text-brand-emerald-400 font-mono">X-Organization-Id</code>) with real-time tenant switching and RBAC role indicators.
            </p>
          </div>

          <div className="p-8 rounded-2xl bg-brand-charcoal-900 border border-brand-charcoal-800 space-y-4 text-left">
            <div className="w-12 h-12 rounded-xl bg-purple-950 border border-purple-800 text-purple-400 flex items-center justify-center">
              <Cpu className="w-6 h-6" />
            </div>
            <h4 className="font-heading font-bold text-lg text-white">Domain-Aware AI Copilot</h4>
            <p className="text-xs text-brand-charcoal-400 leading-relaxed">
              Powered via server-authorized <code className="text-purple-400 font-mono">/api/v1/ai/*</code> routes with explicit user review and confirmation before applying state modifications.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-brand-charcoal-800 py-12 px-6 lg:px-12 bg-brand-charcoal-950">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-brand-blue-600 text-white flex items-center justify-center font-heading font-black text-sm">
              C
            </div>
            <span className="font-heading font-bold text-sm text-white">{BRAND.name} CORE</span>
          </div>

          <p className="text-xs text-brand-charcoal-500 text-center">
            &copy; 2026 CODENZA. All rights reserved. &quot;{BRAND.motto}&quot;
          </p>

          <div className="flex items-center gap-6 text-xs text-brand-charcoal-400">
            <Link href="/login" className="hover:text-white">Sign In</Link>
            <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
            <Link href="/billing" className="hover:text-white">Pricing</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
