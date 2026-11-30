import type { Metadata } from 'next';
import { BookOpen, Lock } from 'lucide-react';
import { Badge, Card, PageHeader } from '@/components/ui/primitives';
import { requireFamily } from '@/server/session';
import { enabledTranslations, TRANSLATIONS } from '@/lib/bible/registry';
import { DAILY_VERSES, verseForDate } from '@/lib/bible/verses';
import { addDaysYmd, ymdInZone } from '@/lib/dates';

export const metadata: Metadata = { title: 'Bible' };

export default async function BiblePage() {
  const ctx = await requireFamily();
  const tz = ctx.family.timezone;
  const today = verseForDate(new Date(), tz);
  const enabled = new Set(enabledTranslations().map((t) => t.id));
  const ymd = ymdInZone(new Date(), tz);
  const week = Array.from({ length: 6 }, (_, i) => {
    const d = addDaysYmd(ymd, i + 1);
    return { d, v: verseForDate(new Date(`${d}T12:00:00Z`), 'UTC') };
  });

  return (
    <>
      <PageHeader eyebrow="Our Eden Bible" title="Scripture" description="Read and reflect together. The full reader with reading plans, notes, highlights and family study is being built next." />

      <Card className="p-6 sm:p-8">
        <p className="eyebrow">Today</p>
        <blockquote className="mt-3">
          <p className="font-serif text-[1.9rem] leading-snug sm:text-[2.3rem]">“{today.text}”</p>
          <footer className="mt-3 text-sm font-medium text-cognac">{today.ref} · King James Version</footer>
        </blockquote>
        <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          <div><p className="text-sm font-semibold">Reflect</p><p className="mt-1 text-sm text-muted">{today.reflection}</p></div>
          <div><p className="text-sm font-semibold">Pray</p><p className="mt-1 text-sm text-muted">Lord, let this word take root in our home today. Help us live it with each other. Amen.</p></div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="px-5 pt-5 text-xl font-semibold">This week’s verses</h2>
          <ul className="divide-y divide-line py-2">
            {week.map(({ d, v }) => (
              <li key={d} className="px-5 py-3">
                <p className="text-xs text-muted">{new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`))} · {v.ref}</p>
                <p className="mt-0.5 font-serif text-lg leading-snug">{v.text}</p>
              </li>
            ))}
          </ul>
          <p className="px-5 pb-4 text-xs text-muted">{DAILY_VERSES.length} verses in rotation.</p>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-xl font-semibold"><BookOpen className="h-5 w-5 text-gold" aria-hidden />Translations</h2>
          <p className="mt-1 text-sm text-muted">We only show translations we are licensed to display. Modern translations will switch on as publisher agreements are completed.</p>
          <ul className="mt-4 space-y-2">
            {TRANSLATIONS.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
                <span><span className="font-medium">{t.abbreviation}</span> <span className="text-sm text-muted">{t.name}</span></span>
                {enabled.has(t.id) ? <Badge tone="sage">Available</Badge> : <Badge><Lock className="h-3 w-3" aria-hidden />Licence pending</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
