import { NextRequest, NextResponse } from 'next/server';
import {
  clearSsoHandoffCookie,
  normalizeRequestHost,
  SSO_HANDOFF_COOKIE,
  unsealSsoPayload
} from '@/lib/server/sso-handoff';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const host = normalizeRequestHost(req.headers.get('x-forwarded-host') || req.headers.get('host'));
  const proto = req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '');
  const isHttps = proto === 'https';

  const rawCookie = req.cookies.get(SSO_HANDOFF_COOKIE)?.value;
  if (!rawCookie) {
    return NextResponse.json({ active: false }, { status: 200 });
  }

  const payload = unsealSsoPayload(rawCookie);
  const res = payload
    ? NextResponse.json(
        {
          active: true,
          access_token: payload.access_token,
          refresh_token: payload.refresh_token,
          admin: payload.admin
        },
        {
          status: 200,
          headers: { 'Cache-Control': 'private, no-store, no-cache, must-revalidate' }
        }
      )
    : NextResponse.json({ active: false }, { status: 200 });

  // Single-use: wipe the short-lived HttpOnly cookie immediately upon consumption
  clearSsoHandoffCookie(res, host, isHttps);
  return res;
}
