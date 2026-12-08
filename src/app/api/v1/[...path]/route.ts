import { NextRequest, NextResponse } from 'next/server';
import {
  isKerd2syHost,
  normalizeRequestHost,
  setLoginCookies,
  SHARED_COOKIE_ROOT
} from '@/lib/server/sso-handoff';

export const dynamic = 'force-dynamic';

function isUnsafePathSegment(segment: string): boolean {
  if (!segment) return false;
  if (segment === '..' || segment.includes('\\') || /%2e|%5c|%2f/i.test(segment)) {
    return true;
  }
  try {
    const decoded = decodeURIComponent(segment);
    if (
      decoded === '..' ||
      decoded.includes('..') ||
      decoded.includes('\\') ||
      decoded.includes('/')
    ) {
      return true;
    }
  } catch {
    return true;
  }
  return false;
}

async function proxyRequest(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (path.some(isUnsafePathSegment)) {
    return NextResponse.json({ error: 'مسار الطلب غير صالح' }, { status: 400 });
  }
  const rawApiHost = (process.env.API_HOST || 'http://127.0.0.1:8081').replace(/\/+$/, '');
  const apiHost = rawApiHost.replace('://localhost:', '://127.0.0.1:');
  const search = req.nextUrl.search || '';
  const targetUrl = `${apiHost}/api/v1/${path.join('/')}${search}`;

  const headers = new Headers();
  const forwardHeaders = [
    'authorization',
    'content-type',
    'accept',
    'cookie',
    'x-branch-id',
    'x-request-id',
    'cf-connecting-ip',
    'x-forwarded-for',
    'x-real-ip'
  ];
  for (const name of forwardHeaders) {
    const val = req.headers.get(name);
    if (val) headers.set(name, val);
  }

  if (!headers.has('authorization')) {
    const cookieToken = req.cookies.get('aams_access_token')?.value?.trim();
    if (cookieToken) {
      headers.set('authorization', `Bearer ${cookieToken}`);
    }
  }

  const method = req.method.toUpperCase();
  const hasBody = !['GET', 'HEAD'].includes(method);
  const body = hasBody ? await req.arrayBuffer() : undefined;

  try {
    let upstream: Response;
    const isIdempotent = method === 'GET' || method === 'HEAD';
    try {
      upstream = await fetch(targetUrl, {
        method,
        headers,
        body: body && body.byteLength > 0 ? body : undefined,
        cache: 'no-store'
      });
    } catch (firstErr) {
      if (!isIdempotent) throw firstErr;
      await new Promise((resolve) => setTimeout(resolve, 150));
      upstream = await fetch(targetUrl, {
        method,
        headers,
        body: body && body.byteLength > 0 ? body : undefined,
        cache: 'no-store'
      });
    }

    const respHeaders = new Headers();
    const ct = upstream.headers.get('content-type');
    if (ct) respHeaders.set('content-type', ct);
    const cd = upstream.headers.get('content-disposition');
    if (cd) respHeaders.set('content-disposition', cd);
    const setCookie = upstream.headers.get('set-cookie');
    if (setCookie) respHeaders.set('set-cookie', setCookie);

    // Transfer session cleanly via HttpOnly encrypted cookie on .kerd2sy.com (zero tokens in URL)
    if (method === 'POST' && path.join('/') === 'login' && upstream.ok) {
      const json = (await upstream.json()) as Record<string, unknown>;
      const reqHost = normalizeRequestHost(
        req.headers.get('x-forwarded-host') || req.headers.get('host')
      );
      const proto = req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '');
      const isHttps = proto === 'https';

      if (isKerd2syHost(reqHost)) {
        const opsHost = (
          process.env.OPS_HOST ||
          process.env.NEXT_PUBLIC_OPS_HOST ||
          'ops.kerd2sy.com'
        )
          .trim()
          .toLowerCase();
        json.portal_origin = `https://${opsHost}`;
      }

      const response = NextResponse.json(json, {
        status: upstream.status,
        headers: { 'Cache-Control': 'private, no-store, no-cache, must-revalidate' }
      });

      if (typeof json.access_token === 'string' && typeof json.refresh_token === 'string') {
        setLoginCookies(
          response,
          {
            access_token: json.access_token,
            refresh_token: json.refresh_token,
            admin: json.admin ?? null
          },
          reqHost,
          isHttps
        );
        const cookieDomain = isKerd2syHost(reqHost) ? SHARED_COOKIE_ROOT : undefined;
        response.cookies.set('aams_access_token', json.access_token.trim(), {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          secure: process.env.NODE_ENV === 'production' || isHttps,
          maxAge: 604800,
          ...(cookieDomain ? { domain: cookieDomain } : {})
        });
      }

      return response;
    }

    // Stream upstream body directly instead of double-buffering in Node RAM
    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: respHeaders
    });
  } catch {
    return NextResponse.json(
      { error: 'تعذر الاتصال بالسيرفر، يرجى المحاولة لاحقاً' },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
