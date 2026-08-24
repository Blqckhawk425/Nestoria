'use client';

/**
 * Codenza Core - Design System Button Component
 * Section 4 & 5: Accessible, WCAG contrast, multiple brand variants and loading state.
 */

import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'emerald' | 'outline' | 'ghost' | 'danger' | 'link';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] select-none';

    const variants = {
      primary:
        'bg-brand-blue-600 hover:bg-brand-blue-700 text-white shadow-sm hover:shadow focus-visible:ring-brand-blue-500 dark:bg-brand-blue-600 dark:hover:bg-brand-blue-500',
      secondary:
        'bg-brand-charcoal-100 hover:bg-brand-charcoal-200 text-brand-charcoal-800 focus-visible:ring-brand-charcoal-400 dark:bg-brand-charcoal-800 dark:hover:bg-brand-charcoal-700 dark:text-brand-charcoal-100',
      emerald:
        'bg-brand-emerald-600 hover:bg-brand-emerald-700 text-white shadow-sm hover:shadow focus-visible:ring-brand-emerald-500 dark:bg-brand-emerald-600 dark:hover:bg-brand-emerald-500',
      outline:
        'border border-brand-charcoal-300 dark:border-brand-charcoal-700 bg-transparent hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800 text-brand-charcoal-700 dark:text-brand-charcoal-200 focus-visible:ring-brand-blue-500',
      ghost:
        'bg-transparent hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800 text-brand-charcoal-700 dark:text-brand-charcoal-200 focus-visible:ring-brand-charcoal-400',
      danger:
        'bg-rose-600 hover:bg-rose-700 text-white shadow-sm hover:shadow focus-visible:ring-rose-500',
      link: 'text-brand-blue-600 hover:underline dark:text-brand-blue-400 p-0 h-auto font-normal focus-visible:ring-0',
    };

    const sizes = {
      sm: 'text-xs px-2.5 py-1.5 gap-1.5 h-8',
      md: 'text-sm px-4 py-2 gap-2 h-10',
      lg: 'text-base px-5 py-2.5 gap-2.5 h-12 font-semibold',
      icon: 'p-2 h-10 w-10 justify-center',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {!isLoading && leftIcon && <span className="shrink-0">{leftIcon}</span>}
        {children}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
