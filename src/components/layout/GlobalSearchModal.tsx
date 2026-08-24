'use client';

/**
 * Codenza Core - Global Command Palette / Search Modal (⌘K)
 * Fast spotlight search across clients, properties, students, invoices, and hubs.
 */

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Users, Building2, GraduationCap, Leaf, ArrowRight, Shield, CreditCard, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const searchItems = [
    // ClientHub
    { title: 'Zenith Logistics Ltd', category: 'ClientHub', subtitle: 'Enterprise Client • ₦14.5M Revenue', href: '/clienthub/clients', icon: Users, color: 'text-blue-500' },
    { title: 'AeroWave Telecommunications', category: 'ClientHub', subtitle: 'Premium Client • Q3 Renewal', href: '/clienthub/clients', icon: Users, color: 'text-blue-500' },
    { title: 'Invoice INV-2026-089', category: 'ClientHub', subtitle: 'Paid • ₦3,762,500 NGN', href: '/clienthub/invoices', icon: CreditCard, color: 'text-blue-500' },

    // Real Estate
    { title: 'The Grandview Penthouse & Sky Terrace', category: 'Real Estate', subtitle: '₦650M • Luxury 4-Bed Penthouse', href: '/real-estate/properties', icon: Building2, color: 'text-amber-500' },
    { title: 'Dr. Kunle Adeleke (Lead)', category: 'Real Estate', subtitle: 'AI Score: 94 • High Intent Buyer', href: '/real-estate/leads', icon: Building2, color: 'text-amber-500' },
    { title: 'Silverstone Commercial Tower', category: 'Real Estate', subtitle: 'Lease • ₦35M/year', href: '/real-estate/properties', icon: Building2, color: 'text-amber-500' },

    // School
    { title: 'Tariq Ibrahim (Student)', category: 'School', subtitle: 'SS 2 Gold • Grade 98.2% Attendance', href: '/school/students', icon: GraduationCap, color: 'text-purple-500' },
    { title: 'Amara Eze (Student)', category: 'School', subtitle: 'SS 1 Emerald • Balance Due: ₦600k', href: '/school/students', icon: GraduationCap, color: 'text-purple-500' },

    // GreenHub
    { title: 'Mid-Year Comprehensive GHG Audit', category: 'GreenHub', subtitle: 'Score: 88/100 • Completed', href: '/greenhub/audits', icon: Leaf, color: 'text-emerald-500' },
    { title: 'Solar PV Rooftop Transition Phase 2', category: 'GreenHub', subtitle: '180 tonnes CO2e Target', href: '/greenhub/initiatives', icon: Leaf, color: 'text-emerald-500' },

    // Core
    { title: 'Platform Subscription & Billing', category: 'Codenza Core', subtitle: 'Manage Growth Tier Plan & Quotas', href: '/billing', icon: Shield, color: 'text-brand-blue-500' },
    { title: 'Organization Members & RBAC', category: 'Codenza Core', subtitle: 'Manage Roles, Permissions & Invites', href: '/organizations', icon: Settings, color: 'text-brand-blue-500' },
  ];

  const filtered = query
    ? searchItems.filter(
        (item) =>
          item.title.toLowerCase().includes(query.toLowerCase()) ||
          item.subtitle.toLowerCase().includes(query.toLowerCase()) ||
          item.category.toLowerCase().includes(query.toLowerCase())
      )
    : searchItems.slice(0, 7);

  const handleSelect = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 pt-16 sm:pt-24 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-brand-charcoal-950/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal Card */}
      <div className="relative w-full max-w-2xl bg-white dark:bg-brand-charcoal-900 rounded-2xl shadow-modal border border-brand-charcoal-200 dark:border-brand-charcoal-800 z-10 overflow-hidden transform transition-all duration-200 animate-slide-up">
        {/* Search Input Box */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-brand-charcoal-200 dark:border-brand-charcoal-800">
          <Search className="w-5 h-5 text-brand-charcoal-400" />
          <input
            autoFocus
            type="text"
            placeholder="Search clients, properties, students, ESG logs, or commands..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-brand-charcoal-900 dark:text-white placeholder:text-brand-charcoal-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-brand-charcoal-100 dark:bg-brand-charcoal-800 text-brand-charcoal-500 border border-brand-charcoal-200 dark:border-brand-charcoal-700">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-brand-charcoal-100 dark:divide-brand-charcoal-800/60">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-brand-charcoal-400">
              <p className="text-xs">No records matching &quot;{query}&quot;</p>
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={idx}
                  onClick={() => handleSelect(item.href)}
                  className="w-full flex items-center justify-between p-3 rounded-xl text-left hover:bg-brand-charcoal-50 dark:hover:bg-brand-charcoal-800/80 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-brand-charcoal-100 dark:bg-brand-charcoal-800 flex items-center justify-center shrink-0">
                      <Icon className={cn('w-4 h-4', item.color)} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-brand-charcoal-900 dark:text-white group-hover:text-brand-blue-600 dark:group-hover:text-brand-blue-400 transition-colors truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-brand-charcoal-500 dark:text-brand-charcoal-400 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-charcoal-100 dark:bg-brand-charcoal-800 text-brand-charcoal-600 dark:text-brand-charcoal-300">
                      {item.category}
                    </span>
                    <ArrowRight className="w-4 h-4 text-brand-charcoal-300 group-hover:text-brand-charcoal-600 dark:group-hover:text-white transition-colors" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-brand-charcoal-50 dark:bg-brand-charcoal-950/60 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between text-[11px] text-brand-charcoal-500">
          <span>Navigate with <b>↑</b> <b>↓</b> and select with <b>↵</b></span>
          <span className="font-semibold text-brand-blue-600 dark:text-brand-blue-400">Codenza Core Spotlight</span>
        </div>
      </div>
    </div>
  );
};
