'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { buttonClasses, type ButtonVariant, type ButtonSize } from './button';
import { cn } from '@/lib/utils';

export interface ActionState {
  error?: string;
  ok?: boolean;
  message?: string;
  data?: Record<string, string>;
}

/** A form bound to a server action, with pending state and inline feedback. */
export function ActionForm({ action, children, className, resetOnSuccess = false, onSuccess, hideStatus = false }: {
  action: (prev: ActionState, data: FormData) => Promise<ActionState>;
  children: ReactNode | ((state: ActionState) => ReactNode);
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (state: ActionState) => void;
  hideStatus?: boolean;
}) {
  const [state, formAction] = useFormState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <form ref={ref} action={formAction} className={className} noValidate>
      {typeof children === 'function' ? children(state) : children}
      {state.error && <p role="alert" className="mt-3 text-sm text-danger">{state.error}</p>}
      {!hideStatus && state.ok && state.message && <p role="status" className="mt-3 text-sm text-sage-ink">{state.message}</p>}
    </form>
  );
}

export function SubmitButton({ children, pendingText, variant = 'primary', size = 'md', className }: {
  children: ReactNode; pendingText?: string; variant?: ButtonVariant; size?: ButtonSize; className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={cn(buttonClasses(variant, size), className)}>
      {pending ? pendingText ?? 'Saving…' : children}
    </button>
  );
}
