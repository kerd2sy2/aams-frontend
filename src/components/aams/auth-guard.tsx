'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  consumeOpsHandoff,
  isAuthenticated,
  setAdminUser,
  getAdminUser
} from '@/lib/aams/auth';
import { authApi } from '@/lib/aams/services';
import { DashboardShellSkeleton } from '@/components/aams/dashboard-skeleton';
import { normalizeDashboardPath } from '@/config/page-titles';

export function AuthGuard({
  children,
  defaultSidebarOpen = true
}: {
  children: React.ReactNode;
  defaultSidebarOpen?: boolean;
}) {
  const [ready, setReady] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    let handleFocus: (() => void) | null = null;

    const initAuth = async () => {
      await consumeOpsHandoff();
      if (cancelled) return;

      if (!isAuthenticated()) {
        const rawPath = typeof window !== 'undefined' ? window.location.pathname : '';
        const normPath = normalizeDashboardPath(rawPath);
        const invDetailMatch = normPath.match(/^\/investigation\/([^/]+)\/([^/]+)$/);
        if (invDetailMatch) {
          const type = invDetailMatch[1];
          const id = invDetailMatch[2];
          if (type !== 'approvals') {
            window.location.replace(`/doc/${type}/${id}${window.location.search}`);
            return;
          }
        }

        window.location.replace('/login');
        return;
      }

      // Immediately render if user is authenticated
      setReady(true);

      const syncUser = async () => {
        try {
          const meData = await authApi.me();
          if (meData) {
            const current = getAdminUser();
            const prevPerms = JSON.stringify(current?.permissions || []);
            const newPerms = JSON.stringify(meData.permissions || []);
            const roleChanged = current?.role !== meData.role;
            const configuredChanged =
              current?.permissions_configured !== meData.permissions_configured;

            setAdminUser(meData);
            if (prevPerms !== newPerms || roleChanged || configuredChanged) {
              window.dispatchEvent(new CustomEvent('admin_user_updated', { detail: meData }));
            }
          }
        } catch (err: any) {
          if (err?.response?.status === 401) {
            authApi.logout();
            window.location.replace('/login');
          }
        }
      };

      // Initial background sync
      syncUser();

      // Re-sync whenever user focuses the tab
      handleFocus = () => {
        syncUser();
      };
      window.addEventListener('focus', handleFocus);

      // Periodic live sync every 30 seconds while tab is active
      timer = setInterval(() => {
        if (document.visibilityState === 'visible') {
          syncUser();
        }
      }, 30000);
    };

    void initAuth();

    return () => {
      cancelled = true;
      if (handleFocus) window.removeEventListener('focus', handleFocus);
      if (timer) clearInterval(timer);
    };
  }, []);

  if (!ready) {
    return <DashboardShellSkeleton collapsed={!defaultSidebarOpen} />;
  }

  return <>{children}</>;
}
