'use client';

import { useEffect, useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/lib/aams/services';
import { useLocale } from '@/components/layout/locale-provider';
import { getPageTitle } from '@/config/page-titles';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const DEFAULT_LOGO = '/logo.png';
const DEFAULT_SITE_NAME = 'AAMS';

export function useBrandSettings() {
  const { data } = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => settingsApi.getPublic(),
    staleTime: 5 * 60 * 1000
  });

  const logoUrl = data?.logo_url?.trim() || DEFAULT_LOGO;
  const siteName = data?.site_name?.trim() || DEFAULT_SITE_NAME;

  return {
    logoUrl,
    siteName,
    appDownloadUrl: data?.app_download_url?.trim() || '',
    raw: data
  };
}

export function BrandFaviconSync() {
  const { logoUrl, siteName } = useBrandSettings();
  const pathname = usePathname();
  const { locale } = useLocale();

  useIsomorphicLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    const isOpsHost =
      window.location.hostname.toLowerCase() ===
      (process.env.NEXT_PUBLIC_OPS_HOST || 'ops.kerd2sy.com').toLowerCase();
    const pageTitle = getPageTitle(pathname || '/', locale, isOpsHost);
    const expectedTitle = pageTitle ? `${siteName} - ${pageTitle}` : siteName;

    const applyTitle = () => {
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
    };

    applyTitle();

    const observer = new MutationObserver(() => {
      applyTitle();
    });
    observer.observe(document.head, {
      subtree: true,
      childList: true,
      characterData: true
    });

    return () => observer.disconnect();
  }, [siteName, pathname, locale]);

  useEffect(() => {
    if (typeof document === 'undefined' || !logoUrl) return;
    const existingIcons = Array.from(
      document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']")
    );
    let primary = existingIcons[0];
    for (let i = 1; i < existingIcons.length; i++) {
      existingIcons[i].remove();
    }
    if (!primary) {
      primary = document.createElement('link');
      primary.rel = 'icon';
      document.head.appendChild(primary);
    }
    if (primary.getAttribute('href') !== logoUrl) {
      primary.href = logoUrl;
    }
  }, [logoUrl]);

  return null;
}
