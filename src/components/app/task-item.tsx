import { Check, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/primitives';
import { cn, formatDay } from '@/lib/utils';
import { deleteTaskAction, toggleTaskAction } from '@/app/(app)/tasks/actions';

export interface TaskRow {
  id: string;
  title: string;
  notes: string | null;
  priority: 'low' | 'normal' | 'high';
  status: 'todo' | 'done';
  due_at: string | null;
  visibility: 'family' | 'private';
  assigned_to: string | null;
  created_by: string;
  category: string | null;
}

export function TaskItem({ task, assigneeName, tz, canDelete }: { task: TaskRow; assigneeName?: string; tz: string; canDelete?: boolean }) {
  const done = task.status === 'done';
  const overdue = !done && task.due_at && new Date(task.due_at) < new Date();
  return (
    <li className="flex items-start gap-3 px-5 py-3">
      <form action={toggleTaskAction}>
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="done" value={String(!done)} />
        <button type="submit" aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
          className={cn('mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 transition',
            done ? 'border-sage bg-sage text-white' : 'border-line hover:border-gold')}>
          {done && <Check className="h-3.5 w-3.5" aria-hidden />}
        </button>
      </form>
      <div className="min-w-0 flex-1">
        <p className={cn('text-[15px]', done && 'text-muted line-through')}>{task.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          {task.priority === 'high' && <Badge tone="rose">High priority</Badge>}
          {task.category && <Badge>{task.category}</Badge>}
          {task.visibility === 'private' && <Badge>Private</Badge>}
          {assigneeName && <span>For {assigneeName}</span>}
          {task.due_at && <span className={cn(overdue && 'text-danger')}>Due {formatDay(task.due_at, tz)}</span>}
        </div>
      </div>
      {canDelete && (
        <form action={deleteTaskAction}>
          <input type="hidden" name="id" value={task.id} />
          <button type="submit" className="rounded-full p-1.5 text-muted hover:bg-sunken hover:text-danger" aria-label={`Delete "${task.title}"`}>
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </form>
      )}
    </li>
  );
}
