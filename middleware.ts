import { NextResponse, type NextRequest } from 'next/server';

/**
 * Security headers + correlation ID.
 * No auth logic here — validated via getAuthenticatedUserId() per-route.
 */
export async function middleware(request: NextRequest) {
  const correlationId = request.headers.get('x-correlation-id') ?? crypto.randomUUID();
  const response = NextResponse.next({ request });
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
