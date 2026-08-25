'use client';

/**
 * Codenza Core - Unified Multi-Tenant Responsive Sidebar
 * Product-aware navigation with branded accent indicators and role guards.
 */

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building,
  CreditCard,
  Settings,
  Bell,
  Users,
  Building2,
  GraduationCap,
  Leaf,
  FileText,
  CheckSquare,
  Sparkles,
  BarChart3,
  Calendar,
  Layers,
  ArrowLeft,
  X,
  Shield,
  Wrench,
} from 'lucide-react';
import { BRAND, PRODUCTS } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

export interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isMobileOpen = false, onCloseMobile }) => {
  const pathname = usePathname();
  const { currentRole } = useAuth();

  // Determine current active section
  const isClientHub = pathname?.startsWith('/clienthub');
  const isRealEstate = pathname?.startsWith('/real-estate');
  const isSchool = pathname?.startsWith('/school');
  const isGreenHub = pathname?.startsWith('/greenhub');

  // Navigation configurations — Nestora Property Operations (Phase 3-7)
  const coreLinks = [
    { label: 'Platform Overview', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Properties', href: '/properties', icon: Building2 },
    { label: 'People', href: '/people', icon: Users },
    { label: 'Leases', href: '/leases', icon: FileText },
    { label: 'Maintenance', href: '/maintenance', icon: Wrench },
    { label: 'Invoices', href: '/invoices', icon: FileText },
    { label: 'Statements', href: '/statements', icon: BarChart3 },
    { label: 'Messages', href: '/messages', icon: Users },
    { label: 'Nova', href: '/nova', icon: Sparkles },
    { label: 'Organizations & RBAC', href: '/organizations', icon: Building },
    { label: 'Platform Billing', href: '/billing', icon: CreditCard },
    { label: 'System Notifications', href: '/notifications', icon: Bell },
    { label: 'Enterprise Settings', href: '/settings', icon: Settings },
  ];

  const clientHubLinks = [
    { label: 'CRM Dashboard', href: '/clienthub', icon: LayoutDashboard },
    { label: 'Client Directory', href: '/clienthub/clients', icon: Users },
    { label: 'Business Invoices', href: '/clienthub/invoices', icon: FileText },
    { label: 'Task Management', href: '/clienthub/tasks', icon: CheckSquare },
  ];

  const realEstateLinks = [
    { label: 'Portfolio Overview', href: '/real-estate', icon: LayoutDashboard },
    { label: 'Property Listings', href: '/real-estate/properties', icon: Building2 },
    { label: 'Lead CRM & Scoring', href: '/real-estate/leads', icon: Users },
    { label: 'Closing Contracts', href: '/real-estate/contracts', icon: FileText },
  ];

  const schoolLinks = [
    { label: 'Academic Overview', href: '/school', icon: LayoutDashboard },
    { label: 'Student Directory', href: '/school/students', icon: GraduationCap },
    { label: 'Classes & Timetable', href: '/school/classes', icon: Calendar },
    { label: 'Tuition & Fee Records', href: '/school/fees', icon: CreditCard },
  ];

  const greenHubLinks = [
    { label: 'ESG Control Center', href: '/greenhub', icon: LayoutDashboard },
    { label: 'Carbon Emissions', href: '/greenhub/emissions', icon: BarChart3 },
    { label: 'Sustainability Audits', href: '/greenhub/audits', icon: FileText },
    { label: 'Green Initiatives', href: '/greenhub/initiatives', icon: Leaf },
  ];

  // Active navigation set
  let currentLinks = coreLinks;
  let activeProductInfo: { name: string; tag: string; color: string; badge: string } | null = null;

  if (isClientHub) {
    currentLinks = clientHubLinks;
    activeProductInfo = { name: PRODUCTS.clienthub.name, tag: 'Client Operations', color: 'bg-brand-blue-600', badge: 'ClientHub' };
  } else if (isRealEstate) {
    currentLinks = realEstateLinks;
    activeProductInfo = { name: PRODUCTS['real-estate'].name, tag: 'Real Estate Brokerage', color: 'bg-amber-600', badge: 'Real Estate' };
  } else if (isSchool) {
    currentLinks = schoolLinks;
    activeProductInfo = { name: PRODUCTS.school.name, tag: 'Education Management', color: 'bg-purple-600', badge: 'School' };
  } else if (isGreenHub) {
    currentLinks = greenHubLinks;
    activeProductInfo = { name: PRODUCTS.greenhub.name, tag: 'ESG & Decarbonization', color: 'bg-emerald-600', badge: 'GreenHub' };
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-brand-charcoal-950/50 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          'fixed top-0 bottom-0 left-0 z-40 w-64 bg-white dark:bg-brand-charcoal-900 border-r border-brand-charcoal-200/80 dark:border-brand-charcoal-800 flex flex-col transition-transform duration-200 ease-in-out',
          'lg:translate-x-0',
          isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        )}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 border-b border-brand-charcoal-200/80 dark:border-brand-charcoal-800 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-blue-600 to-indigo-600 text-white flex items-center justify-center font-heading font-black text-sm shadow-md group-hover:scale-105 transition-transform">
              C
            </div>
            <div className="flex flex-col">
              <span className="font-heading font-bold text-sm tracking-wider text-brand-charcoal-900 dark:text-white">
                {BRAND.name}
              </span>
              <span className="text-[9px] uppercase font-bold tracking-widest text-brand-blue-600 dark:text-brand-blue-400 -mt-0.5">
                CORE SUITE
              </span>
            </div>
          </Link>

          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-brand-charcoal-400 hover:text-brand-charcoal-700 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Product Context Banner if in a specific Hub */}
        {activeProductInfo ? (
          <div className="p-3 mx-3 mt-3 rounded-xl bg-brand-charcoal-50 dark:bg-brand-charcoal-800/60 border border-brand-charcoal-200/70 dark:border-brand-charcoal-700/60">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-charcoal-400">
                Active Module
              </span>
              <Link
                href="/dashboard"
                className="text-[10px] text-brand-blue-600 dark:text-brand-blue-400 font-semibold hover:underline flex items-center gap-0.5"
              >
                <ArrowLeft className="w-2.5 h-2.5" />
                <span>All Hubs</span>
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <div className={cn('w-2.5 h-2.5 rounded-full shrink-0', activeProductInfo.color)} />
              <p className="text-xs font-bold text-brand-charcoal-900 dark:text-white truncate">
                {activeProductInfo.name}
              </p>
            </div>
          </div>
        ) : null}

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div className="space-y-1">
            <p className="px-3 pb-2 text-[10px] uppercase font-bold tracking-wider text-brand-charcoal-400 dark:text-brand-charcoal-500">
              {activeProductInfo ? `${activeProductInfo.badge} Navigation` : 'Platform Management'}
            </p>

            {currentLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={onCloseMobile}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150',
                    isActive
                      ? 'bg-brand-blue-600 text-white shadow-sm shadow-brand-blue-600/20 font-bold'
                      : 'text-brand-charcoal-600 dark:text-brand-charcoal-300 hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800/80 hover:text-brand-charcoal-900 dark:hover:text-white'
                  )}
                >
                  <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-white' : 'text-brand-charcoal-400 dark:text-brand-charcoal-400')} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Cross-Product Quick Hubs (When in Core View) */}
          {!activeProductInfo && (
            <div className="space-y-1 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800/80">
              <p className="px-3 pb-2 text-[10px] uppercase font-bold tracking-wider text-brand-charcoal-400 dark:text-brand-charcoal-500">
                Product Hubs
              </p>
              {Object.values(PRODUCTS).map((prod) => {
                const prodIcons = {
                  clienthub: <Users className="w-4 h-4 text-blue-500" />,
                  'real-estate': <Building2 className="w-4 h-4 text-amber-500" />,
                  school: <GraduationCap className="w-4 h-4 text-purple-500" />,
                  greenhub: <Leaf className="w-4 h-4 text-emerald-500" />,
                };

                return (
                  <Link
                    key={prod.id}
                    href={prod.href}
                    onClick={onCloseMobile}
                    className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-brand-charcoal-600 dark:text-brand-charcoal-300 hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {prodIcons[prod.id as keyof typeof prodIcons]}
                      <span className="truncate">{prod.shortName}</span>
                    </div>
                    <span className="text-[10px] text-brand-charcoal-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      Open →
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Platform Tag & Motto */}
        <div className="p-3 m-3 rounded-2xl bg-gradient-to-tr from-brand-charcoal-900 to-brand-charcoal-800 text-white text-xs border border-brand-charcoal-700 shadow-md">
          <div className="flex items-center gap-1.5 text-brand-emerald-400 font-semibold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span className="text-[10px] uppercase tracking-wider">Enterprise Ready</span>
          </div>
          <p className="text-[11px] text-brand-charcoal-300 italic leading-snug">
            &quot;{BRAND.motto}&quot;
          </p>
        </div>
      </aside>
    </>
  );
};
