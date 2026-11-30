import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/ui/logo';
import { requireUser, getMyFamilies } from '@/server/session';
import { OnboardingWizard } from './wizard';

export const metadata: Metadata = { title: 'Create your family home' };

export default async function Onboarding() {
  const user = await requireUser();
  const families = await getMyFamilies();
  const name = (user.user_metadata?.display_name as string | undefined)?.split(' ')[0];
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-10">
      <div className="flex w-full max-w-xl items-center justify-between">
        <Logo />
        {families.length > 0 && <Link href="/home" className="text-sm text-muted hover:text-ink">Back to my family</Link>}
      </div>
      <main id="main" className="mt-10 w-full max-w-xl">
        <OnboardingWizard greeting={name ? `Welcome, ${name}` : 'Welcome to Our Eden'} />
        <p className="mt-6 text-center text-sm text-muted">
          Were you invited to an existing family? Open the invitation link from your email.
        </p>
      </main>
    </div>
  );
}
