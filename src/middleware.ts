import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'aams_session';
const OPS_HOST = (process.env.NEXT_PUBLIC_OPS_HOST || 'ops.kerd2sy.com').toLowerCase();
const PUBLIC_HOST = (process.env.NEXT_PUBLIC_SITE_HOST || 'aams.kerd2sy.com').toLowerCase();
const ENFORCE_OPS_HOST = process.env.ENFORCE_OPS_HOST === 'true';

const OPS_PASSTHROUGH_PREFIXES = ['/login', '/auth', '/doc', '/privacy', '/privacy-policy'];

function getRequestHost(request: NextRequest): string {
  const raw = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  return raw.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
}

function isOpsPassthrough(pathname: string): boolean {
  return OPS_PASSTHROUGH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = getRequestHost(request);
  const hasSession = request.cookies.get(SESSION_COOKIE_NAME)?.value === '1';

  // Preserve public share-link redirect for non-approval investigation documents on all hosts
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

  // 1. Operations Subdomain (ops.kerd2sy.com): clean root URLs without "/dashboard" prefix
  if (host === OPS_HOST) {
    if (isOpsPassthrough(pathname)) {
      return NextResponse.next();
    }

    // Redirect legacy /dashboard/* URLs to clean root URLs (e.g. /dashboard/work -> /work, /dashboard -> /)
    if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
      const cleanPath = pathname === '/dashboard' ? '/' : pathname.slice('/dashboard'.length);
      return NextResponse.redirect(new URL(`${cleanPath}${search}`, request.url));
    }

    // Require session for all dashboard routes on ops.kerd2sy.com
    if (!hasSession) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Rewrite clean root paths internally to /dashboard/*
    const internalPath = pathname === '/' ? '/dashboard' : `/dashboard${pathname}`;
    return NextResponse.rewrite(new URL(`${internalPath}${search}`, request.url));
  }

  // 2. Public B2B Domain (aams.kerd2sy.com): hide admin routes when ENFORCE_OPS_HOST=true
  if (
    ENFORCE_OPS_HOST &&
    host === PUBLIC_HOST &&
    (pathname.startsWith('/dashboard') || pathname === '/login' || pathname.startsWith('/auth'))
  ) {
    return NextResponse.rewrite(new URL('/_not-found', request.url));
  }

  // 3. Local dev / fallback: standard session guard for /dashboard/*
  if (pathname.startsWith('/dashboard') && !hasSession) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|api|uploads|favicon.ico|.*\\..*).*)']
};
