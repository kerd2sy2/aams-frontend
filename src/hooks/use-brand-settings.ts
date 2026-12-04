'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/lib/aams/services';

const DEFAULT_LOGO = '/logo.png';
const DEFAULT_SITE_NAME = 'AAMS LOGISTICS';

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
  const { logoUrl } = useBrandSettings();

  useEffect(() => {
    if (typeof document === 'undefined' || !logoUrl) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    if (link.href !== logoUrl) {
      link.href = logoUrl;
    }
  }, [logoUrl]);

  return null;
}
