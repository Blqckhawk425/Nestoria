'use client';
import { useState, type ReactNode } from 'react';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { cn } from '@/lib/utils';
import { sendHelpAction } from '../actions';

export function HelpPrompts({ prompts, children }: { prompts: string[]; children: ReactNode }) {
  const [chosen, setChosen] = useState('');
  return (
    <ActionForm action={sendHelpAction} hideStatus>
      {(state) => state.ok ? (
        <div role="status" className="py-6 text-center">
          <p className="font-serif text-2xl font-semibold">Your message was sent 💛</p>
          <p className="mt-2 text-muted">{state.message} Stay where you are safe. Someone will reply soon.</p>
        </div>
      ) : (
        <>
          <input type="hidden" name="prompt" value={chosen} />
          <fieldset>
            <legend className="text-sm font-medium">What do you want to tell them?</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {prompts.map((p) => (
                <button key={p} type="button" aria-pressed={chosen === p} onClick={() => setChosen(p)}
                  className={cn('min-h-[56px] rounded-2xl border-2 px-4 py-3 text-left text-[17px] font-medium transition',
                    chosen === p ? 'border-danger bg-danger-soft text-danger' : 'border-line hover:border-danger/50')}>
                  {p}
                </button>
              ))}
            </div>
          </fieldset>
          {children}
          <SubmitButton size="lg" className="mt-6 w-full" pendingText="Sending…">Send for help</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
