'use client';

/**
 * Codenza Core - Loading Skeleton, Empty State & Error State Components
 * Section 4: Polished loading, empty, and error feedback states.
 */

import React from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

// ==========================================
// SKELETON
// ==========================================
export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'rectangular' | 'circular' | 'text';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  variant = 'rectangular',
  ...props
}) => {
  const variants = {
    rectangular: 'rounded-lg',
    circular: 'rounded-full',
    text: 'rounded h-4 w-full',
  };

  return (
    <div
      aria-hidden="true"
      className={cn(
        'bg-brand-charcoal-200/80 dark:bg-brand-charcoal-800 animate-pulse',
        variants[variant],
        className
      )}
      {...props}
    />
  );
};

// ==========================================
// EMPTY STATE
// ==========================================
export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center p-10 text-center rounded-2xl border-2 border-dashed border-brand-charcoal-200 dark:border-brand-charcoal-800 bg-brand-charcoal-50/50 dark:bg-brand-charcoal-900/40',
        className
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-brand-blue-50 dark:bg-brand-blue-950/60 text-brand-blue-600 dark:text-brand-blue-400 flex items-center justify-center mb-4">
        {icon || <Inbox className="w-6 h-6" />}
      </div>
      <h4 className="font-heading font-semibold text-base text-brand-charcoal-900 dark:text-white">
        {title}
      </h4>
      <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 max-w-sm mt-1 mb-5">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

// ==========================================
// ERROR STATE
// ==========================================
export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message = 'We encountered an error while fetching the requested data. Please try again.',
  onRetry,
  className,
}) => {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20',
        className
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-3">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <h4 className="font-heading font-semibold text-base text-rose-900 dark:text-rose-200">
        {title}
      </h4>
      <p className="text-xs text-rose-700 dark:text-rose-300/80 max-w-sm mt-1 mb-5">
        {message}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" leftIcon={<RefreshCw className="w-3.5 h-3.5" />} onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
};
