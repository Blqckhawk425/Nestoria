import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

/**
 * Phase 1+9 - Security headers + correlation ID + Supabase session refresh
 * No route auth logic here - validated via getAuthenticatedUserId() / Supabase.
 */
export async function middleware(request: NextRequest) {
  const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();
  // Supabase session refresh (if configured)
  const supabaseResponse = process.env.NEXT_PUBLIC_SUPABASE_URL ? await updateSession(request) : NextResponse.next({ request });
  const response = supabaseResponse;
  response.headers.set('x-correlation-id', correlationId);
  response.headers.set('x-content-type-options', 'nosniff');
  response.headers.set('x-frame-options', 'DENY');
  response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains; preload');
  }
  response.headers.set('content-security-policy', "default-src 'self'; frame-ancestors 'none';");
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
