import type { Metadata } from 'next';
import { Download, LogOut, Sparkles, Shield, UserRound } from 'lucide-react';
import { Card, Field, Input, PageHeader, Select } from '@/components/ui/primitives';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { buttonClasses } from '@/components/ui/button';
import { requireFamily } from '@/server/session';
import { isMinor } from '@/lib/roles';
import { cookies } from 'next/headers';
import { saveAiPreferencesAction, savePrivacyAction, saveProfileAction } from './actions';
import { DeleteAccount } from './delete-account';

export const metadata: Metadata = { title: 'Settings' };

const CONTEXT_LABELS: Record<string, string> = {
  calendar: 'Calendar events (titles, times, places)', tasks: 'Tasks and chores', goals: 'Family goals',
  meals: 'Meal plans (coming soon)', routines: 'Routines (coming soon)', preferences: 'Stated preferences (coming soon)',
};

export default async function SettingsPage() {
  const ctx = await requireFamily();
  const [{ data: privacy }, { data: ai }] = await Promise.all([
    ctx.supabase.from('privacy_settings').select('*').eq('user_id', ctx.user.id).maybeSingle(),
    ctx.supabase.from('ai_preferences').select('*').eq('family_id', ctx.family.id).eq('user_id', ctx.user.id).maybeSingle(),
  ]);
  const theme = cookies().get('oe_theme')?.value ?? 'system';
  const minor = isMinor(ctx.role);

  return (
    <>
      <PageHeader title="Settings" description="Your profile, privacy and data. You are always in control." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-xl font-semibold"><UserRound className="h-5 w-5 text-gold" aria-hidden />Profile</h2>
          <ActionForm action={saveProfileAction} className="mt-4 space-y-3">
            <Field label="Display name" htmlFor="s-name"><Input id="s-name" name="displayName" defaultValue={ctx.profile.display_name} maxLength={80} required /></Field>
            <Field label="Email" htmlFor="s-email" hint="Used to sign in. Never shown to other families."><Input id="s-email" value={ctx.user.email ?? ''} disabled readOnly /></Field>
            <SubmitButton>Save profile</SubmitButton>
          </ActionForm>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-xl font-semibold"><Shield className="h-5 w-5 text-sage" aria-hidden />Privacy & appearance</h2>
          <ActionForm action={savePrivacyAction} className="mt-4 space-y-3">
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="readReceipts" defaultChecked={privacy?.share_read_receipts ?? true} className="mt-0.5 h-4 w-4 accent-[rgb(var(--primary))]" /><span>Share read receipts with family</span></label>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="typing" defaultChecked={privacy?.share_typing ?? true} className="mt-0.5 h-4 w-4 accent-[rgb(var(--primary))]" /><span>Show when I’m typing</span></label>
            <Field label="Theme" htmlFor="s-theme">
              <Select id="s-theme" name="theme" defaultValue={theme}><option value="system">Match my device</option><option value="light">Light</option><option value="dark">Dark</option></Select>
            </Field>
            <SubmitButton>Save preferences</SubmitButton>
          </ActionForm>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-xl font-semibold"><Sparkles className="h-5 w-5 text-gold" aria-hidden />Eden AI</h2>
          {minor ? (
            <p className="mt-2 text-sm text-muted">Eden is available to adult family members.</p>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted">
                Eden is optional. When you ask it something, only the categories you tick below are sent to our AI provider (Google Gemini),
                and only the minimum needed. Messages, prayers, journals, memories, documents and children’s content are never sent.
                Your family’s content is never used to train AI models.
                {!ctx.settings.ai_enabled && ' A family admin must also allow Eden in Family settings.'}
              </p>
              <ActionForm action={saveAiPreferencesAction} className="mt-4 space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="aiEnabled" defaultChecked={ai?.ai_enabled ?? false} className="h-4 w-4 accent-[rgb(var(--primary))]" />Use Eden</label>
                <fieldset className="space-y-1 rounded-xl border border-line p-3">
                  <legend className="px-1 text-xs text-muted">Eden may use</legend>
                  {Object.entries(CONTEXT_LABELS).map(([id, label]) => (
                    <label key={id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="contexts" value={id} defaultChecked={ai?.allowed_contexts?.includes(id)} className="h-4 w-4 accent-[rgb(var(--primary))]" />{label}</label>
                  ))}
                </fieldset>
                <SubmitButton>Save AI choices</SubmitButton>
              </ActionForm>
            </>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-xl font-semibold"><Download className="h-5 w-5 text-gold" aria-hidden />Your data</h2>
          <p className="mt-1 text-sm text-muted">Download your profile, the messages you sent, your private prayers and the family records you can see, as a JSON file. Free on every plan.</p>
          <a href="/api/account/export" className={buttonClasses('secondary', 'md', 'mt-4')}>Download my data</a>
          <div className="rule-gold my-5" />
          <h3 className="flex items-center gap-2 font-serif text-lg font-semibold"><LogOut className="h-4 w-4" aria-hidden />Sessions</h3>
          <p className="mt-1 text-sm text-muted">Lost a phone? Sign out of Our Eden on every device at once.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <form action="/auth/sign-out" method="post"><button className={buttonClasses('secondary', 'sm')}>Sign out</button></form>
            <form action="/auth/sign-out" method="post"><input type="hidden" name="scope" value="global" /><button className={buttonClasses('danger', 'sm')}>Sign out everywhere</button></form>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="text-xl font-semibold">Delete my account</h2>
          <p className="mt-1 text-sm text-muted">Removes your account and everything you created. If you own a family, transfer ownership or delete that family first.</p>
          <DeleteAccount isOwner={ctx.families.some((f) => f.role === 'owner')} />
        </Card>
      </div>
    </>
  );
}
