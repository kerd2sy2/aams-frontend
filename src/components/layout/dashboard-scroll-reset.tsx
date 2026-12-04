'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Ensures every dashboard route transition starts cleanly from the top (0, 0).
 * Needed because the shared sticky header inside SidebarInset can prevent
 * Next.js App Router from resetting window.scrollY on nested route changes.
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

  useEffect(() => {
    if (prevPathnameRef.current === null) {
      prevPathnameRef.current = pathname;
      return;
    }
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    resetDashboardScrollPosition();
    const rafId = requestAnimationFrame(() => {
      resetDashboardScrollPosition();
    });
    const timerId = window.setTimeout(() => {
      resetDashboardScrollPosition();
    }, 80);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [pathname]);

  return null;
}
