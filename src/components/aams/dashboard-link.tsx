'use client';

import React, { forwardRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { resolveDashboardHref } from '@/config/page-titles';
import { resetDashboardScrollPosition } from '@/components/layout/dashboard-scroll-reset';
import { cn } from '@/lib/utils';

const EMPLOYEE_ORDERS_INTENT_KEY = 'aams_employee_orders_intent';

export interface EmployeeOrdersIntent {
  employeeId?: string;
  search?: string;
}

export function setEmployeeOrdersIntent(intent: EmployeeOrdersIntent): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(EMPLOYEE_ORDERS_INTENT_KEY, JSON.stringify(intent));
  } catch {
    // Ignore storage quota errors
  }
}

export function consumeEmployeeOrdersIntent(): EmployeeOrdersIntent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(EMPLOYEE_ORDERS_INTENT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(EMPLOYEE_ORDERS_INTENT_KEY);
    const parsed = JSON.parse(raw) as EmployeeOrdersIntent;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export interface DashboardLinkProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'onClick' | 'onKeyDown'> {
  href: string;
  replace?: boolean;
  prefetch?: boolean;
  target?: string;
  rel?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
  children: React.ReactNode;
}

/**
 * Clean client-side navigation trigger for the dashboard.
 * Renders without a native `<a href>` attribute so browsers do not display
 * the bottom-left status-bar URL preview tooltip across the dashboard UI.
 */
export const DashboardLink = forwardRef<HTMLSpanElement, DashboardLinkProps>(
  function DashboardLink(
    {
      href,
      replace = false,
      prefetch = true,
      target,
      rel: _rel,
      className,
      onClick,
      onKeyDown,
      onMouseEnter,
      onFocus,
      children,
      ...rest
    },
    ref
  ) {
    const router = useRouter();
    const isExternal = /^https?:\/\//i.test(href);
    const resolvedHref = isExternal ? href : resolveDashboardHref(href);

    const navigate = useCallback(
      (openInNewTab = false) => {
        if (!resolvedHref || resolvedHref === '#') return;
        if (openInNewTab || target === '_blank' || isExternal) {
          if (target === '_blank' || openInNewTab) {
            window.open(resolvedHref, '_blank', 'noopener,noreferrer');
            return;
          }
          window.location.assign(resolvedHref);
          return;
        }
        if (replace) {
          resetDashboardScrollPosition();
          router.replace(resolvedHref);
        } else {
          resetDashboardScrollPosition();
          router.push(resolvedHref);
        }
      },
      [isExternal, replace, resolvedHref, router, target]
    );

    const handlePrefetch = useCallback(() => {
      if (!prefetch || isExternal || target === '_blank' || !resolvedHref) return;
      router.prefetch(resolvedHref);
    }, [isExternal, prefetch, resolvedHref, router, target]);

    return (
      <span
        ref={ref}
        role='link'
        tabIndex={0}
        {...rest}
        className={cn('cursor-pointer', className)}
        onMouseEnter={(e) => {
          onMouseEnter?.(e);
          handlePrefetch();
        }}
        onFocus={(e) => {
          onFocus?.(e);
          handlePrefetch();
        }}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          navigate(e.metaKey || e.ctrlKey || e.button === 1);
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.defaultPrevented) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate(e.metaKey || e.ctrlKey);
          }
        }}
      >
        {children}
      </span>
    );
  }
);
