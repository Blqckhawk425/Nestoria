import { cn } from '@/lib/utils';

/** Our Eden mark: an arched doorway sheltering a young tree. */
export function LogoMark({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className={className} fill="none">
      <path d="M6 37V18C6 10.27 12.27 4 20 4s14 6.27 14 14v19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M20 35V21" stroke="rgb(var(--gold))" strokeWidth="2" strokeLinecap="round" />
      <path d="M20 25c-3.6 0-6-2.3-6-5.6 3.5 0 6 2.2 6 5.6Z" fill="rgb(var(--sage))" />
      <path d="M20 22.5c3.6 0 6-2.3 6-5.6-3.5 0-6 2.2-6 5.6Z" fill="rgb(var(--sage))" />
      <path d="M3 37h34" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 text-primary', className)}>
      <LogoMark />
      <span className="whitespace-nowrap font-serif text-[1.3rem] font-semibold tracking-tight text-ink sm:text-[1.45rem]">Our Eden</span>
    </span>
  );
}
