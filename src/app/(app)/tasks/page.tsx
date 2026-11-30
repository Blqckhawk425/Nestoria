import type { Metadata } from 'next';
import { CheckSquare } from 'lucide-react';
import { Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { ActionForm, SubmitButton } from '@/components/ui/action-form';
import { TaskItem, type TaskRow } from '@/components/app/task-item';
import { getMembers, requireFamily } from '@/server/session';
import { isAdmin } from '@/lib/roles';
import { createTaskAction } from './actions';

export const metadata: Metadata = { title: 'Tasks' };

export default async function TasksPage() {
  const ctx = await requireFamily();
  const [{ data }, members] = await Promise.all([
    ctx.supabase.from('tasks').select('*').eq('family_id', ctx.family.id)
      .order('status', { ascending: false }).order('due_at', { ascending: true, nullsFirst: false }).limit(200),
    getMembers(ctx),
  ]);
  const tasks = (data ?? []) as TaskRow[];
  const names = new Map(members.map((m) => [m.user_id, m.user_id === ctx.user.id ? 'you' : m.display_name]));
  const mine = tasks.filter((t) => t.status === 'todo' && (t.assigned_to === ctx.user.id || (!t.assigned_to && t.created_by === ctx.user.id)));
  const family = tasks.filter((t) => t.status === 'todo' && !mine.includes(t));
  const done = tasks.filter((t) => t.status === 'done').slice(0, 20);
  const canDelete = (t: TaskRow) => t.created_by === ctx.user.id || isAdmin(ctx.role);

  const Section = ({ title, items, empty }: { title: string; items: TaskRow[]; empty: string }) => (
    <Card>
      <h2 className="px-5 pt-5 text-xl font-semibold">{title} <span className="text-base font-normal text-muted">({items.length})</span></h2>
      {items.length === 0 ? <p className="px-5 pb-5 pt-2 text-sm text-muted">{empty}</p> : (
        <ul className="divide-y divide-line py-2">
          {items.map((t) => <TaskItem key={t.id} task={t} tz={ctx.family.timezone} assigneeName={t.assigned_to ? names.get(t.assigned_to) : undefined} canDelete={canDelete(t)} />)}
        </ul>
      )}
    </Card>
  );

  return (
    <>
      <PageHeader eyebrow="Household" title="Tasks & chores" description="Share the load. Everyone helps, and nobody keeps score." />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {tasks.length === 0 ? (
            <Card><EmptyState icon={<CheckSquare className="h-8 w-8" />} title="A tidy slate">Add the first chore, errand or project. Assign it to someone, or leave it open for whoever is free.</EmptyState></Card>
          ) : (
            <>
              <Section title="For you" items={mine} empty="Nothing on your plate right now." />
              <Section title="Around the home" items={family} empty="Everything is taken care of." />
              {done.length > 0 && <Section title="Recently done" items={done} empty="" />}
            </>
          )}
        </div>
        <Card className="h-fit p-5">
          <h2 className="text-xl font-semibold">Add a task</h2>
          <ActionForm action={createTaskAction} resetOnSuccess className="mt-4 space-y-3">
            <Field label="What needs doing?" htmlFor="t-title"><Input id="t-title" name="title" required maxLength={200} /></Field>
            <Field label="For" htmlFor="t-assign">
              <Select id="t-assign" name="assignedTo" defaultValue="">
                <option value="">Anyone</option>
                {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.user_id === ctx.user.id ? 'Me' : m.display_name}</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Due" htmlFor="t-due"><Input id="t-due" name="dueDate" type="date" /></Field>
              <Field label="Priority" htmlFor="t-pri">
                <Select id="t-pri" name="priority" defaultValue="normal">
                  <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option>
                </Select>
              </Field>
            </div>
            <Field label="Category" htmlFor="t-cat" hint="e.g. Cleaning, Groceries, School"><Input id="t-cat" name="category" maxLength={40} /></Field>
            <Field label="Notes" htmlFor="t-notes"><Textarea id="t-notes" name="notes" maxLength={4000} className="min-h-[72px]" /></Field>
            <Field label="Who can see it" htmlFor="t-vis">
              <Select id="t-vis" name="visibility" defaultValue="family">
                <option value="family">The whole family</option>
                <option value="private">Only me (and the assignee)</option>
              </Select>
            </Field>
            <SubmitButton className="w-full">Add task</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
