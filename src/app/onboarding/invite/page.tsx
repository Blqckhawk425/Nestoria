import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/ui/logo';
import { buttonClasses } from '@/components/ui/button';
import { requireFamily } from '@/server/session';
import { InviteForm } from '@/app/(app)/family/invite-form';

export const metadata: Metadata = { title: 'Invite your family' };

export default async function OnboardingInvite() {
  const ctx = await requireFamily();
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-10">
      <Logo />
      <main id="main" className="mt-10 w-full max-w-xl">
        <div className="card animate-rise p-6 sm:p-8">
          <p className="eyebrow">{ctx.family.name} is ready</p>
          <h1 className="mt-2 text-3xl font-semibold">Who lives in your home?</h1>
          <p className="mt-1 text-muted">Invite your spouse, children, parents or a trusted guardian. You can always do this later from the Family page.</p>
          <div className="mt-6"><InviteForm /></div>
          <div className="mt-8 flex justify-end">
            <Link href="/home" className={buttonClasses('primary')}>Enter our home</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
