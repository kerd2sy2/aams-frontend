'use client';

import type { Admin } from '@/types/aams';

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const ADMIN_USER_KEY = 'admin_user';
const SESSION_COOKIE_NAME = 'aams_session';

function setSessionCookie(active: boolean): void {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  if (active) {
    document.cookie = `${SESSION_COOKIE_NAME}=1; Path=/; Max-Age=604800; SameSite=Lax${secure}`;
  } else {
    document.cookie = `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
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
