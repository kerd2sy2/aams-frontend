'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/lib/aams/services';
import { useLocale } from '@/components/layout/locale-provider';
import { getPageTitle } from '@/config/page-titles';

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

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const pageTitle = getPageTitle(pathname || '/', locale);
    const expectedTitle = pageTitle ? `${siteName} - ${pageTitle}` : siteName;

    const applyTitle = () => {
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
    };

    applyTitle();

    // Next.js App Router may re-apply root metadata on same-route Link clicks or RSC refreshes.
    // Watch <head> so the unified "{siteName} - {pageTitle}" title is always preserved.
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
