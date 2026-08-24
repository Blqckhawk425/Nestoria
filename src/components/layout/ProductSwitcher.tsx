'use client';

/**
 * Codenza Core - Product Switcher Launcher
 * Seamless navigation across the 4 Codenza Hubs with brand aesthetics.
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, Users, Building2, GraduationCap, Leaf, Shield, ChevronRight } from 'lucide-react';
import { PRODUCTS } from '@/lib/constants';
import { cn } from '@/lib/utils';

export const ProductSwitcher: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const getCurrentProduct = () => {
    if (pathname?.startsWith('/clienthub')) return PRODUCTS.clienthub;
    if (pathname?.startsWith('/real-estate')) return PRODUCTS['real-estate'];
    if (pathname?.startsWith('/school')) return PRODUCTS.school;
    if (pathname?.startsWith('/greenhub')) return PRODUCTS.greenhub;
    return null;
  };

  const currentProduct = getCurrentProduct();

  const icons = {
    Users: <Users className="w-5 h-5" />,
    Building2: <Building2 className="w-5 h-5" />,
    GraduationCap: <GraduationCap className="w-5 h-5" />,
    Leaf: <Leaf className="w-5 h-5" />,
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Switch Codenza Product Hub"
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-brand-charcoal-200 dark:border-brand-charcoal-800 bg-white/80 dark:bg-brand-charcoal-900/80 hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800 transition-all duration-150 shadow-subtle group"
      >
        <LayoutGrid className="w-4 h-4 text-brand-charcoal-600 dark:text-brand-charcoal-300 group-hover:rotate-45 transition-transform" />
        <span className="text-xs font-semibold text-brand-charcoal-800 dark:text-brand-charcoal-200">
          {currentProduct ? currentProduct.shortName : 'Codenza Core'}
        </span>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-2 w-80 rounded-2xl bg-white dark:bg-brand-charcoal-900 border border-brand-charcoal-200 dark:border-brand-charcoal-800 shadow-modal z-50 p-3 animate-slide-down">
            <div className="px-2 pb-2 mb-2 border-b border-brand-charcoal-100 dark:border-brand-charcoal-800/80 flex items-center justify-between">
              <p className="text-[11px] font-semibold text-brand-charcoal-400 dark:text-brand-charcoal-500 uppercase tracking-wider">
                Codenza Product Ecosystem
              </p>
              <Link
                href="/dashboard"
                onClick={() => setIsOpen(false)}
                className="text-[11px] text-brand-blue-600 dark:text-brand-blue-400 font-semibold hover:underline"
              >
                Core Overview
              </Link>
            </div>

            <div className="space-y-1.5">
              {/* Codenza Core Hub */}
              <Link
                href="/dashboard"
                onClick={() => setIsOpen(false)}
                className={cn(
                  'flex items-center gap-3 p-2.5 rounded-xl transition-colors',
                  pathname === '/dashboard' || pathname === '/organizations' || pathname === '/billing'
                    ? 'bg-brand-blue-50/80 dark:bg-brand-blue-950/60 border border-brand-blue-200/80 dark:border-brand-blue-800/60'
                    : 'hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800/80'
                )}
              >
                <div className="w-8 h-8 rounded-lg bg-brand-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                  <Shield className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-brand-charcoal-900 dark:text-white">Codenza Core</p>
                  <p className="text-[11px] text-brand-charcoal-500 dark:text-brand-charcoal-400 truncate">Central Governance & Multi-Tenancy</p>
                </div>
                <ChevronRight className="w-4 h-4 text-brand-charcoal-400 shrink-0" />
              </Link>

              {/* 4 Product Hubs */}
              {Object.values(PRODUCTS).map((prod) => {
                const isActive = pathname?.startsWith(prod.href);
                return (
                  <Link
                    key={prod.id}
                    href={prod.href}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      'flex items-center gap-3 p-2.5 rounded-xl transition-colors',
                      isActive
                        ? 'bg-brand-charcoal-100 dark:bg-brand-charcoal-800 border border-brand-charcoal-200 dark:border-brand-charcoal-700'
                        : 'hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800/80'
                    )}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm"
                      style={{ backgroundColor: prod.accentHex }}
                    >
                      {icons[prod.iconName as keyof typeof icons]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-brand-charcoal-900 dark:text-white">{prod.name}</p>
                      <p className="text-[11px] text-brand-charcoal-500 dark:text-brand-charcoal-400 truncate">{prod.tagline}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-brand-charcoal-400 shrink-0" />
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
