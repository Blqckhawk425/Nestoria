import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { rateLimit } from '@/server/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Deletes the caller's account. Owners must transfer or delete their families
 * first. Database rows cascade from auth.users; uploaded chat files are purged.
 */
export async function POST(request: NextRequest) {
  // Same-origin check (CSRF defence in addition to SameSite cookies).
  const origin = request.headers.get('origin');
  if (origin && process.env.APP_URL && new URL(origin).host !== new URL(process.env.APP_URL).host) {
    return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  }
  const supabase = supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  if (!rateLimit(`delete:${user.id}`, 3, 60 * 60 * 1000).ok) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });

  const body = await request.json().catch(() => ({}));
  if (body?.confirm !== 'DELETE') return NextResponse.json({ error: 'Type DELETE to confirm.' }, { status: 400 });

  const { count } = await supabase.from('family_members').select('id', { count: 'exact', head: true })
    .eq('user_id', user.id).eq('role', 'owner').eq('status', 'active');
  if (count) return NextResponse.json({ error: 'Transfer ownership or delete your family first.' }, { status: 409 });

  const admin = supabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'Account deletion is not available on this server yet. Contact support.' }, { status: 503 });

  // Paths only (no content) of files this user attached, so they are removed too.
  const { data: files } = await admin.from('messages').select('attachment_path').eq('sender_id', user.id).not('attachment_path', 'is', null);
  const paths = (files ?? []).map((f) => f.attachment_path as string);
  for (let i = 0; i < paths.length; i += 500) await admin.storage.from('family-media').remove(paths.slice(i, i + 500));

  await admin.from('audit_events').insert({ family_id: null, actor_id: null, action: 'account.deleted', target_type: 'user', target_id: user.id });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: 'Could not delete your account. Please try again.' }, { status: 500 });
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
