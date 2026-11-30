import type { Metadata } from 'next';
import Link from 'next/link';
import { HandHeart, Lock, Users, Sparkle } from 'lucide-react';
import { Badge, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { getMembers, requireFamily } from '@/server/session';
import { cn, formatDay } from '@/lib/utils';
import { answerPrayerAction, createPrayerAction, deletePrayerAction } from './actions';

export const metadata: Metadata = { title: 'Prayer' };
const TABS = [{ id: 'family', label: 'Family' }, { id: 'mine', label: 'My journal' }, { id: 'answered', label: 'Answered' }] as const;

export default async function PrayersPage({ searchParams }: { searchParams: { tab?: string } }) {
  const ctx = await requireFamily();
  const tab = TABS.some((t) => t.id === searchParams.tab) ? searchParams.tab! : 'family';
  const [{ data }, members] = await Promise.all([
    // RLS returns: my prayers + family-visible prayers + prayers shared with me. Nothing else.
    ctx.supabase.from('prayers').select('*').eq('family_id', ctx.family.id).order('created_at', { ascending: false }).limit(200),
    getMembers(ctx),
  ]);
  const names = new Map(members.map((m) => [m.user_id, m.display_name]));
  const all = data ?? [];
  const list = tab === 'mine' ? all.filter((p) => p.author_id === ctx.user.id && p.status === 'praying')
    : tab === 'answered' ? all.filter((p) => p.status === 'answered')
    : all.filter((p) => p.visibility !== 'private' && p.status === 'praying');

  return (
    <>
      <PageHeader eyebrow="Pray together" title="Prayer" description="Your journal is private unless you choose to share. Nobody else can read it, including family admins." />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div>
          <nav className="mb-4 flex gap-1 rounded-pill border border-line bg-surface p-1" aria-label="Prayer lists">
            {TABS.map((t) => (
              <Link key={t.id} href={`/prayers?tab=${t.id}`} aria-current={tab === t.id ? 'page' : undefined}
                className={cn('flex-1 rounded-pill px-3 py-2 text-center text-sm font-medium', tab === t.id ? 'bg-primary text-primary-fg' : 'text-muted hover:text-ink')}>{t.label}</Link>
            ))}
          </nav>
          {list.length === 0 ? (
            <Card><EmptyState icon={<HandHeart className="h-8 w-8" />} title={tab === 'answered' ? 'Answered prayers will gather here' : 'Nothing here yet'}>
              {tab === 'family' ? 'Share a prayer request with your family, or keep one in your private journal.' : tab === 'mine' ? 'Write what is on your heart. It stays between you and God.' : 'When a prayer is answered, mark it and remember God’s faithfulness.'}
            </EmptyState></Card>
          ) : (
            <ul className="space-y-3">
              {list.map((p) => (
                <li key={p.id}>
                  <Card className="p-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      {p.visibility === 'private' ? <Badge><Lock className="h-3 w-3" aria-hidden />Private</Badge>
                        : p.visibility === 'shared' ? <Badge tone="rose"><Users className="h-3 w-3" aria-hidden />Shared with {p.shared_with.map((u: string) => names.get(u) ?? 'member').join(', ')}</Badge>
                        : <Badge tone="sage"><Users className="h-3 w-3" aria-hidden />Family</Badge>}
                      {p.topic && <Badge>{p.topic}</Badge>}
                      <span>{p.author_id === ctx.user.id ? 'You' : names.get(p.author_id) ?? 'Family member'} · {formatDay(p.created_at, ctx.family.timezone)}</span>
                    </div>
                    <h2 className="mt-2 text-xl font-semibold">{p.title}</h2>
                    {p.body && <p className="mt-1 whitespace-pre-wrap text-[15px] text-muted">{p.body}</p>}
                    {p.status === 'answered' && (
                      <div className="mt-3 rounded-xl bg-gold/10 p-3 text-sm">
                        <p className="flex items-center gap-1.5 font-medium text-cognac"><Sparkle className="h-4 w-4" aria-hidden />Answered {p.answered_at && formatDay(p.answered_at, ctx.family.timezone)}</p>
                        {p.testimony && <p className="mt-1 whitespace-pre-wrap">{p.testimony}</p>}
                      </div>
                    )}
                    {p.author_id === ctx.user.id && p.status === 'praying' && (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-sm text-cognac">Mark as answered</summary>
                        <ActionForm action={answerPrayerAction} className="mt-2 space-y-2">
                          <input type="hidden" name="id" value={p.id} />
                          <label htmlFor={`t-${p.id}`} className="sr-only">Testimony</label>
                          <Textarea id={`t-${p.id}`} name="testimony" placeholder="How did God answer? (optional)" className="min-h-[64px]" />
                          <SubmitButton size="sm">Give thanks</SubmitButton>
                        </ActionForm>
                      </details>
                    )}
                    {p.author_id === ctx.user.id && (
                      <form action={deletePrayerAction} className="mt-2 text-right"><input type="hidden" name="id" value={p.id} /><button className="text-xs text-muted hover:text-danger">Delete</button></form>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Card className="h-fit p-5">
          <h2 className="text-xl font-semibold">New prayer</h2>
          <ActionForm action={createPrayerAction} resetOnSuccess className="mt-4 space-y-3">
            <Field label="Prayer" htmlFor="p-title"><Input id="p-title" name="title" required maxLength={200} placeholder="Healing for Grandma" /></Field>
            <Field label="Details" htmlFor="p-body"><Textarea id="p-body" name="body" maxLength={8000} /></Field>
            <Field label="Topic" htmlFor="p-topic" hint="e.g. Health, Work, Thanksgiving"><Input id="p-topic" name="topic" maxLength={40} /></Field>
            <Field label="Who can see it" htmlFor="p-vis">
              <Select id="p-vis" name="visibility" defaultValue="private">
                <option value="private">Only me (private journal)</option>
                <option value="family">My whole family</option>
                <option value="shared">Selected people</option>
              </Select>
            </Field>
            <fieldset className="rounded-xl border border-line p-3">
              <legend className="px-1 text-xs text-muted">If “Selected people”</legend>
              {members.filter((m) => m.user_id !== ctx.user.id).map((m) => (
                <label key={m.user_id} className="flex items-center gap-2 py-0.5 text-sm"><input type="checkbox" name="sharedWith" value={m.user_id} className="h-4 w-4 accent-[rgb(var(--primary))]" />{m.display_name}</label>
              ))}
            </fieldset>
            <SubmitButton className="w-full">Save prayer</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
