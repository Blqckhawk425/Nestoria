'use client';

/**
 * Codenza Core - Accessible Select Component
 */

import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options?: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, helperText, error, options, children, id, ...props }, ref) => {
    const selectId = id || (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={selectId} className="block text-xs font-semibold text-brand-charcoal-700 dark:text-brand-charcoal-200 uppercase tracking-wider">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          aria-invalid={!!error}
          className={cn(
            'w-full h-10 px-3 py-2 text-xs bg-white dark:bg-brand-charcoal-900 border rounded-lg transition-all duration-150',
            'text-brand-charcoal-900 dark:text-white',
            'focus:outline-none focus:ring-2 focus:ring-brand-blue-500 focus:border-transparent',
            'disabled:opacity-50 disabled:bg-brand-charcoal-50 dark:disabled:bg-brand-charcoal-800',
            error
              ? 'border-rose-500 focus:ring-rose-500'
              : 'border-brand-charcoal-300 dark:border-brand-charcoal-700',
            className
          )}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>}
        {helperText && !error && <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400">{helperText}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';
