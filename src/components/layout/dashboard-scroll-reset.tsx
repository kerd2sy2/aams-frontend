'use client';

import { useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Ensures every dashboard route transition renders from (0, 0) once the new
 * pathname commits, without visibly scrolling the previous page before navigation.
 */
export function resetDashboardScrollPosition() {
  if (typeof window === 'undefined') return;
  if (window.location.hash) return;

  window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;

  const mainEl = document.getElementById('main-content');
  if (mainEl && mainEl.scrollTop !== 0) {
    mainEl.scrollTop = 0;
  }
}

export function DashboardScrollReset() {
  const pathname = usePathname();
  const prevPathnameRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (prevPathnameRef.current === null) {
      prevPathnameRef.current = pathname;
      return;
    }
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    resetDashboardScrollPosition();
  }, [pathname]);

  return null;
}
