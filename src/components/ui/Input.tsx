'use client';

/**
 * Codenza Core - Form Input Components (Input, Select, Textarea)
 * Accessible, WCAG compliant with explicit labels and error states.
 */

import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';

// ==========================================
// INPUT
// ==========================================
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, helperText, error, leftIcon, rightIcon, id, disabled, ...props }, ref) => {
    const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-semibold text-brand-charcoal-700 dark:text-brand-charcoal-200 uppercase tracking-wider">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3 text-brand-charcoal-400 dark:text-brand-charcoal-500 pointer-events-none">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={!!error}
            aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
            className={cn(
              'w-full h-10 px-3 py-2 text-sm bg-white dark:bg-brand-charcoal-900 border rounded-lg transition-all duration-150',
              'text-brand-charcoal-900 dark:text-white placeholder:text-brand-charcoal-400 dark:placeholder:text-brand-charcoal-500',
              'focus:outline-none focus:ring-2 focus:ring-brand-blue-500 focus:border-transparent',
              'disabled:opacity-50 disabled:bg-brand-charcoal-50 dark:disabled:bg-brand-charcoal-800 disabled:cursor-not-allowed',
              error
                ? 'border-rose-500 focus:ring-rose-500'
                : 'border-brand-charcoal-300 dark:border-brand-charcoal-700 hover:border-brand-charcoal-400 dark:hover:border-brand-charcoal-600',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              className
            )}
            {...props}
          />
          {rightIcon && !error && (
            <div className="absolute right-3 text-brand-charcoal-400 dark:text-brand-charcoal-500 pointer-events-none">
              {rightIcon}
            </div>
          )}
          {error && (
            <div className="absolute right-3 text-rose-500 pointer-events-none">
              <AlertCircle className="w-4 h-4" />
            </div>
          )}
        </div>
        {error ? (
          <p id={`${inputId}-error`} className="text-xs text-rose-600 dark:text-rose-400 font-medium">
            {error}
          </p>
        ) : helperText ? (
          <p id={`${inputId}-helper`} className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = 'Input';

// ==========================================
// SELECT
// ==========================================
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
            'w-full h-10 px-3 py-2 text-sm bg-white dark:bg-brand-charcoal-900 border rounded-lg transition-all duration-150',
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

// ==========================================
// TEXTAREA
// ==========================================
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, helperText, error, id, ...props }, ref) => {
    const textareaId = id || (label ? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={textareaId} className="block text-xs font-semibold text-brand-charcoal-700 dark:text-brand-charcoal-200 uppercase tracking-wider">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          aria-invalid={!!error}
          className={cn(
            'w-full min-h-[90px] px-3 py-2 text-sm bg-white dark:bg-brand-charcoal-900 border rounded-lg transition-all duration-150',
            'text-brand-charcoal-900 dark:text-white placeholder:text-brand-charcoal-400 dark:placeholder:text-brand-charcoal-500',
            'focus:outline-none focus:ring-2 focus:ring-brand-blue-500 focus:border-transparent',
            'disabled:opacity-50 disabled:bg-brand-charcoal-50 dark:disabled:bg-brand-charcoal-800',
            error
              ? 'border-rose-500 focus:ring-rose-500'
              : 'border-brand-charcoal-300 dark:border-brand-charcoal-700 hover:border-brand-charcoal-400 dark:hover:border-brand-charcoal-600',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>}
        {helperText && !error && <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400">{helperText}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
