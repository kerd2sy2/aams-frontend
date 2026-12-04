'use client';
import React from 'react';
import { ActiveThemeProvider } from '../themes/active-theme';
import QueryProvider from './query-provider';
import { LocaleProvider } from './locale-provider';
import { ErrorCapture } from '@/components/aams/error-capture';
import { BrandFaviconSync } from '@/hooks/use-brand-settings';
import type { Locale } from '@/lib/i18n';

export default function Providers({
  activeThemeValue,
  initialLocale,
  children
}: {
  activeThemeValue: string;
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  return (
    <ActiveThemeProvider initialTheme={activeThemeValue}>
      <LocaleProvider initialLocale={initialLocale}>
        <QueryProvider>
          <BrandFaviconSync />
          <ErrorCapture />
          {children}
        </QueryProvider>
      </LocaleProvider>
    </ActiveThemeProvider>
  );
}
