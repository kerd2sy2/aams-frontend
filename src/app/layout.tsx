import Providers from '@/components/layout/providers';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from '@/components/themes/font.config';
import { DEFAULT_THEME, THEMES } from '@/components/themes/theme.config';
import ThemeProvider from '@/components/themes/theme-provider';
import { cn } from '@/lib/utils';
import { DEFAULT_LOCALE, LOCALE_COOKIE, type Locale } from '@/lib/i18n';
import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import NextTopLoader from 'nextjs-toploader';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import '../styles/globals.css';

async function fetchBrandSiteName(): Promise<string> {
  const apiHost = process.env.API_HOST || 'http://127.0.0.1:8081';
  try {
    const res = await fetch(`${apiHost}/api/v1/settings/public`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(1000)
    });
    if (res.ok) {
      const json = await res.json();
      const name = json?.data?.site_name?.trim();
      if (name) return name;
    }
  } catch {
    // Fallback silently to default brand name
  }
  return 'AAMS';
}

export async function generateMetadata(): Promise<Metadata> {
  const siteName = await fetchBrandSiteName();
  return {
    title: siteName,
    description: 'نظام إدارة ومتابعة مناديب التوصيل والأسطول',
    robots: {
      index: false,
      follow: false
    }
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#09090b' }
  ]
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const activeThemeValue = cookieStore.get('active_theme')?.value;
  const isValidTheme = THEMES.some((t) => t.value === activeThemeValue);
  const themeToApply = isValidTheme ? activeThemeValue! : DEFAULT_THEME;

  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale: Locale = localeCookie === 'en' ? 'en' : DEFAULT_LOCALE;
  const dir = locale === 'en' ? 'ltr' : 'rtl';

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning data-theme={themeToApply}>
      <body className={cn('bg-background font-sans antialiased', fontVariables)}>
        <NextTopLoader color='var(--primary)' showSpinner={false} />
        <NuqsAdapter>
          <ThemeProvider
            attribute='class'
            defaultTheme='system'
            enableSystem
            disableTransitionOnChange
            enableColorScheme
          >
            <Providers activeThemeValue={themeToApply} initialLocale={locale}>
              <Toaster />
              {children}
            </Providers>
          </ThemeProvider>
        </NuqsAdapter>
      </body>
    </html>
  );
}