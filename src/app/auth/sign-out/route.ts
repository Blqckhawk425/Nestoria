import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

/** POST only (no CSRF-able GET). `scope=global` revokes every device's session. */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const scope = form?.get('scope') === 'global' ? 'global' : 'local';
  await supabaseServer().auth.signOut({ scope });
  return NextResponse.redirect(new URL('/', request.url), { status: 303 });
}
