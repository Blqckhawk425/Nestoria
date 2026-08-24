'use client';

/**
 * Codenza Core - StatCard & Metric Trend Component
 * Renders KPIs with trend badges, product accent glows, and accessible labels.
 */

import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from './Card';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  change?: number; // e.g. +14.2% or -5%
  changePeriod?: string; // e.g. "vs last month"
  icon?: React.ReactNode;
  accentColor?: 'blue' | 'emerald' | 'amber' | 'purple' | 'rose';
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  change,
  changePeriod = 'vs last month',
  icon,
  accentColor = 'blue',
  className,
}) => {
  const iconBg = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/80 dark:text-blue-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/80 dark:text-amber-400',
    purple: 'bg-purple-50 text-purple-600 dark:bg-purple-950/80 dark:text-purple-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/80 dark:text-rose-400',
  };

  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const isNeutral = change === 0;

  return (
    <Card hoverEffect className={cn('p-5 flex flex-col justify-between relative overflow-hidden', className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-charcoal-500 dark:text-brand-charcoal-400">
            {title}
          </p>
          <h3 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white mt-1">
            {value}
          </h3>
          {subtitle && (
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {icon && (
          <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', iconBg[accentColor])}>
            {icon}
          </div>
        )}
      </div>

      {change !== undefined && (
        <div className="flex items-center gap-1.5 mt-4 pt-3 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 text-xs">
          {isPositive && (
            <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-semibold gap-0.5">
              <ArrowUpRight className="w-3.5 h-3.5" />
              +{change}%
            </span>
          )}
          {isNegative && (
            <span className="inline-flex items-center text-rose-600 dark:text-rose-400 font-semibold gap-0.5">
              <ArrowDownRight className="w-3.5 h-3.5" />
              {change}%
            </span>
          )}
          {isNeutral && (
            <span className="inline-flex items-center text-brand-charcoal-500 font-medium gap-0.5">
              <Minus className="w-3.5 h-3.5" />
              0%
            </span>
          )}
          <span className="text-brand-charcoal-400 dark:text-brand-charcoal-500">{changePeriod}</span>
        </div>
      )}
    </Card>
  );
};
