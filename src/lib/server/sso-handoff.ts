import crypto from 'node:crypto';
import type { NextResponse } from 'next/server';

export const SSO_HANDOFF_COOKIE = 'aams_sso';
export const SESSION_COOKIE_NAME = 'aams_session';
export const SHARED_COOKIE_ROOT = '.kerd2sy.com';
const HANDOFF_TTL_MS = 60_000;

export type SsoHandoffPayload = {
  access_token: string;
  refresh_token: string;
  admin: unknown;
};

declare global {
  var __aamsEphemeralSsoKey: Buffer | undefined;
}

function getEncryptionKey(): Buffer {
  const envSecret = process.env.SSO_COOKIE_SECRET?.trim();
  if (envSecret) {
    return crypto.createHash('sha256').update(envSecret, 'utf8').digest();
  }
  if (!globalThis.__aamsEphemeralSsoKey) {
    globalThis.__aamsEphemeralSsoKey = crypto.randomBytes(32);
  }
  return globalThis.__aamsEphemeralSsoKey;
}

export function normalizeRequestHost(rawHost: string | null): string {
  return (rawHost || '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
}

export function isKerd2syHost(host: string): boolean {
  return host === 'kerd2sy.com' || host.endsWith(SHARED_COOKIE_ROOT);
}

export function sealSsoPayload(payload: SsoHandoffPayload): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encoded = JSON.stringify({
    t: payload.access_token,
    r: payload.refresh_token,
    a: payload.admin ?? null,
    exp: Date.now() + HANDOFF_TTL_MS
  });
  const ciphertext = Buffer.concat([cipher.update(encoded, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString('base64url');
}

export function unsealSsoPayload(token: string): SsoHandoffPayload | null {
  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const ciphertext = raw.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted) as {
      t?: unknown;
      r?: unknown;
      a?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    if (typeof parsed.t !== 'string' || !parsed.t || typeof parsed.r !== 'string') return null;
    return {
      access_token: parsed.t,
      refresh_token: parsed.r,
      admin: parsed.a ?? null
    };
  } catch {
    return null;
  }
}

export function setLoginCookies(
  response: NextResponse,
  payload: SsoHandoffPayload,
  host: string,
  isHttps: boolean
): void {
  const shared = isKerd2syHost(host);
  const sealed = sealSsoPayload(payload);
  const cookieDomain = shared ? SHARED_COOKIE_ROOT : undefined;

  response.cookies.set(SESSION_COOKIE_NAME, '1', {
    path: '/',
    maxAge: 604800,
    sameSite: 'lax',
    secure: isHttps,
    httpOnly: false,
    ...(cookieDomain ? { domain: cookieDomain } : {})
  });

  response.cookies.set(SSO_HANDOFF_COOKIE, sealed, {
    path: '/',
    maxAge: 60,
    sameSite: 'lax',
    secure: isHttps,
    httpOnly: true,
    ...(cookieDomain ? { domain: cookieDomain } : {})
  });
}

export function clearSsoHandoffCookie(response: NextResponse, host: string, isHttps: boolean): void {
  response.cookies.set(SSO_HANDOFF_COOKIE, '', {
    path: '/',
    maxAge: 0,
    sameSite: 'lax',
    secure: isHttps,
    httpOnly: true
  });
  if (isKerd2syHost(host)) {
    response.cookies.set(SSO_HANDOFF_COOKIE, '', {
      path: '/',
      maxAge: 0,
      sameSite: 'lax',
      secure: isHttps,
      httpOnly: true,
      domain: SHARED_COOKIE_ROOT
    });
  }
}
