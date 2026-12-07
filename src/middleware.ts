import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'aams_session';
const ACCESS_TOKEN_COOKIE = 'aams_access_token';
const OPS_HOST = (process.env.NEXT_PUBLIC_OPS_HOST || 'ops.kerd2sy.com').toLowerCase();
const PUBLIC_HOST = (process.env.NEXT_PUBLIC_SITE_HOST || 'aams.kerd2sy.com').toLowerCase();
const ENFORCE_OPS_HOST = process.env.ENFORCE_OPS_HOST === 'true';

const ALLOWED_HOSTS = new Set([OPS_HOST, PUBLIC_HOST, 'localhost', '127.0.0.1']);
const OPS_PASSTHROUGH_PREFIXES = ['/login', '/auth', '/doc', '/privacy', '/privacy-policy'];

function normalizeHost(raw: string): string {
  const cleaned = raw.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
  return /^[a-z0-9.-]+$/.test(cleaned) ? cleaned : '';
}

function getRequestHost(request: NextRequest): string {
  // Prefer request.nextUrl.hostname / host header safely instead of trusting raw x-forwarded-host
  const hostHeader = normalizeHost(request.headers.get('host') || '');
  if (hostHeader && ALLOWED_HOSTS.has(hostHeader)) {
    return hostHeader;
  }
  const urlHost = normalizeHost(request.nextUrl.hostname || '');
  if (urlHost && ALLOWED_HOSTS.has(urlHost)) {
    return urlHost;
  }
  return hostHeader || urlHost;
}

function buildSafeRedirectUrl(rawPath: string, search: string, request: NextRequest): URL {
  // Strip all leading slashes and backslashes to prevent protocol-relative open redirects (e.g. //evil.com or /\evil.com)
  const stripped = rawPath.replace(/^[\\/]+/, '');
  const safePath = `/${stripped}`;
  const targetUrl = new URL(`${safePath}${search}`, request.nextUrl.origin);
  if (targetUrl.origin !== request.nextUrl.origin) {
    return new URL('/', request.nextUrl.origin);
  }
  return targetUrl;
}

function isOpsPassthrough(pathname: string): boolean {
  return OPS_PASSTHROUGH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isValidJwtCookie(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 4096) return false;
  const segments = trimmed.split('.');
  return segments.length === 3 && segments.every((segment) => /^[A-Za-z0-9_-]+$/.test(segment));
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = getRequestHost(request);
  const hasAccessToken = isValidJwtCookie(request.cookies.get(ACCESS_TOKEN_COOKIE)?.value);
  const hasLegacySession = request.cookies.get(SESSION_COOKIE_NAME)?.value === '1';
  const hasSession = hasAccessToken || hasLegacySession;

  // Preserve public share-link redirect for non-approval investigation documents on all hosts
  if (pathname.startsWith('/dashboard') && !hasSession) {
    const invDetailMatch = pathname.match(/^\/dashboard\/investigation\/([^/]+)\/([^/]+)$/);
    if (invDetailMatch && invDetailMatch[1] !== 'approvals') {
      const publicUrl = buildSafeRedirectUrl(
        `/doc/${invDetailMatch[1]}/${invDetailMatch[2]}`,
        search,
        request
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
      return NextResponse.redirect(buildSafeRedirectUrl(cleanPath, search, request));
    }

    // Require session for all dashboard routes on ops.kerd2sy.com
    if (!hasSession) {
      return NextResponse.redirect(buildSafeRedirectUrl('/login', '', request));
    }

    // Rewrite clean root paths internally to /dashboard/*
    const safeInternalSuffix = pathname.replace(/^[\\/]+/, '');
    const internalPath =
      safeInternalSuffix === '' ? '/dashboard' : `/dashboard/${safeInternalSuffix}`;
    return NextResponse.rewrite(buildSafeRedirectUrl(internalPath, search, request));
  }

  // 2. Public B2B Domain (aams.kerd2sy.com): hide admin routes when ENFORCE_OPS_HOST=true
  if (
    ENFORCE_OPS_HOST &&
    host === PUBLIC_HOST &&
    (pathname.startsWith('/dashboard') || pathname === '/login' || pathname.startsWith('/auth'))
  ) {
    return NextResponse.rewrite(buildSafeRedirectUrl('/_not-found', '', request));
  }

  // 3. Local dev / fallback: standard session guard for /dashboard/*
  if (pathname.startsWith('/dashboard') && !hasSession) {
    return NextResponse.redirect(buildSafeRedirectUrl('/login', '', request));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/|__nextjs|api/|uploads/|favicon.ico|.*\\..*).*)']
};
