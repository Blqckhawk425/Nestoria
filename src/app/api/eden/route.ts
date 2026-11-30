import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { requireFamily } from '@/server/session';
import { rateLimit } from '@/server/rate-limit';
import { defaultProvider } from '@/server/ai/gemini';
import { AiProviderError } from '@/server/ai/types';
import {
  ACCESS_MESSAGES, buildContext, EDEN_SYSTEM_PROMPT, estimateCostMicros, evaluateAccess, selectModel, type ContextSources,
} from '@/server/ai/policy';
import { formatDay, formatTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  prompt: z.string().trim().min(1).max(2000),
  task: z.enum(['quick', 'plan', 'research', 'devotional']).default('quick'),
});

/**
 * Eden AI endpoint. Gated by: provider configured, family switch, personal
 * consent, adult role, plan quota and per-user rate limit. Only the context
 * categories the member allowed are loaded, and nothing is logged but counts.
 */
export async function POST(request: NextRequest) {
  const ctx = await requireFamily();
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Please ask a question (up to 2000 characters).' }, { status: 400 });
  if (!rateLimit(`eden:${ctx.user.id}`, 10, 60_000).ok) return NextResponse.json({ error: 'Please wait a moment before asking again.' }, { status: 429 });

  const provider = defaultProvider();
  const admin = supabaseAdmin(); // metering writes require the service role
  const [{ data: prefs }, { data: used }, { data: limit }] = await Promise.all([
    ctx.supabase.from('ai_preferences').select('ai_enabled, allowed_contexts').eq('family_id', ctx.family.id).eq('user_id', ctx.user.id).maybeSingle(),
    ctx.supabase.rpc('ai_requests_this_month', { fid: ctx.family.id }),
    ctx.supabase.rpc('family_entitlement', { fid: ctx.family.id, p_key: 'ai_monthly_requests' }),
  ]);
  const decision = evaluateAccess({
    providerConfigured: provider.isConfigured() && !!admin,
    familyAiEnabled: ctx.settings.ai_enabled,
    userConsented: !!prefs?.ai_enabled,
    role: ctx.role,
    monthlyUsed: Number(used ?? 0),
    monthlyLimit: Number(limit ?? 0),
  });
  if (!decision.allowed) return NextResponse.json({ error: ACCESS_MESSAGES[decision.reason], reason: decision.reason }, { status: 403 });

  const allowed: string[] = prefs?.allowed_contexts ?? [];
  const tz = ctx.family.timezone;
  const sources: ContextSources = {};
  if (allowed.includes('calendar')) {
    const { data } = await ctx.supabase.from('events').select('title, starts_at, all_day, location').eq('family_id', ctx.family.id)
      .eq('visibility', 'family').gte('starts_at', new Date().toISOString()).order('starts_at').limit(12);
    sources.calendar = (data ?? []).map((e) => `${formatDay(e.starts_at, tz)} ${e.all_day ? '' : formatTime(e.starts_at, tz)} ${e.title}${e.location ? ` @ ${e.location}` : ''}`);
  }
  if (allowed.includes('tasks')) {
    const { data } = await ctx.supabase.from('tasks').select('title, due_at').eq('family_id', ctx.family.id)
      .eq('visibility', 'family').eq('status', 'todo').limit(12);
    sources.tasks = (data ?? []).map((t) => `${t.title}${t.due_at ? ` (due ${formatDay(t.due_at, tz)})` : ''}`);
  }
  if (allowed.includes('goals')) {
    const { data } = await ctx.supabase.from('goals').select('title, progress').eq('family_id', ctx.family.id)
      .eq('visibility', 'family').eq('status', 'active').limit(8);
    sources.goals = (data ?? []).map((g) => `${g.title} (${g.progress}%)`);
  }

  const { model, maxOutputTokens } = selectModel(parsed.data.task);
  const context = buildContext(allowed, sources);
  const record = (outcome: 'ok' | 'error', inTok = 0, outTok = 0) =>
    admin!.from('ai_usage').insert({
      family_id: ctx.family.id, user_id: ctx.user.id, feature: `eden.${parsed.data.task}`, model,
      input_tokens: inTok, output_tokens: outTok, est_cost_micros: estimateCostMicros(inTok, outTok), outcome,
    });

  try {
    const result = await provider.generate({
      model,
      maxOutputTokens,
      system: `${EDEN_SYSTEM_PROMPT}\nToday is ${formatDay(new Date(), tz, { weekday: 'long', year: 'numeric' })}.${context ? `\n\nFAMILY CONTEXT (shared with consent):\n${context}` : ''}`,
      messages: [{ role: 'user', text: parsed.data.prompt }],
    });
    await record('ok', result.inputTokens, result.outputTokens);
    return NextResponse.json({ text: result.text, sources: Object.keys(sources), verifiedCurrentInfo: false });
  } catch (e) {
    await record('error');
    const retry = e instanceof AiProviderError && e.retryable;
    return NextResponse.json({ error: ACCESS_MESSAGES.unavailable }, { status: retry ? 503 : 502 });
  }
}
