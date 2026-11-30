'use client';
import { useEffect, useState } from 'react';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/primitives';
import { LIFECYCLE_STAGES, MODULES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { createFamilyAction } from './actions';

const STEPS = ['Name', 'Season', 'Spaces', 'Privacy'] as const;

export function OnboardingWizard({ greeting }: { greeting: string }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [stage, setStage] = useState<string>('');
  const [modules, setModules] = useState<string[]>(MODULES.map((m) => m.id));
  const [tz, setTz] = useState('UTC');
  useEffect(() => setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'), []);

  const toggle = (id: string) => setModules((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  const canNext = step === 0 ? name.trim().length > 0 : step === 2 ? modules.length > 0 : true;

  return (
    <div className="card animate-rise p-6 sm:p-8">
      <p className="eyebrow">{greeting}</p>
      <ol className="mt-4 flex gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <span className={cn('block h-1 rounded-full', i <= step ? 'bg-gold' : 'bg-line')} />
            <span className={cn('mt-1.5 block text-xs', i === step ? 'text-ink' : 'text-muted')} aria-current={i === step ? 'step' : undefined}>{s}</span>
          </li>
        ))}
      </ol>

      <ActionForm action={createFamilyAction} className="mt-6">
        <input type="hidden" name="name" value={name} />
        <input type="hidden" name="stage" value={stage} />
        <input type="hidden" name="timezone" value={tz} />
        {modules.map((m) => <input key={m} type="hidden" name="modules" value={m} />)}

        {step === 0 && (
          <section aria-labelledby="s0">
            <h1 id="s0" className="text-3xl font-semibold">What shall we call your home?</h1>
            <p className="mt-1 text-muted">Most families use their surname, like “The Adeyemi Family”. You can change it later.</p>
            <Field label="Family name" htmlFor="family-name" className="mt-5">
              <Input id="family-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus placeholder="The Adeyemi Family" />
            </Field>
          </section>
        )}

        {step === 1 && (
          <section aria-labelledby="s1">
            <h1 id="s1" className="text-3xl font-semibold">Which season of life are you in?</h1>
            <p className="mt-1 text-muted">This shapes your suggestions. You can skip it, and every family can use every feature.</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Season of life">
              {LIFECYCLE_STAGES.map((s) => (
                <button key={s.id} type="button" role="radio" aria-checked={stage === s.id} onClick={() => setStage(stage === s.id ? '' : s.id)}
                  className={cn('rounded-xl border px-4 py-3 text-left transition', stage === s.id ? 'border-gold bg-gold/10' : 'border-line hover:border-gold/60')}>
                  <span className="block font-medium">{s.label}</span>
                  <span className="block text-xs text-muted">{s.hint}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 2 && (
          <section aria-labelledby="s2">
            <h1 id="s2" className="text-3xl font-semibold">Choose your spaces</h1>
            <p className="mt-1 text-muted">Start with what helps today. Turn spaces on or off anytime in Family settings.</p>
            <div className="mt-5 space-y-2">
              {MODULES.map((m) => (
                <label key={m.id} className={cn('flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3', modules.includes(m.id) ? 'border-gold bg-gold/10' : 'border-line')}>
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-[rgb(var(--primary))]" checked={modules.includes(m.id)} onChange={() => toggle(m.id)} />
                  <span>
                    <span className="block font-medium">{m.label}</span>
                    <span className="block text-xs text-muted">{m.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="s3">
            <h1 id="s3" className="text-3xl font-semibold">Your privacy, your choice</h1>
            <p className="mt-1 text-muted">Sensible, private defaults. Change them anytime.</p>
            <div className="mt-5 space-y-3">
              <label className="flex items-start gap-3 rounded-xl border border-line px-4 py-3">
                <input type="checkbox" name="readReceipts" value="on" defaultChecked className="mt-1 h-4 w-4 accent-[rgb(var(--primary))]" />
                <span>
                  <span className="block font-medium">Share read receipts</span>
                  <span className="block text-xs text-muted">Let family members see when you have read their messages.</span>
                </span>
              </label>
              <input type="hidden" name="readReceipts" value="off" />
              <label className="flex items-start gap-3 rounded-xl border border-line px-4 py-3">
                <input type="checkbox" name="aiConsent" className="mt-1 h-4 w-4 accent-[rgb(var(--primary))]" />
                <span>
                  <span className="block font-medium">Turn on Eden, our AI companion (optional)</span>
                  <span className="block text-xs leading-relaxed text-muted">
                    Eden can help plan weekends, meals and routines. If you turn it on, only your calendar, tasks and goals
                    may be shared with our AI provider (Google Gemini) when you ask Eden something. Messages, prayers,
                    memories and children’s content are never shared. Eden is never available to children.
                  </span>
                </span>
              </label>
            </div>
          </section>
        )}

        <div className="mt-8 flex items-center justify-between">
          <Button variant="quiet" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Back</Button>
          <div className="flex gap-2">
            {step === 1 && <Button variant="ghost" onClick={() => { setStage(''); setStep(2); }}>Skip</Button>}
            {step < STEPS.length - 1 ? (
              <Button onClick={() => canNext && setStep((s) => s + 1)} disabled={!canNext}>Continue</Button>
            ) : (
              <SubmitButton pendingText="Preparing your home…">Create our home</SubmitButton>
            )}
          </div>
        </div>
      </ActionForm>
    </div>
  );
}
