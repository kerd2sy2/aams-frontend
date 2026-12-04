'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import {
  getPageTitle,
  isOpsHostClient,
  resolveDashboardHref
} from '@/config/page-titles';
import { useLocale } from '@/components/layout/locale-provider';

type BreadcrumbItem = {
  title: string;
  link: string;
};

export function useBreadcrumbs() {
  const pathname = usePathname();
  const { locale } = useLocale();

  const breadcrumbs = useMemo(() => {
    const isOps = isOpsHostClient();
    const segments = pathname.split('/').filter(Boolean);
    return segments.map((segment, index) => {
      const path = `/${segments.slice(0, index + 1).join('/')}`;
      const unifiedTitle = getPageTitle(path, locale, isOps);
      const fallbackTitle = segment
        .replace(/[-_]/g, ' ')
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      return {
        title: unifiedTitle || fallbackTitle,
        link: resolveDashboardHref(path)
      } satisfies BreadcrumbItem;
    });
  }, [pathname, locale]);

  return breadcrumbs;
}
