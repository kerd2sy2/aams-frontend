'use client';

import type { Admin } from '@/types/aams';

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const ADMIN_USER_KEY = 'admin_user';
const SESSION_COOKIE_NAME = 'aams_session';
const SHARED_COOKIE_ROOT = '.kerd2sy.com';

function isKerd2syDomain(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'kerd2sy.com' || host.endsWith(SHARED_COOKIE_ROOT);
}

export function setSessionCookie(active: boolean): void {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  const sharedDomain = isKerd2syDomain() ? `; Domain=${SHARED_COOKIE_ROOT}` : '';

  if (active) {
    document.cookie = `${SESSION_COOKIE_NAME}=1; Path=/; Max-Age=604800; SameSite=Lax${secure}${sharedDomain}`;
  } else {
    document.cookie = `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    if (sharedDomain) {
      document.cookie = `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secure}${sharedDomain}`;
    }
  }
}

export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  setSessionCookie(true);
}

export function setAdminUser(admin: Admin): void {
  localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(admin));
}

export function getAdminUser(): Admin | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    return raw ? (JSON.parse(raw) as Admin) : null;
  } catch {
    return null;
  }
}

export function clearAuth(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
  setSessionCookie(false);
}

export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  const hasToken = Boolean(localStorage.getItem(ACCESS_TOKEN_KEY));
  if (hasToken && !document.cookie.includes(`${SESSION_COOKIE_NAME}=1`)) {
    setSessionCookie(true);
  }
  return hasToken;
}

function encodeHandoffPayload(accessToken: string, refreshToken: string): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ t: accessToken, r: refreshToken }));
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeHandoffPayload(encoded: string): { t: string; r: string } | null {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { t?: unknown; r?: unknown };
    if (typeof parsed.t === 'string' && parsed.t && typeof parsed.r === 'string') {
      return { t: parsed.t, r: parsed.r };
    }
  } catch {
    // Ignore malformed hash handoff
  }
  return null;
}

/**
 * Transfers verified login tokens to the isolated ops subdomain via URL fragment (#_s=...)
 * using the portal_origin returned server-side upon valid authentication.
 */
export function buildOpsRedirectUrl(
  accessToken: string,
  refreshToken: string,
  portalOrigin?: string
): string {
  setSessionCookie(true);
  const payload = encodeHandoffPayload(accessToken, refreshToken);
  const base = (portalOrigin || window.location.origin).replace(/\/+$/, '');
  return `${base}/#_s=${payload}`;
}

/**
 * Consumes a one-time URL fragment handoff when arriving on the ops subdomain and strips
 * the fragment immediately from browser history.
 */
export function consumeOpsHandoff(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash;
  if (!hash || !hash.startsWith('#_s=')) return false;

  const parsed = decodeHandoffPayload(hash.slice(4));
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  if (!parsed) return false;

  setTokens(parsed.t, parsed.r);
  return true;
}
