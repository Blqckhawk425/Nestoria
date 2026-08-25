'use client';
/**
 * Phase 7 — Nova Animated Character (decoupled from intelligence)
 * Visual only — intelligence is server-side via /api/v1/nova/chat.
 * Supports reduced-motion and does not block core chat flow.
 */
import { useEffect, useState } from 'react';

export type NovaState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'alert';

export function NovaCharacter({ state, prefersReducedMotion = false }: { state: NovaState; prefersReducedMotion?: boolean }) {
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = setInterval(() => setPulse((p) => !p), 900);
    return () => clearInterval(id);
  }, [prefersReducedMotion]);

  const bg =
    state === 'listening' ? 'bg-emerald-500' :
    state === 'thinking' ? 'bg-amber-500' :
    state === 'speaking' ? 'bg-brand-blue-600' :
    state === 'alert' ? 'bg-rose-500' :
    'bg-brand-charcoal-700';

  const size = prefersReducedMotion ? 'w-14 h-14' : pulse ? 'w-16 h-16' : 'w-14 h-14';

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`rounded-full ${bg} ${size} flex items-center justify-center text-white font-black text-lg shadow-md transition-all duration-300 ${!prefersReducedMotion && state !== 'idle' ? 'animate-pulse' : ''}`} aria-label={`Nova ${state}`} role="img">
        N
      </div>
      <span className="text-[10px] uppercase font-bold tracking-widest text-brand-charcoal-400">{state}</span>
    </div>
  );
}
