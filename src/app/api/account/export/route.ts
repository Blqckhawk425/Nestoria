import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { rateLimit } from '@/server/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Personal data export. Runs AS the user, so RLS guarantees it contains only
 * what this person is allowed to see: their own content (including private
 * prayers) and the shared family records visible to them.
 */
export async function GET() {
  const supabase = supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  if (!rateLimit(`export:${user.id}`, 5, 60 * 60 * 1000).ok) {
    return NextResponse.json({ error: 'Too many exports. Try again later.' }, { status: 429 });
  }

  const q = async (table: string, build: (b: any) => any) => {
    const { data } = await build(supabase.from(table).select('*'));
    return data ?? [];
  };
  const [profile, privacy, memberships] = await Promise.all([
    q('profiles', (b) => b.eq('id', user.id)),
    q('privacy_settings', (b) => b.eq('user_id', user.id)),
    q('family_members', (b) => b.eq('user_id', user.id)),
  ]);
  const families = [];
  for (const m of memberships.filter((x: any) => x.status === 'active')) {
    const fid = m.family_id;
    const [family, vision, events, tasks, goals, milestones, prayers, ideas, myMessages, aiPrefs] = await Promise.all([
      q('families', (b) => b.eq('id', fid)),
      q('family_vision', (b) => b.eq('family_id', fid)),
      q('events', (b) => b.eq('family_id', fid)),
      q('tasks', (b) => b.eq('family_id', fid)),
      q('goals', (b) => b.eq('family_id', fid)),
      q('goal_milestones', (b) => b.eq('family_id', fid)),
      q('prayers', (b) => b.eq('family_id', fid)),
      q('plan_ideas', (b) => b.eq('family_id', fid)),
      q('messages', (b) => b.eq('family_id', fid).eq('sender_id', user.id)),
      q('ai_preferences', (b) => b.eq('family_id', fid).eq('user_id', user.id)),
    ]);
    families.push({ family: family[0], role: m.role, vision: vision[0], events, tasks, goals, milestones, prayers, plan_ideas: ideas, messages_sent: myMessages, ai_preferences: aiPrefs[0] ?? null });
  }

  const body = JSON.stringify({
    exported_at: new Date().toISOString(),
    format: 'our-eden-export/v1',
    note: 'Contains your own content and the shared family records you can see. Messages are limited to those you sent.',
    account: { id: user.id, email: user.email, created_at: user.created_at },
    profile: profile[0], privacy: privacy[0], families,
  }, null, 2);
  return new NextResponse(body, {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="our-eden-export-${new Date().toISOString().slice(0, 10)}.json"`,
      'cache-control': 'no-store',
    },
  });
}
