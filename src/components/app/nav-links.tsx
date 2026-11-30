'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, CalendarDays, CheckSquare, HandHeart, Home, MessageCircle, Settings, Target, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

export const NAV = [
  { href: '/home', label: 'Home', icon: Home, module: null, primary: true },
  { href: '/chat', label: 'Chat', icon: MessageCircle, module: 'chat', primary: true },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays, module: 'calendar', primary: true },
  { href: '/bible', label: 'Bible', icon: BookOpen, module: 'bible', primary: true },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare, module: 'tasks', primary: false },
  { href: '/goals', label: 'Goals', icon: Target, module: 'goals', primary: false },
  { href: '/prayers', label: 'Prayer', icon: HandHeart, module: 'prayer', primary: false },
  { href: '/family', label: 'Family', icon: Users, module: null, primary: true },
  { href: '/settings', label: 'Settings', icon: Settings, module: null, primary: false },
] as const;

export function SideNav({ modules, unreadChat }: { modules: string[]; unreadChat: number }) {
  const path = usePathname();
  return (
    <ul className="space-y-1">
      {NAV.filter((n) => !n.module || modules.includes(n.module)).map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(href + '/');
        return (
          <li key={href}>
            <Link href={href} aria-current={active ? 'page' : undefined}
              className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors',
                active ? 'bg-primary text-primary-fg' : 'text-ink hover:bg-sunken')}>
              <Icon className="h-[18px] w-[18px]" aria-hidden />
              <span className="flex-1">{label}</span>
              {href === '/chat' && unreadChat > 0 && (
                <span className={cn('rounded-pill px-2 text-xs', active ? 'bg-primary-fg/20' : 'bg-gold/25 text-cognac')}>
                  {unreadChat}<span className="sr-only"> unread</span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function BottomNav({ modules, unreadChat }: { modules: string[]; unreadChat: number }) {
  const path = usePathname();
  const items = NAV.filter((n) => n.primary && (!n.module || modules.includes(n.module)));
  return (
    <ul className="grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(href + '/')
          || (href === '/family' && ['/tasks', '/goals', '/prayers', '/settings'].some((p) => path.startsWith(p)));
        return (
          <li key={href}>
            <Link href={href} aria-current={active ? 'page' : undefined}
              className={cn('relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium', active ? 'text-primary' : 'text-muted')}>
              <Icon className="h-[22px] w-[22px]" aria-hidden />
              {label}
              {href === '/chat' && unreadChat > 0 && (
                <span className="absolute right-[calc(50%-18px)] top-1.5 h-2 w-2 rounded-full bg-gold" aria-label={`${unreadChat} unread`} />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
