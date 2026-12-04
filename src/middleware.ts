import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'aams_session';
const OPS_HOST = (process.env.NEXT_PUBLIC_OPS_HOST || 'ops.kerd2sy.com').toLowerCase();
const PUBLIC_HOST = (process.env.NEXT_PUBLIC_SITE_HOST || 'aams.kerd2sy.com').toLowerCase();
const ENFORCE_OPS_HOST = process.env.ENFORCE_OPS_HOST === 'true';

function getRequestHost(request: NextRequest): string {
  const raw = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  return raw.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = getRequestHost(request);
  const hasSession = request.cookies.get(SESSION_COOKIE_NAME)?.value === '1';

  // 1. On ops.kerd2sy.com: root "/" goes straight to dashboard (or login if signed out)
  if (host === OPS_HOST && pathname === '/') {
    return NextResponse.redirect(new URL(hasSession ? '/dashboard' : '/login', request.url));
  }

  // 2. Preserve public share-link redirect for non-approval investigation documents on all hosts
  if (pathname.startsWith('/dashboard') && !hasSession) {
    const invDetailMatch = pathname.match(/^\/dashboard\/investigation\/([^/]+)\/([^/]+)$/);
    if (invDetailMatch && invDetailMatch[1] !== 'approvals') {
      const publicUrl = new URL(
        `/doc/${invDetailMatch[1]}/${invDetailMatch[2]}${search}`,
        request.url
      );
      return NextResponse.redirect(publicUrl);
    }
  }

  // 3. When ENFORCE_OPS_HOST=true, hide admin routes (/dashboard, /login, /auth) from the public B2B domain
  if (
    ENFORCE_OPS_HOST &&
    host === PUBLIC_HOST &&
    (pathname.startsWith('/dashboard') || pathname === '/login' || pathname.startsWith('/auth'))
  ) {
    return NextResponse.rewrite(new URL('/_not-found', request.url));
  }

  // 4. Standard session guard for /dashboard/*
  if (pathname.startsWith('/dashboard') && !hasSession) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/auth/:path*', '/dashboard/:path*']
};
