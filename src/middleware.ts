import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const authToken = request.cookies.get('auth_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value; // Additional check
  const { pathname } = request.nextUrl;

  const isDashboardPage = pathname.startsWith('/dashboard');
  const isLoginPage = pathname.startsWith('/login');

  // CASE A: The user is trying to access the dashboard
  if (isDashboardPage) {
    // If there is no auth_token and no refresh_token, redirect to login
    if (!authToken && !refreshToken) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    // If auth_token is missing but refresh_token exists, allow access.
    // The client-side fetchWithRefresh helper will renew the access token.
  }

  // CASE B: The user is trying to access login with an active session
  if (isLoginPage && (authToken || refreshToken)) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes), protected in each route.ts for finer control
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/dashboard/:path*',
    '/login',
  ],
};
