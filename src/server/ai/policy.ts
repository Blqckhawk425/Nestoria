/**
 * Eden AI policy — pure functions, unit-tested in tests/unit/ai-policy.test.ts.
 *
 * Principles (spec §20): AI is opt-in at both family and member level; it is
 * never available to children; it only ever sees the context categories a
 * member explicitly allowed; private messages, prayers, journals, memories and
 * documents are not representable as AI context at all; usage is metered and
 * capped per plan; and the platform works fully without it.
 */
import type { FamilyRole } from '@/lib/roles';

export type AiTask = 'quick' | 'plan' | 'research' | 'devotional';

/** The ONLY data categories that can ever be sent to a model. */
export const AI_CONTEXT_CATEGORIES = ['calendar', 'tasks', 'goals', 'meals', 'routines', 'preferences'] as const;
export type AiContextCategory = (typeof AI_CONTEXT_CATEGORIES)[number];

export interface AccessInput {
  providerConfigured: boolean;
  familyAiEnabled: boolean;
  userConsented: boolean;
  role: FamilyRole | null;
  monthlyUsed: number;
  monthlyLimit: number;
}

export type AccessDecision =
  | { allowed: true }
  | { allowed: false; reason: 'unavailable' | 'family_disabled' | 'no_consent' | 'not_for_minors' | 'quota' | 'not_member' };

export function evaluateAccess(i: AccessInput): AccessDecision {
  if (!i.role) return { allowed: false, reason: 'not_member' };
  if (!i.providerConfigured) return { allowed: false, reason: 'unavailable' };
  if (i.role === 'child' || i.role === 'teen') return { allowed: false, reason: 'not_for_minors' };
  if (!i.familyAiEnabled) return { allowed: false, reason: 'family_disabled' };
  if (!i.userConsented) return { allowed: false, reason: 'no_consent' };
  if (i.monthlyUsed >= i.monthlyLimit) return { allowed: false, reason: 'quota' };
  return { allowed: true };
}

export const ACCESS_MESSAGES: Record<Exclude<AccessDecision, { allowed: true }>['reason'], string> = {
  unavailable: 'Eden is resting right now. Everything else in Our Eden works as usual.',
  family_disabled: 'A family admin has not turned on Eden for this family.',
  no_consent: 'Turn on Eden in Settings → Privacy & AI to start.',
  not_for_minors: 'Eden is available to adult family members.',
  quota: 'Your family has used this month’s Eden allowance.',
  not_member: 'You are not a member of this family.',
};

/** Cheapest model that fits the task. Model ids are configuration, not code. */
export function selectModel(task: AiTask, env: Record<string, string | undefined> = process.env) {
  const light = env.EDEN_MODEL_LIGHT || 'gemini-2.5-flash-lite';
  const standard = env.EDEN_MODEL_STANDARD || 'gemini-2.5-flash';
  const maxOutputTokens = { quick: 400, plan: 900, research: 1200, devotional: 700 }[task];
  return { model: task === 'quick' ? light : standard, maxOutputTokens };
}

export type ContextSources = Partial<Record<AiContextCategory, string[]>>;

/**
 * Keeps only categories the member allowed, caps items and characters, and
 * returns a compact text block. Anything outside AI_CONTEXT_CATEGORIES is
 * dropped even if a caller passes it.
 */
export function buildContext(allowed: readonly string[], sources: ContextSources, maxItems = 12, maxChars = 2000) {
  const allowedSet = new Set(allowed.filter((c): c is AiContextCategory => (AI_CONTEXT_CATEGORIES as readonly string[]).includes(c)));
  const parts: string[] = [];
  for (const cat of AI_CONTEXT_CATEGORIES) {
    if (!allowedSet.has(cat)) continue;
    const items = (sources[cat] ?? []).slice(0, maxItems).map((s) => s.replace(/\s+/g, ' ').slice(0, 160));
    if (items.length) parts.push(`${cat.toUpperCase()}:\n- ${items.join('\n- ')}`);
  }
  const text = parts.join('\n\n');
  return text.length > maxChars ? text.slice(0, maxChars) + '…' : text;
}

export const EDEN_SYSTEM_PROMPT = [
  'You are Eden, the warm, calm and practical family assistant inside the Our Eden app.',
  'You help families plan, organise, learn and grow in faith. Be concise, kind and never preachy.',
  'You do not have live internet access unless search results are provided below; never invent current news, prices, opening hours, locations or availability — say you cannot verify them.',
  'You are not a counsellor, doctor, lawyer or emergency service. For safety concerns, encourage contacting a trusted adult or local emergency services.',
  'Never encourage secrecy from parents or guardians. Only use the family context provided; do not ask for sensitive personal information.',
].join(' ');

/** Rough cost estimate in micro-dollars for metering dashboards (configurable). */
export function estimateCostMicros(inputTokens: number, outputTokens: number, env: Record<string, string | undefined> = process.env) {
  const inPerM = Number(env.EDEN_COST_INPUT_PER_MTOK_MICROS ?? 100_000);
  const outPerM = Number(env.EDEN_COST_OUTPUT_PER_MTOK_MICROS ?? 400_000);
  return Math.round((inputTokens * inPerM + outputTokens * outPerM) / 1_000_000);
}
