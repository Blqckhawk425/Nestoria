import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/ui/logo';
import { buttonClasses } from '@/components/ui/button';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { supabaseServer } from '@/lib/supabase/server';
import { getUser } from '@/server/session';
import { ROLE_LABELS, type FamilyRole } from '@/lib/roles';
import { acceptInviteAction } from './actions';

export const metadata: Metadata = { title: 'Join your family', referrer: 'no-referrer' };

export default async function InvitePage({ params }: { params: { token: string } }) {
  if (!/^[0-9a-f]{64}$/.test(params.token)) redirect('/');
  const user = await getUser();
  const next = `/invite/${params.token}`;
  if (!user) redirect(`/sign-up?next=${encodeURIComponent(next)}`);

  const { data } = await supabaseServer().rpc('preview_invitation', { p_token: params.token });
  const invite = (data ?? [])[0] as { family_name: string; role: FamilyRole; expired: boolean } | undefined;

  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-10">
      <Logo />
      <main id="main" className="mt-10 w-full max-w-md">
        <div className="card p-6 text-center sm:p-8">
          {!invite ? (
            <>
              <h1 className="text-3xl font-semibold">This invitation isn’t for this account</h1>
              <p className="mt-2 text-muted">You’re signed in as <strong>{user.email}</strong>. Invitations only work for the email address they were sent to.</p>
              <form action="/auth/sign-out" method="post" className="mt-6"><button className={buttonClasses('secondary')}>Sign in with a different account</button></form>
            </>
          ) : invite.expired ? (
            <>
              <h1 className="text-3xl font-semibold">This invitation has expired</h1>
              <p className="mt-2 text-muted">Ask {invite.family_name} for a new invitation link.</p>
              <Link href="/home" className={buttonClasses('secondary', 'md', 'mt-6')}>Go home</Link>
            </>
          ) : (
            <>
              <p className="eyebrow">You’re invited</p>
              <h1 className="mt-2 text-3xl font-semibold">Join {invite.family_name}</h1>
              <p className="mt-2 text-muted">You’ll join as <strong>{ROLE_LABELS[invite.role]}</strong>. Your family will be able to see your name and message you.</p>
              <ActionForm action={acceptInviteAction} className="mt-6">
                <input type="hidden" name="token" value={params.token} />
                <SubmitButton size="lg" className="w-full" pendingText="Joining…">Join our family home</SubmitButton>
              </ActionForm>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
