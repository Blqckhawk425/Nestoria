import { NextResponse, type NextRequest } from 'next/server';
import { refreshSession } from '@/lib/supabase/middleware';

const APP_PREFIXES = ['/home', '/chat', '/calendar', '/tasks', '/goals', '/prayers', '/bible', '/family',
  '/settings', '/notifications', '/onboarding'];
const AUTH_PAGES = ['/sign-in', '/sign-up'];

function contentSecurityPolicy(nonce: string) {
  const dev = process.env.NODE_ENV !== 'production';
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const supabaseWs = supabase.replace(/^http/, 'ws');
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    `style-src 'self' 'unsafe-inline'`,
    `font-src 'self'`,
    `img-src 'self' data: blob: ${supabase}`.trim(),
    `media-src 'self' blob: ${supabase}`.trim(),
    `connect-src 'self' ${supabase} ${supabaseWs}${dev ? ' ws:' : ''}`.trim(),
    `frame-ancestors 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `object-src 'none'`,
    ...(dev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
}

/**
 * Edge middleware: security headers, per-request CSP nonce, session refresh and
 * coarse route gating. Authorization is NOT decided here — every page, action
 * and RPC re-verifies the user, and Postgres RLS enforces tenant boundaries.
 */
export async function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = contentSecurityPolicy(nonce);
  const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();

  const makeResponse = () => {
    const headers = new Headers(request.headers);
    headers.set('x-nonce', nonce);
    headers.set('content-security-policy', csp);
    headers.set('x-correlation-id', correlationId);
    return NextResponse.next({ request: { headers } });
  };

  const { response, userId } = await refreshSession(request, makeResponse);
  const path = request.nextUrl.pathname;
  let result: NextResponse = response;

  if (!userId && APP_PREFIXES.some((p) => path === p || path.startsWith(p + '/'))) {
    const url = request.nextUrl.clone();
    url.pathname = '/sign-in';
    url.search = `?next=${encodeURIComponent(path)}`;
    result = NextResponse.redirect(url);
  } else if (userId && AUTH_PAGES.includes(path)) {
    const url = request.nextUrl.clone();
    url.pathname = '/home';
    url.search = '';
    result = NextResponse.redirect(url);
  }
  if (result !== response) {
    response.cookies.getAll().forEach((c) => result.cookies.set(c));
  }

  result.headers.set('content-security-policy', csp);
  result.headers.set('x-correlation-id', correlationId);
  result.headers.set('x-content-type-options', 'nosniff');
  result.headers.set('x-frame-options', 'DENY');
  result.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  result.headers.set('permissions-policy', 'camera=(), microphone=(self), geolocation=(), payment=()');
  result.headers.set('cross-origin-opener-policy', 'same-origin');
  if (process.env.NODE_ENV === 'production') {
    result.headers.set('strict-transport-security', 'max-age=63072000; includeSubDomains; preload');
  }
  // Private family pages must never be cached by shared caches.
  if (APP_PREFIXES.some((p) => path.startsWith(p))) result.headers.set('cache-control', 'private, no-store');
  return result;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)'],
};
