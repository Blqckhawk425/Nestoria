import Link from 'next/link';
import type { Metadata } from 'next';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { Field, Input } from '@/components/ui/primitives';
import { resetPasswordAction, signInAction } from '../actions';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignIn({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <>
      <h1 className="text-3xl font-semibold">Welcome home</h1>
      <p className="mt-1 text-muted">Sign in to your family’s space.</p>
      <ActionForm action={signInAction} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={searchParams.next ?? ''} />
        <Field label="Email" htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        <SubmitButton className="w-full" pendingText="Signing in…">Sign in</SubmitButton>
      </ActionForm>
      <details className="mt-5 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">Forgot your password?</summary>
        <ActionForm action={resetPasswordAction} className="mt-3 flex gap-2">
          <label htmlFor="reset-email" className="sr-only">Email</label>
          <Input id="reset-email" name="email" type="email" placeholder="you@example.com" />
          <SubmitButton variant="secondary" size="md" pendingText="Sending…">Send link</SubmitButton>
        </ActionForm>
      </details>
      <p className="mt-6 text-center text-sm text-muted">
        New to Our Eden?{' '}
        <Link className="font-medium text-cognac underline-offset-4 hover:underline" href={`/sign-up${searchParams.next ? `?next=${encodeURIComponent(searchParams.next)}` : ''}`}>
          Create an account
        </Link>
      </p>
    </>
  );
}
