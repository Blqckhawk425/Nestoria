'use client';

/**
 * Nestora - Property Operations Sidebar (standalone, not Codenza Core)
 * Tenant-isolated navigation: Properties → People → Leases → Maintenance → Finance → Messages → Nova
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
  FileText,
  Sparkles,
  BarChart3,
  Wrench,
  MessageSquare,
  ArrowLeft,
  X,
} from 'lucide-react';
import { BRAND } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

export interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isMobileOpen = false, onCloseMobile }) => {
  const pathname = usePathname();
  const { currentRole } = useAuth();

  // Nestora standalone navigation — no Codenza Core product hubs
  const coreLinks = [
    { label: 'Platform Overview', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Properties', href: '/properties', icon: Building2 },
    { label: 'People', href: '/people', icon: Users },
    { label: 'Leases', href: '/leases', icon: FileText },
    { label: 'Maintenance', href: '/maintenance', icon: Wrench },
    { label: 'Invoices', href: '/invoices', icon: FileText },
    { label: 'Statements', href: '/statements', icon: BarChart3 },
    { label: 'Messages', href: '/messages', icon: MessageSquare },
    { label: 'Nova', href: '/nova', icon: Sparkles },
    { label: 'Organizations & RBAC', href: '/organizations', icon: Building },
    { label: 'Platform Billing', href: '/billing', icon: CreditCard },
    { label: 'System Notifications', href: '/notifications', icon: Bell },
    { label: 'Enterprise Settings', href: '/settings', icon: Settings },
  ];

  const currentLinks = coreLinks;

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
        {/* Brand Header — Nestora standalone */}
        <div className="h-16 px-5 border-b border-brand-charcoal-200/80 dark:border-brand-charcoal-800 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-blue-600 to-indigo-600 text-white flex items-center justify-center font-heading font-black text-sm shadow-md group-hover:scale-105 transition-transform">
              N
            </div>
            <div className="flex flex-col">
              <span className="font-heading font-bold text-sm tracking-wider text-brand-charcoal-900 dark:text-white">
                {BRAND.name}
              </span>
              <span className="text-[9px] uppercase font-bold tracking-widest text-brand-blue-600 dark:text-brand-blue-400 -mt-0.5">
                PROPERTY OPS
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

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div className="space-y-1">
            <p className="px-3 pb-2 text-[10px] uppercase font-bold tracking-wider text-brand-charcoal-400 dark:text-brand-charcoal-500">
              Platform Management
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
