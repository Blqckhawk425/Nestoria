'use client';

/**
 * Codenza Core - Design System Badge Component
 * Section 4: Brand colors, product tags, status indicators, and subtle pill variations.
 */

import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'primary'
    | 'emerald'
    | 'amber'
    | 'purple'
    | 'rose'
    | 'gray'
    | 'outline'
    | 'clienthub'
    | 'real-estate'
    | 'school'
    | 'greenhub';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'primary',
  size = 'md',
  dot = false,
  children,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center font-medium rounded-full border transition-colors select-none';

  const variants = {
    primary:
      'bg-brand-blue-50 text-brand-blue-700 border-brand-blue-200 dark:bg-brand-blue-950/60 dark:text-brand-blue-300 dark:border-brand-blue-800/60',
    emerald:
      'bg-brand-emerald-50 text-brand-emerald-700 border-brand-emerald-200 dark:bg-brand-emerald-950/60 dark:text-brand-emerald-300 dark:border-brand-emerald-800/60',
    amber:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    purple:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/60',
    rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
    gray: 'bg-brand-charcoal-100 text-brand-charcoal-700 border-brand-charcoal-200 dark:bg-brand-charcoal-800 dark:text-brand-charcoal-300 dark:border-brand-charcoal-700',
    outline:
      'bg-transparent text-brand-charcoal-700 border-brand-charcoal-300 dark:text-brand-charcoal-300 dark:border-brand-charcoal-700',
    clienthub:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-800',
    'real-estate':
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800',
    school:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-800',
    greenhub:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800',
  };

  const sizes = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  };

  const dotColors = {
    primary: 'bg-brand-blue-500',
    emerald: 'bg-brand-emerald-500',
    amber: 'bg-amber-500',
    purple: 'bg-purple-500',
    rose: 'bg-rose-500',
    gray: 'bg-brand-charcoal-400',
    outline: 'bg-brand-charcoal-400',
    clienthub: 'bg-blue-500',
    'real-estate': 'bg-amber-500',
    school: 'bg-purple-500',
    greenhub: 'bg-emerald-500',
  };

  return (
    <span className={cn(baseStyles, variants[variant], sizes[size], className)} {...props}>
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0 animate-pulse', dotColors[variant])} />}
      {children}
    </span>
  );
};
