'use client';

import type { Admin } from '@/types/aams';
import { getOfflineDB } from './offline-db';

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

function syncHttpOnlySession(accessToken: string, refreshToken?: string): void {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  void fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    cache: 'no-store',
    keepalive: true,
    body: JSON.stringify({
      access_token: accessToken,
      ...(refreshToken ? { refresh_token: refreshToken } : {})
    })
  }).catch(() => {});
}

function clearHttpOnlySession(): void {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  void fetch('/api/auth/session', {
    method: 'DELETE',
    credentials: 'same-origin',
    cache: 'no-store',
    keepalive: true
  }).catch(() => {});
}

export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  setSessionCookie(true);
  syncHttpOnlySession(accessToken, refreshToken);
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
  if (typeof window !== 'undefined') {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
    localStorage.removeItem('aams_error_log');
    try {
      void getOfflineDB()
        .clearAll()
        .catch(() => {});
    } catch {
      // Ignore IndexedDB unavailability (e.g. restricted browsing modes)
    }
  }
  setSessionCookie(false);
  clearHttpOnlySession();
}

export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  const hasToken = Boolean(localStorage.getItem(ACCESS_TOKEN_KEY));
  if (hasToken && !document.cookie.includes(`${SESSION_COOKIE_NAME}=1`)) {
    setSessionCookie(true);
  }
  return hasToken;
}

/**
 * Strips any legacy URL fragment if present so no sensitive data lingers in the address bar.
 */
export function stripLegacyAuthFragment(): void {
  if (typeof window === 'undefined') return;
  if (window.location.hash && window.location.hash.startsWith('#_s=')) {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}

/**
 * Returns a clean root URL on the isolated ops subdomain with zero tokens or fragments in the URL.
 * Actual token transfer happens via short-lived HttpOnly encrypted cookie on .kerd2sy.com.
 */
export function buildOpsRedirectUrl(portalOrigin?: string): string {
  setSessionCookie(true);
  const base = (portalOrigin || window.location.origin).replace(/\/+$/, '');
  return `${base}/`;
}

/**
 * Consumes the one-time HttpOnly encrypted handoff cookie on the ops subdomain over same-origin
 * HTTPS JSON without exposing any token in the URL or Browser History.
 */
export async function consumeOpsHandoff(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  stripLegacyAuthFragment();

  try {
    const res = await fetch('/api/auth/handoff', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store'
    });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      active?: boolean;
      access_token?: string;
      refresh_token?: string;
      admin?: Admin | null;
    };
    if (!data?.active || !data.access_token || !data.refresh_token) {
      return false;
    }
    setTokens(data.access_token, data.refresh_token);
    if (data.admin) {
      setAdminUser(data.admin);
    }
    return true;
  } catch {
    return false;
  }
}
