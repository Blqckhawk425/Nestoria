import Link from 'next/link';
import { Bell, LifeBuoy } from 'lucide-react';
import { Logo } from '@/components/ui/logo';
import { Avatar } from '@/components/ui/primitives';
import { BottomNav, SideNav } from '@/components/app/nav-links';
import { requireFamily } from '@/server/session';
import { isMinor, ROLE_LABELS } from '@/lib/roles';
import { switchFamilyAction } from './actions';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireFamily();
  const [{ count: unread }, { count: unreadChat }] = await Promise.all([
    ctx.supabase.from('notifications').select('id', { count: 'exact', head: true })
      .eq('family_id', ctx.family.id).eq('user_id', ctx.user.id).is('read_at', null),
    ctx.supabase.from('notifications').select('id', { count: 'exact', head: true })
      .eq('family_id', ctx.family.id).eq('user_id', ctx.user.id).in('kind', ['message', 'help']).is('read_at', null),
  ]);
  const modules = ctx.settings.enabled_modules;
  const minor = isMinor(ctx.role);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface/60 px-4 py-6 lg:flex" aria-label="Main">
        <Link href="/home" className="px-2"><Logo /></Link>
        <div className="mt-6 rounded-xl border border-line bg-bg px-3 py-3">
          <p className="eyebrow">Your home</p>
          {ctx.families.length > 1 ? (
            <form action={switchFamilyAction} className="mt-1">
              <label htmlFor="family-switch" className="sr-only">Switch family</label>
              <select id="family-switch" name="familyId" defaultValue={ctx.family.id}
                className="w-full bg-transparent font-serif text-lg font-semibold focus:outline-none">
                {ctx.families.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
              <button type="submit" className="text-xs text-muted underline-offset-2 hover:underline">Switch</button>
            </form>
          ) : (
            <p className="mt-1 truncate font-serif text-lg font-semibold">{ctx.family.name}</p>
          )}
        </div>
        <nav className="mt-6 flex-1" aria-label="Sections">
          <SideNav modules={modules} unreadChat={unreadChat ?? 0} />
        </nav>
        <Link href="/settings" className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-sunken">
          <Avatar name={ctx.profile.display_name} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{ctx.profile.display_name || 'You'}</span>
            <span className="block text-xs text-muted">{ROLE_LABELS[ctx.role]}</span>
          </span>
        </Link>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 py-3 backdrop-blur sm:px-6 lg:justify-end">
          <Link href="/home" className="lg:hidden" aria-label="Home"><Logo className="[&>span:last-child]:text-xl" /></Link>
          <div className="flex items-center gap-2">
            {minor && modules.includes('chat') && (
              <Link href="/chat/help" className="inline-flex h-10 items-center gap-2 rounded-pill bg-danger-soft px-4 text-sm font-semibold text-danger ring-1 ring-danger/30">
                <LifeBuoy className="h-4 w-4" aria-hidden /> I need help
              </Link>
            )}
            <Link href="/notifications" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-sunken"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
              <Bell className="h-5 w-5" aria-hidden />
              {!!unread && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-gold" />}
            </Link>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pt-10">{children}</main>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Main">
          <BottomNav modules={modules} unreadChat={unreadChat ?? 0} />
        </nav>
      </div>
    </div>
  );
}
