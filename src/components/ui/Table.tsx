'use client';

/**
 * Codenza Core - Accessible Table Component Family
 * Responsive, striped, hover effects, sortable headers, empty states.
 */

import React from 'react';
import { cn } from '@/lib/utils';

export const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <div className="w-full overflow-x-auto rounded-xl border border-brand-charcoal-200 dark:border-brand-charcoal-800">
        <table ref={ref} className={cn('w-full text-left border-collapse text-sm', className)} {...props}>
          {children}
        </table>
      </div>
    );
  }
);
Table.displayName = 'Table';

export const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <thead
        ref={ref}
        className={cn('bg-brand-charcoal-50 dark:bg-brand-charcoal-900/90 border-b border-brand-charcoal-200 dark:border-brand-charcoal-800 text-xs font-semibold text-brand-charcoal-500 dark:text-brand-charcoal-400 uppercase tracking-wider', className)}
        {...props}
      >
        {children}
      </thead>
    );
  }
);
TableHeader.displayName = 'TableHeader';

export const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <tbody ref={ref} className={cn('divide-y divide-brand-charcoal-100 dark:divide-brand-charcoal-800/60 bg-white dark:bg-brand-charcoal-900', className)} {...props}>
        {children}
      </tbody>
    );
  }
);
TableBody.displayName = 'TableBody';

export const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <tr
        ref={ref}
        className={cn('transition-colors hover:bg-brand-charcoal-50/70 dark:hover:bg-brand-charcoal-800/50', className)}
        {...props}
      >
        {children}
      </tr>
    );
  }
);
TableRow.displayName = 'TableRow';

export const TableHead = React.forwardRef<HTMLTableCellElement, React.ThHTMLAttributes<HTMLTableCellElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <th ref={ref} className={cn('px-4 py-3.5 text-left font-semibold text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300', className)} {...props}>
        {children}
      </th>
    );
  }
);
TableHead.displayName = 'TableHead';

export const TableCell = React.forwardRef<HTMLTableCellElement, React.TdHTMLAttributes<HTMLTableCellElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <td ref={ref} className={cn('px-4 py-3.5 text-brand-charcoal-800 dark:text-brand-charcoal-200', className)} {...props}>
        {children}
      </td>
    );
  }
);
TableCell.displayName = 'TableCell';
