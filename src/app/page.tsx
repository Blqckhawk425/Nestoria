import Link from 'next/link';
import { BookOpen, CalendarHeart, HandHeart, Lock, MessageCircleHeart, Sprout, ShieldCheck, Sparkles } from 'lucide-react';
import { Logo } from '@/components/ui/logo';
import { buttonClasses } from '@/components/ui/button';

const PILLARS = [
  { icon: MessageCircleHeart, title: 'Family-only conversations', body: 'Message your spouse, your children and your parents in a space no stranger can enter. Children can always reach a parent, and the help button is one tap away.' },
  { icon: CalendarHeart, title: 'Plan life together', body: 'One calendar for Sunday service, school runs, date nights and grandparents’ visits. Suggest weekend ideas, vote, then make it the plan.' },
  { icon: BookOpen, title: 'Scripture at the centre', body: 'A verse for each day, with a Bible reader, reading plans and family study arriving next. Licensed translations only, never scraped.' },
  { icon: HandHeart, title: 'Pray with intention', body: 'A private prayer journal that stays yours, and family prayers you choose to share. Celebrate answered prayers together, and no streaks to keep.' },
  { icon: Sprout, title: 'Grow on purpose', body: 'Write your family vision and values. Set goals as a couple or a household, and share the chores fairly, without shame or scoreboards.' },
  { icon: Sparkles, title: 'Eden, when you want it', body: 'An optional assistant for planning and ideas. It is off until you turn it on, and it only sees what you allow. It never sees your messages or prayers.' },
];

const PROMISES = [
  'Each family is sealed off from every other family by database-level rules, and we test that on every change.',
  'Prayers are private unless you share them. Even your family’s admins cannot read a private prayer.',
  'Your photos and files are stored privately and shared only through short-lived links.',
  'AI is opt-in. We never send your messages, prayers or children’s content to an AI provider, and we never use family content to train models.',
  'No ads, no public profiles, no selling your data.',
];

export default function Landing() {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-8">
        <Logo />
        <nav className="flex shrink-0 items-center gap-1 sm:gap-2" aria-label="Account">
          <Link href="/sign-in" className={buttonClasses('ghost', 'sm')}>Sign in</Link>
          <Link href="/sign-up" className={buttonClasses('primary', 'sm')}>Create your home</Link>
        </nav>
      </header>

      <main id="main">
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-[520px] max-w-5xl rounded-b-[50%] bg-gradient-to-b from-sunken to-transparent" />
          <div className="relative mx-auto max-w-4xl px-5 pb-20 pt-14 text-center sm:px-8 sm:pt-24">
            <p className="eyebrow animate-rise">A home for every family</p>
            <h1 className="mt-5 animate-rise text-[2.9rem] font-semibold leading-[1.05] sm:text-[4.4rem]">
              Rooted in faith.<br />
              <span className="italic text-cognac">Growing in love.</span><br />
              Built for generations.
            </h1>
            <div className="rule-gold mx-auto mt-8 w-40" />
            <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-muted">
              Our Eden is a private digital home where your family talks, prays, plans and grows together.
              It is not a social network, it is not public, and it is not built to keep you scrolling.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/sign-up" className={buttonClasses('primary', 'lg')}>Create your family home</Link>
              <Link href="/sign-in" className={buttonClasses('secondary', 'lg')}>I’ve been invited</Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="pillars" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
          <h2 id="pillars" className="sr-only">What your family home includes</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map(({ icon: Icon, title, body }) => (
              <article key={title} className="card p-6">
                <Icon className="h-6 w-6 text-gold" aria-hidden />
                <h3 className="mt-4 text-2xl font-semibold">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="privacy" className="border-y border-line bg-sunken/60">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <ShieldCheck className="h-8 w-8 text-sage" aria-hidden />
              <h2 id="privacy" className="mt-4 text-4xl font-semibold">Privacy you can trust</h2>
              <p className="mt-3 text-muted">
                Your family’s life is not our product. These are commitments we build into the system and test, not slogans.
              </p>
            </div>
            <ul className="space-y-4">
              {PROMISES.map((p) => (
                <li key={p} className="flex gap-3">
                  <Lock className="mt-1 h-4 w-4 shrink-0 text-gold" aria-hidden />
                  <span className="text-[15px] leading-relaxed">{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-10 text-sm text-muted sm:flex-row sm:px-8">
        <Logo className="scale-90" />
        <p>Our Eden. A home for every family.</p>
      </footer>
    </div>
  );
}
