import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AUTH_PAGES = ['/login', '/register'];

// Optimistic gate: only checks that a session cookie exists. The signature is
// verified by the API (the secret lives there); a stale cookie gets a 401 and
// the client falls back to /login (see redirectToLogin in lib/api.ts).
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has('access_token');
  const isAuthPage = AUTH_PAGES.includes(request.nextUrl.pathname);

  if (!hasSession && !isAuthPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  if (hasSession && isAuthPage) {
    return NextResponse.redirect(new URL('/', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
