'use client';
import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { Field, Input, Select } from '@/components/ui/primitives';
import { INVITABLE_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/roles';
import { inviteAction } from './actions';

export function InviteForm() {
  const [copied, setCopied] = useState(false);
  return (
    <ActionForm action={inviteAction} resetOnSuccess className="space-y-3">
      {(state) => (
        <>
          <Field label="Their email" htmlFor="inv-email" hint="They must sign up with this exact address to join.">
            <Input id="inv-email" name="email" type="email" required autoComplete="off" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Role" htmlFor="inv-role">
              <Select id="inv-role" name="role" defaultValue="adult">
                {INVITABLE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}: {ROLE_DESCRIPTIONS[r].split('.')[0]}</option>)}
              </Select>
            </Field>
            <Field label="Relationship (optional)" htmlFor="inv-label"><Input id="inv-label" name="label" maxLength={40} placeholder="Wife, Son, Grandma…" /></Field>
          </div>
          <SubmitButton pendingText="Creating invitation…">Create invitation</SubmitButton>
          {state.ok && state.data?.link && (
            <div className="rounded-xl border border-gold/50 bg-gold/10 p-3">
              <p className="text-xs text-muted">Private invitation link. It is shown only once.</p>
              <div className="mt-1 flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate text-xs">{state.data.link}</code>
                <button type="button" className="rounded-full p-1.5 hover:bg-sunken" aria-label="Copy invitation link"
                  onClick={async () => { await navigator.clipboard.writeText(state.data!.link); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
                  {copied ? <Check className="h-4 w-4 text-sage-ink" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </ActionForm>
  );
}
