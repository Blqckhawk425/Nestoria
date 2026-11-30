import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckSquare, HandHeart, Settings, Target, ShieldCheck } from 'lucide-react';
import { Avatar, Badge, Card, Field, Input, Notice, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { getMembers, requireFamily } from '@/server/session';
import { FAMILY_ROLES, isAdmin, ROLE_LABELS } from '@/lib/roles';
import { LIFECYCLE_STAGES, MODULES } from '@/lib/constants';
import { formatDay } from '@/lib/utils';
import { InviteForm } from './invite-form';
import { changeRoleAction, deleteFamilyAction, removeMemberAction, revokeInviteAction, saveFamilyAction, saveSafetyAction } from './actions';

export const metadata: Metadata = { title: 'Family' };

const SHORTCUTS = [
  { href: '/tasks', label: 'Tasks', icon: CheckSquare, module: 'tasks' },
  { href: '/goals', label: 'Goals', icon: Target, module: 'goals' },
  { href: '/prayers', label: 'Prayer', icon: HandHeart, module: 'prayer' },
  { href: '/settings', label: 'My settings', icon: Settings, module: null },
];

export default async function FamilyPage({ searchParams }: { searchParams: { error?: string } }) {
  const ctx = await requireFamily();
  const admin = isAdmin(ctx.role);
  const [members, { data: invites }, { data: sub }] = await Promise.all([
    getMembers(ctx),
    admin
      ? ctx.supabase.from('family_invitations').select('id, email, role, relationship_label, expires_at')
          .eq('family_id', ctx.family.id).is('accepted_at', null).is('revoked_at', null).gt('expires_at', new Date().toISOString())
      : Promise.resolve({ data: [] as any[] }),
    ctx.supabase.from('family_subscriptions').select('plan_id, status').eq('family_id', ctx.family.id).single(),
  ]);
  const order = (r: string) => FAMILY_ROLES.indexOf(r as any);

  return (
    <>
      <PageHeader eyebrow={sub ? `${sub.plan_id === 'plus' ? 'Eden Plus' : 'Eden Free'} plan` : undefined} title={ctx.family.name} description="The people who share your home, and how your space is set up." />
      {searchParams.error && <div className="mb-4"><Notice tone="error">{searchParams.error}</Notice></div>}

      <nav aria-label="Family spaces" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:hidden">
        {SHORTCUTS.filter((s) => !s.module || ctx.settings.enabled_modules.includes(s.module)).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="card flex items-center gap-2 px-4 py-3 text-sm font-medium"><Icon className="h-4 w-4 text-gold" aria-hidden />{label}</Link>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="px-5 pt-5 text-xl font-semibold">Members <span className="text-base font-normal text-muted">({members.length})</span></h2>
          <ul className="divide-y divide-line py-2">
            {members.sort((a, b) => order(a.role) - order(b.role)).map((m) => (
              <li key={m.user_id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <Avatar name={m.display_name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{m.display_name}{m.user_id === ctx.user.id && <span className="text-muted"> (you)</span>}</p>
                  <p className="text-xs text-muted">{m.relationship_label ? `${m.relationship_label} · ` : ''}{ROLE_LABELS[m.role]}</p>
                </div>
                {admin && m.role !== 'owner' && m.user_id !== ctx.user.id ? (
                  <div className="flex items-center gap-2">
                    <form action={changeRoleAction} className="flex items-center gap-1">
                      <input type="hidden" name="userId" value={m.user_id} />
                      <label htmlFor={`r-${m.user_id}`} className="sr-only">Role for {m.display_name}</label>
                      <select id={`r-${m.user_id}`} name="role" defaultValue={m.role} className="field h-9 w-auto py-1 text-sm">
                        {FAMILY_ROLES.filter((r) => r !== 'owner').map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </select>
                      <button className="rounded-pill border border-line px-2.5 py-1 text-xs hover:border-gold">Save</button>
                    </form>
                    <form action={removeMemberAction}>
                      <input type="hidden" name="userId" value={m.user_id} />
                      <button className="text-xs text-muted hover:text-danger">Remove</button>
                    </form>
                  </div>
                ) : <Badge tone={m.role === 'owner' ? 'gold' : 'neutral'}>{ROLE_LABELS[m.role]}</Badge>}
              </li>
            ))}
          </ul>
        </Card>

        {admin ? (
          <Card className="p-5">
            <h2 className="text-xl font-semibold">Invite family</h2>
            <p className="mt-1 text-sm text-muted">Only people you invite can ever join. Nobody can find your family by searching.</p>
            <div className="mt-4"><InviteForm /></div>
            {(invites ?? []).length > 0 && (
              <div className="mt-6">
                <p className="eyebrow">Pending</p>
                <ul className="mt-2 space-y-2">
                  {(invites ?? []).map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0 truncate">{i.email} <span className="text-muted">· {ROLE_LABELS[i.role as keyof typeof ROLE_LABELS]} · expires {formatDay(i.expires_at, ctx.family.timezone)}</span></span>
                      <form action={revokeInviteAction}><input type="hidden" name="id" value={i.id} /><button className="text-xs text-muted hover:text-danger">Revoke</button></form>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        ) : (
          <Card className="p-5"><h2 className="text-xl font-semibold">Inviting family</h2><p className="mt-1 text-sm text-muted">Ask a parent in your family to send an invitation.</p></Card>
        )}

        {admin && (
          <Card className="p-5">
            <h2 className="text-xl font-semibold">Family details</h2>
            <ActionForm action={saveFamilyAction} className="mt-4 space-y-3">
              <Field label="Family name" htmlFor="f-name"><Input id="f-name" name="name" defaultValue={ctx.family.name} maxLength={80} required /></Field>
              <Field label="Season of life" htmlFor="f-stage">
                <Select id="f-stage" name="stage" defaultValue={ctx.family.lifecycle_stage ?? ''}>
                  <option value="">Prefer not to say</option>
                  {LIFECYCLE_STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </Select>
              </Field>
              <Field label="Time zone" htmlFor="f-tz" hint="IANA name, e.g. Europe/London or Africa/Lagos"><Input id="f-tz" name="timezone" defaultValue={ctx.family.timezone} maxLength={64} /></Field>
              <SubmitButton>Save details</SubmitButton>
            </ActionForm>
          </Card>
        )}

        {admin && (
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-xl font-semibold"><ShieldCheck className="h-5 w-5 text-sage" aria-hidden />Spaces & safety</h2>
            <ActionForm action={saveSafetyAction} className="mt-4 space-y-4">
              <fieldset>
                <legend className="text-sm font-medium">Spaces</legend>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {MODULES.map((m) => (
                    <label key={m.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="modules" value={m.id} defaultChecked={ctx.settings.enabled_modules.includes(m.id)} className="h-4 w-4 accent-[rgb(var(--primary))]" />{m.label}</label>
                  ))}
                </div>
              </fieldset>
              <Field label="Who can start private chats with children and teens" htmlFor="s-policy" hint="Children can always reach parents and guardians, whatever you choose.">
                <Select id="s-policy" name="policy" defaultValue={ctx.settings.minor_contact_policy}>
                  <option value="trusted_adults_only">Only parents and guardians</option>
                  <option value="trusted_adults_and_minors">Parents, guardians and siblings</option>
                  <option value="whole_family">Anyone in the family</option>
                </Select>
              </Field>
              <Field label="Help prompts children can send" htmlFor="s-prompts" hint="One per line, up to 12. Keep them short and simple.">
                <Textarea id="s-prompts" name="prompts" defaultValue={ctx.settings.help_prompts.join('\n')} className="min-h-[140px]" />
              </Field>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="aiEnabled" defaultChecked={ctx.settings.ai_enabled} className="mt-0.5 h-4 w-4 accent-[rgb(var(--primary))]" />
                <span>Allow adult members to use Eden (AI). Each adult must also opt in personally. Eden is never available to children or teens.</span>
              </label>
              <SubmitButton>Save settings</SubmitButton>
            </ActionForm>
          </Card>
        )}

        <Card className="p-5 lg:col-span-2">
          <h2 className="text-xl font-semibold">Leaving or closing</h2>
          {ctx.role === 'owner' ? (
            <>
              <p className="mt-1 text-sm text-muted">Deleting the family permanently removes every message, event, task, goal, prayer and file in it for all members. This cannot be undone. Ask members to export their data first.</p>
              <ActionForm action={deleteFamilyAction} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                <Field label={`Type "${ctx.family.name}" to confirm`} htmlFor="del-confirm" className="flex-1"><Input id="del-confirm" name="confirm" autoComplete="off" /></Field>
                <SubmitButton variant="danger" pendingText="Deleting…">Delete family forever</SubmitButton>
              </ActionForm>
            </>
          ) : (
            <form action={removeMemberAction} className="mt-3 flex items-center justify-between gap-3">
              <p className="text-sm text-muted">Leaving removes your access to this family immediately.</p>
              <input type="hidden" name="userId" value={ctx.user.id} />
              <button className="rounded-pill border border-danger/40 bg-danger-soft px-4 py-2 text-sm text-danger">Leave family</button>
            </form>
          )}
        </Card>
      </div>
    </>
  );
}
