import { NextRequest, NextResponse } from 'next/server';
import { isKerd2syHost, normalizeRequestHost, SHARED_COOKIE_ROOT } from '@/lib/server/sso-handoff';

export const dynamic = 'force-dynamic';

const ACCESS_TOKEN_COOKIE = 'aams_access_token';
const SESSION_COOKIE_NAME = 'aams_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate'
};

function isValidJwtString(token: unknown): token is string {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed || trimmed.length > 4096) return false;
  const segments = trimmed.split('.');
  if (segments.length !== 3) return false;
  return segments.every((segment) => /^[A-Za-z0-9_-]+$/.test(segment));
}

export async function POST(req: NextRequest) {
  let body: { access_token?: unknown; refresh_token?: unknown };
  try {
    body = (await req.json()) as { access_token?: unknown; refresh_token?: unknown };
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (!isValidJwtString(body?.access_token)) {
    return NextResponse.json(
      { error: 'Invalid or missing access_token' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const host = normalizeRequestHost(req.headers.get('x-forwarded-host') || req.headers.get('host'));
  const cookieDomain = isKerd2syHost(host) ? SHARED_COOKIE_ROOT : undefined;
  const isSecure = process.env.NODE_ENV === 'production';

  const response = NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });

  response.cookies.set(ACCESS_TOKEN_COOKIE, body.access_token.trim(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isSecure,
    maxAge: SESSION_MAX_AGE_SECONDS,
    ...(cookieDomain ? { domain: cookieDomain } : {})
  });

  response.cookies.set(SESSION_COOKIE_NAME, '1', {
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
    secure: isSecure,
    maxAge: SESSION_MAX_AGE_SECONDS,
    ...(cookieDomain ? { domain: cookieDomain } : {})
  });

  return response;
}

export async function DELETE(req: NextRequest) {
  const host = normalizeRequestHost(req.headers.get('x-forwarded-host') || req.headers.get('host'));
  const isShared = isKerd2syHost(host);
  const isSecure = process.env.NODE_ENV === 'production';

  const response = NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });

  response.cookies.set(ACCESS_TOKEN_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isSecure,
    maxAge: 0,
    ...(isShared ? { domain: SHARED_COOKIE_ROOT } : {})
  });

  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
    secure: isSecure,
    maxAge: 0,
    ...(isShared ? { domain: SHARED_COOKIE_ROOT } : {})
  });

  if (isShared) {
    const secureAttr = isSecure ? '; Secure' : '';
    response.headers.append(
      'Set-Cookie',
      `${ACCESS_TOKEN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secureAttr}`
    );
    response.headers.append(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secureAttr}`
    );
  }

  return response;
}
