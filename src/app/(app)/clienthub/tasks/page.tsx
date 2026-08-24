'use client';

/**
 * Codenza ClientHub - Sprint Tasks & Project Board
 * Features task columns, AI task decomposition, and milestone delivery.
 */

import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Plus,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  MoreVertical,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAiAssistant } from '@/context/AiAssistantContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { ClientTask, TaskStatus, TaskPriority } from '@/types/clienthub';
import { formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Input';

export default function TasksPage() {
  const { activeOrganization } = useAuth();
  const { openDrawer } = useAiAssistant();
  const toast = useToast();
  const [tasks, setTasks] = useState<ClientTask[]>([]);
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New task form state
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('Zenith Logistics Ltd');
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [dueDate, setDueDate] = useState('2026-08-25');
  const [description, setDescription] = useState('');

  const fetchTasks = async () => {
    try {
      const data = await api.get<ClientTask[]>('/clienthub/tasks');
      setTasks(data || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchTasks();
    }
  }, [activeOrganization]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      const created = await api.post<ClientTask>('/clienthub/tasks', {
        title: title.trim(),
        clientName,
        priority,
        dueDate,
        description,
        status: 'todo',
      });
      setTasks((prev) => [created, ...prev]);
      setIsNewTaskModalOpen(false);
      setTitle('');
      setDescription('');
      toast.success('Task Created', `Added "${created.title}" to project board.`);
    } catch (err: any) {
      toast.error('Failed to create task', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMoveStatus = (taskId: string, newStatus: TaskStatus) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );
    toast.info('Task Updated', `Moved to ${newStatus.replace('_', ' ').toUpperCase()}`);
  };

  const columns: { id: TaskStatus; label: string; color: string }[] = [
    { id: 'todo', label: 'To Do', color: 'border-t-brand-charcoal-400' },
    { id: 'in_progress', label: 'In Progress', color: 'border-t-brand-blue-500' },
    { id: 'review', label: 'In Review', color: 'border-t-amber-500' },
    { id: 'done', label: 'Completed', color: 'border-t-emerald-500' },
  ];

  const priorityBadges: Record<TaskPriority, 'rose' | 'amber' | 'primary' | 'gray'> = {
    urgent: 'rose',
    high: 'amber',
    medium: 'primary',
    low: 'gray',
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            Client Project Task Board
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Track client delivery milestones, assign sprint owners, and decompose complex projects with AI.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              openDrawer('clienthub', 'task_breakdown', 'Decompose client deliverables into structured agile sprint tasks.')
            }
            leftIcon={<Sparkles className="w-4 h-4 text-indigo-500" />}
          >
            AI Task Decomposer
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsNewTaskModalOpen(true)}
          >
            New Task
          </Button>
        </div>
      </div>

      {/* Kanban Board Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          return (
            <div key={col.id} className="flex flex-col space-y-3">
              {/* Column Header */}
              <div className={`p-3 rounded-xl bg-white dark:bg-brand-charcoal-900 border border-brand-charcoal-200 dark:border-brand-charcoal-800 border-t-4 ${col.color} flex items-center justify-between shadow-xs`}>
                <span className="font-heading font-bold text-xs text-brand-charcoal-900 dark:text-white">
                  {col.label}
                </span>
                <Badge variant="gray" size="sm">
                  {colTasks.length}
                </Badge>
              </div>

              {/* Tasks List */}
              <div className="space-y-3 flex-1 min-h-[300px]">
                {colTasks.map((task) => (
                  <Card key={task.id} hoverEffect className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant={priorityBadges[task.priority]} size="sm">
                        {task.priority.toUpperCase()}
                      </Badge>
                      <span className="text-[10px] text-brand-charcoal-400 font-medium">
                        Due {formatDate(task.dueDate)}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-heading font-bold text-xs text-brand-charcoal-900 dark:text-white leading-snug">
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-[11px] text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1 line-clamp-2">
                          {task.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800 flex items-center justify-between text-[11px]">
                      <span className="text-brand-charcoal-500 font-medium truncate max-w-[120px]">
                        {task.clientName || 'General'}
                      </span>

                      {/* Move status helper buttons */}
                      <div className="flex gap-1">
                        {col.id !== 'done' && (
                          <button
                            onClick={() => handleMoveStatus(task.id, 'done')}
                            title="Mark completed"
                            className="p-1 rounded text-brand-charcoal-400 hover:text-emerald-600 hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* New Task Modal */}
      <Modal
        isOpen={isNewTaskModalOpen}
        onClose={() => setIsNewTaskModalOpen(false)}
        title="Create New Sprint Task"
        description="Add a milestone deliverable for a ClientHub client."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <Input
            label="Task Title"
            placeholder="e.g. Implement zero-trust certificate authentication"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <Input
            label="Associated Client"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              options={[
                { value: 'urgent', label: 'Urgent' },
                { value: 'high', label: 'High' },
                { value: 'medium', label: 'Medium' },
                { value: 'low', label: 'Low' },
              ]}
            />
            <Input
              label="Due Date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <Textarea
            label="Task Description"
            placeholder="Provide technical requirements or deliverables..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsNewTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              Create Task
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
