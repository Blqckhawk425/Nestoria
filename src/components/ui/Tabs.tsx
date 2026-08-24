'use client';

/**
 * Codenza Core - Accessible Tabs Component
 */

import React from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
  variant?: 'underline' | 'pills' | 'segmented';
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  className,
  variant = 'underline',
}) => {
  if (variant === 'segmented') {
    return (
      <div className={cn('inline-flex p-1 bg-brand-charcoal-100 dark:bg-brand-charcoal-800/80 rounded-xl gap-1', className)}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={cn(
                'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150',
                isActive
                  ? 'bg-white dark:bg-brand-charcoal-900 text-brand-charcoal-900 dark:text-white shadow-sm'
                  : 'text-brand-charcoal-600 dark:text-brand-charcoal-400 hover:text-brand-charcoal-900 dark:hover:text-white'
              )}
            >
              {tab.icon && <span className="shrink-0">{tab.icon}</span>}
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={cn(
                    'px-1.5 py-0.2 rounded-full text-[10px]',
                    isActive
                      ? 'bg-brand-blue-50 text-brand-blue-700 dark:bg-brand-blue-950 dark:text-brand-blue-300'
                      : 'bg-brand-charcoal-200 dark:bg-brand-charcoal-700 text-brand-charcoal-700 dark:text-brand-charcoal-300'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn('border-b border-brand-charcoal-200 dark:border-brand-charcoal-800 flex items-center gap-4 overflow-x-auto', className)}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors whitespace-nowrap -mb-px',
              isActive
                ? 'border-brand-blue-600 text-brand-blue-600 dark:border-brand-blue-400 dark:text-brand-blue-400 font-semibold'
                : 'border-transparent text-brand-charcoal-500 hover:text-brand-charcoal-900 dark:text-brand-charcoal-400 dark:hover:text-white'
            )}
          >
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            {tab.label}
            {tab.count !== undefined && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-brand-charcoal-100 dark:bg-brand-charcoal-800 text-brand-charcoal-600 dark:text-brand-charcoal-300">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
