import type { Metadata } from 'next';
import { LifeBuoy, Phone } from 'lucide-react';
import { Card, Field, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { getMembers, requireFamily } from '@/server/session';
import { isTrustedAdult, ROLE_LABELS } from '@/lib/roles';
import { HelpPrompts } from './prompts';

export const metadata: Metadata = { title: 'Ask for help' };

export default async function HelpPage() {
  const ctx = await requireFamily();
  const adults = (await getMembers(ctx)).filter((m) => isTrustedAdult(m.role) && m.user_id !== ctx.user.id);
  return (
    <>
      <PageHeader eyebrow="You are not alone" title="Ask for help" description="Choose a message below. It goes straight to your parents or guardians, and they get an alert even if they muted the chat." />
      <Card className="p-5 sm:p-6">
        {adults.length === 0 ? (
          <p className="text-muted">There is no parent or guardian in this family yet. Please talk to a trusted adult in person or by phone.</p>
        ) : (
          <HelpPrompts prompts={ctx.settings.help_prompts}>
            <Field label="Send to" htmlFor="help-to" className="mt-5">
              <Select id="help-to" name="to" defaultValue="">
                <option value="">All my parents and guardians</option>
                {adults.map((a) => <option key={a.user_id} value={a.user_id}>{a.display_name} ({a.relationship_label ?? ROLE_LABELS[a.role]})</option>)}
              </Select>
            </Field>
            <Field label="Anything else you want to say? (optional)" htmlFor="help-note" className="mt-4">
              <Textarea id="help-note" name="note" maxLength={2000} placeholder="Where you are, or what happened…" />
            </Field>
          </HelpPrompts>
        )}
      </Card>
      <div className="mt-6 flex gap-3 rounded-card border border-line bg-sunken/60 p-5 text-sm leading-relaxed">
        <Phone className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden />
        <p>
          <strong>If you are in danger right now, call your local emergency number</strong> (for example 999, 911 or 112) or go to a trusted adult nearby.
          Our Eden sends your message to your family. It does not contact emergency services or watch your location.
        </p>
      </div>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted"><LifeBuoy className="h-4 w-4" aria-hidden />Help messages are kept safely and cannot be deleted, so your words are never lost.</p>
    </>
  );
}
