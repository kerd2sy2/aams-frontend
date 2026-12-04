import React from 'react';
import type { Metadata } from 'next';
import { B2BLandingView } from '@/components/landing/b2b-landing-view';

type PublicBrandSettings = {
  site_name: string;
  logo_url: string;
};

async function getPublicSettings(): Promise<PublicBrandSettings> {
  const fallback: PublicBrandSettings = {
    site_name: 'AAMS Logistics',
    logo_url: '/logo.png'
  };

  try {
    const apiHost = process.env.API_HOST || 'http://127.0.0.1:8081';
    const res = await fetch(`${apiHost}/api/v1/settings/public`, {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(1500)
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    const payload = json?.data ?? json;
    return {
      site_name: payload?.site_name?.trim() || fallback.site_name,
      logo_url: payload?.logo_url?.trim() || fallback.logo_url
    };
  } catch {
    return fallback;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  return {
    metadataBase: new URL('https://aams.kerd2sy.com'),
    title: `${settings.site_name} - شريكك التشغيلي لأساطيل التوصيل`,
    description:
      'حلول تشغيل وإدارة أساطيل ومناديب التوصيل لمنصات التجارة والتوصيل السريع في المملكة العربية السعودية.',
    robots: {
      index: true,
      follow: true
    }
  };
}

export default async function LandingPage() {
  const settings = await getPublicSettings();

  return <B2BLandingView siteName={settings.site_name} logoUrl={settings.logo_url} />;
}
