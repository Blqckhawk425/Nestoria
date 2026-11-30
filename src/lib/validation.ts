import { z } from 'zod';
import { INVITABLE_ROLES } from './roles';
import { LIFECYCLE_STAGES, MODULES } from './constants';

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : null));
const RRULE = /^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;[A-Z]+=[A-Z0-9,+-]+)*$/;

export const signUpSchema = z.object({
  displayName: trimmed(80).min(1, 'Please tell us your name'),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z
    .string()
    .min(10, 'Use at least 10 characters')
    .max(128)
    .refine((p) => /[A-Za-z]/.test(p) && /[0-9]/.test(p), 'Use letters and at least one number'),
});

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password').max(128),
});

export const createFamilySchema = z.object({
  name: trimmed(80).min(1, 'Name your family home'),
  stage: z.enum(LIFECYCLE_STAGES.map((s) => s.id) as [string, ...string[]]).nullable(),
  timezone: z.string().max(64).default('UTC'),
  modules: z.array(z.enum(MODULES.map((m) => m.id) as [string, ...string[]])).min(1, 'Choose at least one space'),
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  role: z.enum(INVITABLE_ROLES as [string, ...string[]]),
  label: optionalText(40),
});

export const eventSchema = z
  .object({
    title: trimmed(140).min(1, 'Give the event a title'),
    description: optionalText(4000),
    location: optionalText(300),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date'),
    startTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal('')),
    endTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal('')),
    allDay: z.boolean(),
    visibility: z.enum(['family', 'private']),
    recurrence: z.string().regex(RRULE).optional().or(z.literal('')),
  })
  .refine((v) => v.allDay || !!v.startTime, { message: 'Pick a start time', path: ['startTime'] })
  .refine((v) => !v.startTime || !v.endTime || v.endTime >= v.startTime, {
    message: 'End must be after start',
    path: ['endTime'],
  });

export const taskSchema = z.object({
  title: trimmed(200).min(1, 'What needs doing?'),
  notes: optionalText(4000),
  priority: z.enum(['low', 'normal', 'high']),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  assignedTo: z.string().uuid().optional().or(z.literal('')),
  visibility: z.enum(['family', 'private']),
  category: optionalText(40),
});

export const goalSchema = z.object({
  title: trimmed(200).min(1, 'Name the goal'),
  description: optionalText(4000),
  scope: z.enum(['family', 'couple', 'individual']),
  horizon: z.enum(['weekly', 'monthly', 'annual', 'long_term']),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  visibility: z.enum(['family', 'private']),
});

export const prayerSchema = z.object({
  title: trimmed(200).min(1, 'What would you like to pray about?'),
  body: optionalText(8000),
  topic: optionalText(40),
  visibility: z.enum(['private', 'family', 'shared']),
  sharedWith: z.array(z.string().uuid()).max(50),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1).max(8000),
});

export const ideaSchema = z.object({
  title: trimmed(140).min(1, 'Share an idea'),
  notes: optionalText(2000),
  proposedFor: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
});

/** First validation message, for compact form feedback. */
export function firstError(err: z.ZodError) {
  return err.issues[0]?.message ?? 'Please check the form';
}
