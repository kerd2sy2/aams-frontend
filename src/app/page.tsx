import React from 'react';
import type { Metadata } from 'next';
import { LandingNavbar } from '@/components/landing/landing-navbar';
import { LandingHero } from '@/components/landing/landing-hero';
import { LandingPartners } from '@/components/landing/landing-partners';
import { LandingAbout } from '@/components/landing/landing-about';
import { LandingFeatures } from '@/components/landing/landing-features';
import { LandingDownloadSection } from '@/components/landing/landing-download-section';
import { LandingFooter } from '@/components/landing/landing-footer';
import type { AppSettings } from '@/types/aams';

const OFFICIAL_PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.aams.manadeeb';

export const metadata: Metadata = {
  metadataBase: new URL('https://aams.kerd2sy.com'),
  title: 'AAMS Logistics | شركة أسطول التوصيل للخدمات اللوجستية',
  description:
    'شركة AAMS للخدمات اللوجستية - المنظومة التشغيلية المتكاملة لإدارة أساطيل التوصيل وتشغيل المناديب الميدانيين لمنصات نينجا وكيتا وهنجرستيشن بالمملكة العربية السعودية.',
  keywords: [
    'AAMS',
    'AAMS Logistics',
    'أسطول التوصيل',
    'تطبيق المناديب',
    'توصيل الطلبات',
    'نينجا',
    'كيتا',
    'هنجرستيشن',
    'Ninja',
    'Keeta',
    'HungerStation',
    'Google Play'
  ],
  openGraph: {
    title: 'AAMS Logistics | شركة أسطول التوصيل للخدمات اللوجستية',
    description:
      'المنظومة التشغيلية المتكاملة لإدارة أساطيل التوصيل وتشغيل المناديب الميدانيين لمنصات نينجا وكيتا وهنجرستيشن بالمملكة العربية السعودية.',
    url: 'https://aams.kerd2sy.com',
    siteName: 'AAMS Logistics',
    type: 'website',
    images: [
      {
        url: '/logo.png',
        width: 240,
        height: 240,
        alt: 'AAMS Logistics'
      }
    ]
  }
};

function normalizeAppUrl(url?: unknown): string {
  if (typeof url !== 'string' || !url.trim() || url.includes('id=com.aams.app')) {
    return OFFICIAL_PLAY_STORE_URL;
  }
  return url;
}

async function getPublicSettings(): Promise<AppSettings> {
  const fallback: AppSettings = {
    site_name: 'AAMS Logistics',
    logo_url: '/logo.png',
    app_download_url: OFFICIAL_PLAY_STORE_URL
  };

  try {
    const apiHost = process.env.API_HOST || 'http://localhost:8081';
    const res = await fetch(`${apiHost}/api/v1/settings/public`, {
      next: { revalidate: 30 }
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    return {
      site_name: data.site_name || fallback.site_name,
      logo_url: data.logo_url || fallback.logo_url,
      app_download_url: normalizeAppUrl(data.app_download_url)
    };
  } catch {
    return fallback;
  }
}

export default async function LandingPage() {
  const settings = await getPublicSettings();
  const logoUrl = settings.logo_url || '/logo.png';
  const appUrl = normalizeAppUrl(settings.app_download_url);

  return (
    <div
      dir='rtl'
      className='min-h-screen bg-[#090a0f] text-slate-800 selection:bg-orange-500/20 selection:text-orange-600 antialiased overflow-x-clip font-sans'
    >
      {/* 1. Floating Glass Navbar + Scroll Progress Indicator */}
      <LandingNavbar logoUrl={logoUrl} siteName={settings.site_name} />

      {/* Main Content */}
      <main>
        {/* 2. Dark Luxury Hero with Scroll Parallax Cockpit & 3-Platform Trust Strip */}
        <LandingHero />

        {/* 3. Delivery Partners Showcase (Ninja, Keeta, HungerStation) + Marquee */}
        <LandingPartners />

        {/* 4. Scroll-Driven 4-Step Operational Journey Timeline */}
        <LandingAbout />

        {/* 5. Dark Asymmetric Bento Grid Features */}
        <LandingFeatures />

        {/* 6. Download Section with QR Code & Direct Google Play Link */}
        <LandingDownloadSection appUrl={appUrl} logoUrl={logoUrl} />
      </main>

      {/* 7. Structured Dark Footer */}
      <LandingFooter logoUrl={logoUrl} siteName={settings.site_name} appUrl={appUrl} />
    </div>
  );
}
