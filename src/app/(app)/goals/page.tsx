import type { Metadata } from 'next';
import { Target, Check } from 'lucide-react';
import { Badge, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { requireFamily } from '@/server/session';
import { isAdmin } from '@/lib/roles';
import { cn, formatDay } from '@/lib/utils';
import { archiveGoalAction, createGoalAction, saveVisionAction, toggleMilestoneAction, updateGoalProgressAction } from './actions';

export const metadata: Metadata = { title: 'Goals & vision' };
const HORIZON = { weekly: 'This week', monthly: 'This month', annual: 'This year', long_term: 'Long term' } as const;
const SCOPE = { family: 'Family', couple: 'Couple', individual: 'Personal' } as const;

export default async function GoalsPage() {
  const ctx = await requireFamily();
  const [{ data: goals }, { data: milestones }, { data: vision }] = await Promise.all([
    ctx.supabase.from('goals').select('*').eq('family_id', ctx.family.id).neq('status', 'archived').order('created_at', { ascending: false }),
    ctx.supabase.from('goal_milestones').select('*').eq('family_id', ctx.family.id).order('sort_order'),
    ctx.supabase.from('family_vision').select('*').eq('family_id', ctx.family.id).single(),
  ]);
  const admin = isAdmin(ctx.role);
  const hasVision = vision && (vision.vision || vision.mission || vision.core_values?.length || vision.scriptures?.length);

  return (
    <>
      <PageHeader eyebrow="Grow on purpose" title="Goals & vision" description="Write down who you want to be as a family, then take small steps together." />

      <Card className="mb-6 p-5 sm:p-6">
        <p className="eyebrow">Our family vision</p>
        {hasVision ? (
          <div className="mt-3 grid gap-5 md:grid-cols-2">
            {vision.vision && <div><h2 className="text-lg font-semibold">Vision</h2><p className="mt-1 whitespace-pre-wrap text-muted">{vision.vision}</p></div>}
            {vision.mission && <div><h2 className="text-lg font-semibold">Mission</h2><p className="mt-1 whitespace-pre-wrap text-muted">{vision.mission}</p></div>}
            {!!vision.core_values?.length && <div><h2 className="text-lg font-semibold">Core values</h2><div className="mt-2 flex flex-wrap gap-2">{vision.core_values.map((v: string) => <Badge key={v} tone="gold">{v}</Badge>)}</div></div>}
            {!!vision.scriptures?.length && <div><h2 className="text-lg font-semibold">Foundational scriptures</h2><ul className="mt-1 space-y-1 font-serif text-lg italic">{vision.scriptures.map((s: string) => <li key={s}>{s}</li>)}</ul></div>}
            {!!vision.commitments?.length && <div className="md:col-span-2"><h2 className="text-lg font-semibold">Our commitments</h2><ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted">{vision.commitments.map((s: string) => <li key={s}>{s}</li>)}</ul></div>}
          </div>
        ) : <p className="mt-2 text-muted">{admin ? 'Your family vision is still to be written. Start with a sentence about the home you are building together.' : 'Your parents have not written the family vision yet.'}</p>}
        {admin && (
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-cognac">{hasVision ? 'Edit vision' : 'Write our vision'}</summary>
            <ActionForm action={saveVisionAction} className="mt-4 grid gap-3 md:grid-cols-2">
              <Field label="Vision" htmlFor="v-vision"><Textarea id="v-vision" name="vision" defaultValue={vision?.vision ?? ''} maxLength={2000} /></Field>
              <Field label="Mission" htmlFor="v-mission"><Textarea id="v-mission" name="mission" defaultValue={vision?.mission ?? ''} maxLength={2000} /></Field>
              <Field label="Core values" htmlFor="v-values" hint="One per line"><Textarea id="v-values" name="values" defaultValue={(vision?.core_values ?? []).join('\n')} /></Field>
              <Field label="Scriptures" htmlFor="v-scr" hint="One per line, e.g. Joshua 24:15"><Textarea id="v-scr" name="scriptures" defaultValue={(vision?.scriptures ?? []).join('\n')} /></Field>
              <Field label="Commitments" htmlFor="v-com" hint="One per line" className="md:col-span-2"><Textarea id="v-com" name="commitments" defaultValue={(vision?.commitments ?? []).join('\n')} /></Field>
              <div className="md:col-span-2"><SubmitButton>Save vision</SubmitButton></div>
            </ActionForm>
          </details>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {(goals ?? []).length === 0 && <Card><EmptyState icon={<Target className="h-8 w-8" />} title="No goals yet">Read the Bible together, save for a home, plan a holiday. Big or small, write it down.</EmptyState></Card>}
          {(goals ?? []).map((g) => {
            const ms = (milestones ?? []).filter((m) => m.goal_id === g.id);
            return (
              <Card key={g.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap gap-1.5"><Badge tone="sage">{SCOPE[g.scope as keyof typeof SCOPE]}</Badge><Badge>{HORIZON[g.horizon as keyof typeof HORIZON]}</Badge>{g.visibility === 'private' && <Badge>Private</Badge>}{g.status === 'achieved' && <Badge tone="gold">Achieved 🎉</Badge>}</div>
                    <h2 className="mt-2 text-xl font-semibold">{g.title}</h2>
                    {g.description && <p className="mt-1 text-sm text-muted">{g.description}</p>}
                    {g.target_date && <p className="mt-1 text-xs text-muted">Target: {formatDay(g.target_date + 'T12:00:00Z', 'UTC', { year: 'numeric' })}</p>}
                  </div>
                  <form action={archiveGoalAction}><input type="hidden" name="id" value={g.id} /><button className="text-xs text-muted hover:text-ink">Archive</button></form>
                </div>
                <div className="mt-4">
                  <div className="h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuenow={g.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}>
                    <div className="h-full rounded-full bg-gradient-to-r from-sage to-gold" style={{ width: `${g.progress}%` }} />
                  </div>
                  <form action={updateGoalProgressAction} className="mt-2 flex items-center gap-2">
                    <input type="hidden" name="id" value={g.id} />
                    <label htmlFor={`p-${g.id}`} className="text-xs text-muted">Progress</label>
                    <input id={`p-${g.id}`} name="progress" type="number" min={0} max={100} step={5} defaultValue={g.progress} className="field h-8 w-20 py-1 text-sm" />
                    <span className="text-xs text-muted">%</span>
                    <button className="rounded-pill border border-line px-3 py-1 text-xs hover:border-gold">Update</button>
                  </form>
                </div>
                {ms.length > 0 && (
                  <ul className="mt-4 space-y-1.5">
                    {ms.map((m) => (
                      <li key={m.id}>
                        <form action={toggleMilestoneAction} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={m.id} /><input type="hidden" name="done" value={String(!m.done)} />
                          <button aria-label={m.done ? `Mark ${m.title} not done` : `Mark ${m.title} done`} className={cn('flex h-5 w-5 items-center justify-center rounded-full border-2', m.done ? 'border-sage bg-sage text-white' : 'border-line')}>{m.done && <Check className="h-3 w-3" />}</button>
                          <span className={cn('text-sm', m.done && 'text-muted line-through')}>{m.title}</span>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
        <Card className="h-fit p-5">
          <h2 className="text-xl font-semibold">New goal</h2>
          <ActionForm action={createGoalAction} resetOnSuccess className="mt-4 space-y-3">
            <Field label="Goal" htmlFor="g-title"><Input id="g-title" name="title" required maxLength={200} placeholder="Read through the Gospels together" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="For" htmlFor="g-scope"><Select id="g-scope" name="scope" defaultValue="family"><option value="family">Family</option><option value="couple">Couple</option><option value="individual">Me</option></Select></Field>
              <Field label="When" htmlFor="g-hor"><Select id="g-hor" name="horizon" defaultValue="monthly"><option value="weekly">This week</option><option value="monthly">This month</option><option value="annual">This year</option><option value="long_term">Long term</option></Select></Field>
            </div>
            <Field label="Target date" htmlFor="g-date"><Input id="g-date" name="targetDate" type="date" /></Field>
            <Field label="Why it matters" htmlFor="g-desc"><Textarea id="g-desc" name="description" maxLength={4000} className="min-h-[72px]" /></Field>
            <Field label="Milestones" htmlFor="g-ms" hint="One per line (optional)"><Textarea id="g-ms" name="milestones" className="min-h-[72px]" /></Field>
            <Field label="Who can see it" htmlFor="g-vis"><Select id="g-vis" name="visibility" defaultValue="family"><option value="family">The whole family</option><option value="private">Only me</option></Select></Field>
            <SubmitButton className="w-full">Create goal</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
