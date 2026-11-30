import Link from 'next/link';
import type { Metadata } from 'next';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { Field, Input } from '@/components/ui/primitives';
import { signUpAction } from '../actions';

export const metadata: Metadata = { title: 'Create your account' };

export default function SignUp({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <>
      <h1 className="text-3xl font-semibold">Let’s build your home</h1>
      <p className="mt-1 text-muted">Create your account. You’ll name your family next, or join the one that invited you.</p>
      <ActionForm action={signUpAction} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={searchParams.next ?? ''} />
        <Field label="Your name" htmlFor="displayName" hint="How your family will see you.">
          <Input id="displayName" name="displayName" autoComplete="name" required maxLength={80} />
        </Field>
        <Field label="Email" htmlFor="email" hint="If you were invited, use the address the invitation was sent to.">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 10 characters, with letters and a number.">
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} />
        </Field>
        <SubmitButton className="w-full" pendingText="Creating…">Create account</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-xs leading-relaxed text-muted">
        By creating an account you agree to keep your family space respectful. We never sell your data or show ads.
      </p>
      <p className="mt-4 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link className="font-medium text-cognac underline-offset-4 hover:underline" href="/sign-in">Sign in</Link>
      </p>
    </>
  );
}
