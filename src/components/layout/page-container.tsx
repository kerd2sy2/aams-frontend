'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Heading } from '../ui/heading';
import { useLocale } from '@/components/layout/locale-provider';
import { PAGE_TITLES } from '@/config/page-titles';
import type { InfobarContent } from '@/components/ui/infobar';

function PageSkeleton() {
  return (
    <div
      role='status'
      aria-label='Loading page'
      className='flex flex-1 flex-col gap-4'
    >
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='h-7 w-40 animate-pulse rounded-lg bg-muted' />
        <div className='flex items-center gap-2'>
          <div className='h-10 w-28 animate-pulse rounded-xl bg-muted md:h-9' />
          <div className='h-10 w-24 animate-pulse rounded-xl bg-muted md:h-9' />
        </div>
      </div>
      <div className='flex-1 rounded-[22px] border border-border bg-card p-5'>
        <div className='mb-4 flex items-center justify-between gap-3 border-b border-border/60 pb-3'>
          <div className='h-4 w-28 animate-pulse rounded bg-muted' />
          <div className='h-4 w-20 animate-pulse rounded bg-muted' />
          <div className='hidden h-4 w-24 animate-pulse rounded bg-muted sm:block' />
          <div className='hidden h-4 w-20 animate-pulse rounded bg-muted md:block' />
          <div className='h-4 w-16 animate-pulse rounded bg-muted' />
        </div>
        <div className='space-y-3'>
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className='flex items-center justify-between gap-3 py-1.5'>
              <div className='flex items-center gap-2.5'>
                <div className='size-9 shrink-0 animate-pulse rounded-full bg-muted' />
                <div className='space-y-1.5'>
                  <div className='h-3.5 w-32 animate-pulse rounded bg-muted' />
                  <div className='h-3 w-20 animate-pulse rounded bg-muted/70' />
                </div>
              </div>
              <div className='h-6 w-20 animate-pulse rounded-full bg-muted' />
              <div className='hidden h-4 w-24 animate-pulse rounded bg-muted sm:block' />
              <div className='hidden h-4 w-16 animate-pulse rounded bg-muted md:block' />
              <div className='h-8 w-16 animate-pulse rounded-lg bg-muted' />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PageContainer({
  children,
  isLoading = false,
  access = true,
  accessFallback,
  pageTitle,
  pageDescription,
  infoContent,
  pageHeaderAction
}: {
  children: React.ReactNode;
  isLoading?: boolean;
  access?: boolean;
  accessFallback?: React.ReactNode;
  pageTitle?: string;
  pageDescription?: string;
  infoContent?: InfobarContent;
  pageHeaderAction?: React.ReactNode;
}) {
  const pathname = usePathname();
  const { t, dir, locale } = useLocale();

  if (!access) {
    return (
      <div role='status' className='flex flex-1 items-center justify-center p-4 md:px-6'>
        {accessFallback ?? (
          <div className='text-muted-foreground text-center text-lg'>
            {t('You do not have access to this page.', 'You do not have access to this page.')}
          </div>
        )}
      </div>
    );
  }

  const content = isLoading ? <PageSkeleton /> : children;

  const hasHeader = pageTitle || pageHeaderAction;

  // Prefer unified route title for exact routes; keep custom dynamic titles (e.g. employee name) intact
  const cleanPath = pathname && pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname || '';
  const exactRouteTitle =
    PAGE_TITLES[cleanPath]?.[locale] ?? PAGE_TITLES[`/dashboard${cleanPath}`]?.[locale];
  const translatedTitle = pageTitle ? exactRouteTitle || t(pageTitle, pageTitle) : '';

  return (
    <div
      className='animate-in fade-in-0 duration-200 flex min-w-0 w-full max-w-full flex-1 flex-col px-3 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-4 md:px-6 md:pt-4'
      dir={dir}
    >
      {hasHeader && (
        <div className='mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <Heading title={translatedTitle} description='' infoContent={infoContent} />
          {pageHeaderAction && (
            <div className='flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto'>
              {pageHeaderAction}
            </div>
          )}
        </div>
      )}
      {content}
    </div>
  );
}
