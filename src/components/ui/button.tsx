import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'quiet';
export type ButtonSize = 'sm' | 'md' | 'lg';

export const buttonClasses = (variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra?: string) =>
  cn(
    'inline-flex items-center justify-center gap-2 rounded-pill font-medium transition-colors duration-150',
    'disabled:cursor-not-allowed disabled:opacity-55 select-none whitespace-nowrap',
    size === 'sm' && 'h-9 px-3.5 text-sm',
    size === 'md' && 'h-11 px-5 text-[15px]',
    size === 'lg' && 'h-12 px-6 text-base',
    variant === 'primary' && 'bg-primary text-primary-fg hover:bg-primary-hover',
    variant === 'secondary' && 'border border-line bg-surface text-ink hover:border-gold/70 hover:bg-sunken',
    variant === 'ghost' && 'text-ink hover:bg-sunken',
    variant === 'quiet' && 'text-muted hover:text-ink',
    variant === 'danger' && 'border border-danger/40 bg-danger-soft text-danger hover:border-danger',
    extra,
  );

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }
>(function Button({ variant, size, className, type = 'button', ...props }, ref) {
  return <button ref={ref} type={type} className={buttonClasses(variant, size, className)} {...props} />;
});
