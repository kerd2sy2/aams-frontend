'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { normalizeDashboardPath } from '@/config/page-titles';

const BAR_HEIGHTS = [
  46, 72, 58, 84, 64, 92, 52, 76, 68, 88, 60, 42, 78, 82, 54, 70, 62, 48
];

const SIDEBAR_ITEMS: { width: string; hasChevron?: boolean }[] = [
  { width: 'w-20' },
  { width: 'w-24', hasChevron: true },
  { width: 'w-20', hasChevron: true },
  { width: 'w-24', hasChevron: true },
  { width: 'w-28', hasChevron: true },
  { width: 'w-20', hasChevron: true },
  { width: 'w-16', hasChevron: true },
  { width: 'w-24', hasChevron: true },
  { width: 'w-20' },
  { width: 'w-24', hasChevron: true }
];

export function SidebarSkeleton({ collapsed = false }: { collapsed?: boolean }) {
  if (collapsed) {
    return (
      <aside
        aria-hidden='true'
        className='sticky top-0 hidden h-svh w-[4.375rem] shrink-0 p-2.5 md:block'
      >
        <div className='flex h-full w-full flex-col items-center gap-1 overflow-hidden rounded-[20px] border border-border/80 bg-sidebar py-3 shadow-sm'>
          {SIDEBAR_ITEMS.map((_, idx) => (
            <div key={idx} className='flex size-9 items-center justify-center rounded-xl'>
              <Skeleton className='size-7 rounded-lg' />
            </div>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-hidden='true'
      className='sticky top-0 hidden h-svh w-[16rem] shrink-0 p-2.5 md:block'
    >
      <div className='flex h-full w-full flex-col overflow-hidden rounded-[20px] border border-border/80 bg-sidebar px-1.5 py-2.5 shadow-sm'>
        <div className='flex flex-col gap-1 px-2 py-1'>
          {SIDEBAR_ITEMS.map((item, idx) => (
            <div key={idx} className='flex h-10 items-center gap-2.5 rounded-xl px-2'>
              <Skeleton className='size-7 shrink-0 rounded-lg' />
              <Skeleton className={`h-3.5 rounded-md ${item.width}`} />
              {item.hasChevron ? (
                <Skeleton className='ms-auto size-3.5 shrink-0 rounded' />
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

export function HeaderSkeleton() {
  return (
    <div
      aria-hidden='true'
      className='sticky top-0 z-30 bg-background px-3 pt-2.5 pb-1.5 sm:px-4 md:px-6'
    >
      <header className='flex h-14 shrink-0 items-center justify-between gap-3 rounded-[20px] border border-border/80 bg-card px-2.5 shadow-[0_6px_20px_-14px_rgba(33,33,33,0.16)] dark:shadow-none sm:px-3.5'>
        {/* Start: Sidebar Trigger + Smart Search */}
        <div className='flex min-w-0 flex-1 items-center gap-2'>
          <Skeleton className='size-9 shrink-0 rounded-full' />
          <Skeleton className='h-9 w-full max-w-[240px] rounded-full sm:max-w-[290px]' />
        </div>

        {/* End: Notification Bell + Profile Pill */}
        <div className='flex shrink-0 items-center gap-1.5'>
          <Skeleton className='size-9 shrink-0 rounded-full' />
          <div className='flex h-10 items-center gap-2 rounded-full border border-border/80 bg-muted/40 py-1 pe-1 ps-1 sm:pe-3'>
            <Skeleton className='size-8 shrink-0 rounded-full' />
            <div className='hidden flex-col gap-1 sm:flex'>
              <Skeleton className='h-3 w-20 rounded' />
              <Skeleton className='h-2.5 w-14 rounded' />
            </div>
            <Skeleton className='hidden size-3.5 rounded sm:block' />
          </div>
        </div>
      </header>
    </div>
  );
}

export function ManualEntryRosterSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className='divide-y divide-border/50'>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className='flex items-center justify-between gap-2.5 px-3.5 py-2.5'>
          <div className='flex min-w-0 flex-1 items-center gap-2.5'>
            <Skeleton className='size-9 shrink-0 rounded-full' />
            <div className='min-w-0 flex-1 space-y-1.5'>
              <Skeleton className='h-3.5 w-28 rounded-md' />
              <Skeleton className='h-3 w-20 rounded-md' />
            </div>
          </div>
          <Skeleton className='h-5 w-14 shrink-0 rounded-full' />
        </div>
      ))}
    </div>
  );
}

export function ManualEntryCardsGridSkeleton({ count = 16 }: { count?: number }) {
  return (
    <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className='flex min-h-[92px] w-full flex-col justify-between gap-2 rounded-2xl border border-border/80 bg-card p-3'
        >
          <div className='flex w-full items-center justify-between gap-2.5'>
            <div className='flex min-w-0 flex-1 items-center gap-2.5'>
              <Skeleton className='size-10 shrink-0 rounded-full' />
              <div className='min-w-0 flex-1 space-y-1.5'>
                <Skeleton className='h-4 w-32 rounded-md' />
                <Skeleton className='h-3 w-20 rounded-md' />
              </div>
            </div>
            <Skeleton className='h-[22px] w-9 shrink-0 rounded-md' />
          </div>
          <div className='flex w-full items-center justify-between gap-2'>
            <Skeleton className='h-5 w-28 rounded-full' />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ManualEntryPageSkeleton() {
  return (
    <div className='flex flex-1 flex-col gap-3' dir='rtl'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex items-center gap-2.5'>
          <Skeleton className='h-7 w-44 rounded-lg' />
          <Skeleton className='h-6 w-16 rounded-full' />
        </div>
        <Skeleton className='h-10 w-[186px] rounded-xl' />
      </div>
      <div className='flex flex-1 flex-col overflow-hidden rounded-[22px] border border-border bg-card lg:grid lg:h-[calc(100vh-154px)] lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[270px_minmax(0,1fr)]'>
        <div className='border-b border-border/70 lg:border-b-0 lg:border-e'>
          <div className='flex h-[57px] items-center gap-1.5 border-b border-border/70 px-3'>
            <Skeleton className='h-7 flex-1 rounded-full' />
            <Skeleton className='h-7 flex-1 rounded-full' />
            <Skeleton className='h-7 flex-1 rounded-full' />
          </div>
          <ManualEntryRosterSkeleton count={10} />
        </div>
        <div className='hidden flex-col items-center justify-center gap-4 p-8 lg:flex'>
          <Skeleton className='h-12 w-12 rounded-2xl' />
          <Skeleton className='h-5 w-56 rounded-md' />
          <div className='grid w-full max-w-md grid-cols-3 gap-3'>
            <Skeleton className='h-20 rounded-2xl' />
            <Skeleton className='h-20 rounded-2xl' />
            <Skeleton className='h-20 rounded-2xl' />
          </div>
          <Skeleton className='h-10 w-44 rounded-xl' />
        </div>
      </div>
    </div>
  );
}

export function WorkHubCardsGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3'>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className='flex flex-col justify-between gap-3 rounded-2xl border border-border/80 border-s-4 border-s-muted bg-card p-4'
        >
          <div className='flex items-start justify-between gap-2.5'>
            <div className='flex min-w-0 flex-1 items-center gap-3'>
              <Skeleton className='size-11 shrink-0 rounded-full' />
              <div className='min-w-0 flex-1 space-y-1.5'>
                <Skeleton className='h-4 w-32 rounded-md' />
                <Skeleton className='h-3 w-24 rounded-md' />
              </div>
            </div>
            <Skeleton className='h-5 w-14 shrink-0 rounded-full' />
          </div>
          <Skeleton className='h-8 w-full rounded-xl' />
          <div className='flex items-center justify-between border-t border-border/60 pt-2.5'>
            <Skeleton className='h-3 w-20 rounded-md' />
            <Skeleton className='h-6 w-20 rounded-full' />
          </div>
        </div>
      ))}
    </div>
  );
}

export function WorkHubPageSkeleton() {
  return (
    <div className='flex flex-1 flex-col gap-4' dir='rtl'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <Skeleton className='h-7 w-32 rounded-lg' />
      </div>
      <section className='flex flex-1 flex-col overflow-hidden rounded-[22px] border border-border bg-card shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
        <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5'>
          <div className='inline-flex items-center gap-1 rounded-full bg-muted/70 p-1'>
            <Skeleton className='h-7 w-20 rounded-full' />
            <Skeleton className='h-7 w-24 rounded-full' />
            <Skeleton className='h-7 w-24 rounded-full' />
          </div>
          <div className='inline-flex items-center gap-1 rounded-full bg-muted/70 p-1'>
            <Skeleton className='h-7 w-16 rounded-full' />
            <Skeleton className='h-7 w-16 rounded-full' />
          </div>
        </div>
        <div className='p-5'>
          <WorkHubCardsGridSkeleton count={15} />
        </div>
      </section>
    </div>
  );
}

export function DashboardShellSkeleton({
  collapsed = false
}: {
  collapsed?: boolean;
}) {
  const pathname = normalizeDashboardPath(usePathname() || '');
  const isManualEntry = pathname.startsWith('/work/manual-entry');
  const isWorkHub =
    pathname === '/work' ||
    pathname === '/work/start' ||
    pathname === '/work/end';

  return (
    <div
      role='status'
      aria-label='جاري تحميل لوحة التحكم'
      className='flex min-h-svh w-full bg-background'
    >
      <SidebarSkeleton collapsed={collapsed} />
      <div className='relative flex min-w-0 flex-1 flex-col bg-background'>
        <HeaderSkeleton />
        <div className='flex min-w-0 w-full max-w-full flex-1 flex-col px-3 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-4 md:px-6 md:pt-4'>
          {isManualEntry ? (
            <ManualEntryPageSkeleton />
          ) : isWorkHub ? (
            <WorkHubPageSkeleton />
          ) : (
            <DashboardSkeleton />
          )}
        </div>
      </div>
    </div>
  );
}

export function TopEmployeesCardsSkeleton() {
  return (
    <div className='grid min-h-[188px] grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5'>
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className='flex min-h-[188px] flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-muted/30 p-4'
        >
          {/* Rank + Avatar */}
          <div className='flex items-center justify-between gap-2'>
            <Skeleton className='size-11 shrink-0 rounded-full' />
            <Skeleton className='size-7 shrink-0 rounded-full' />
          </div>

          {/* Name & Orders Count */}
          <div className='min-w-0 space-y-2'>
            <Skeleton className='h-4 w-24 rounded-md' />
            <div className='flex items-baseline gap-1.5'>
              <Skeleton className='h-7 w-14 rounded-md' />
              <Skeleton className='h-3 w-7 rounded' />
            </div>
          </div>

          {/* Progress + KM */}
          <div className='space-y-2'>
            <Skeleton className='h-1.5 w-full rounded-full' />
            <Skeleton className='h-3 w-14 rounded' />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DailyPerformanceChartSkeleton() {
  return (
    <div className='flex min-h-[220px] flex-1 flex-col justify-between gap-4 pt-3'>
      {/* Grouped vertical bar columns */}
      <div className='flex flex-1 items-end justify-between gap-1.5 px-1 sm:gap-2.5 sm:px-2'>
        {BAR_HEIGHTS.map((h, i) => (
          <div key={i} className='flex h-full flex-1 flex-col items-center justify-end gap-2'>
            <div className='flex h-full w-full items-end justify-center gap-0.5 sm:gap-1'>
              <Skeleton
                className='w-full max-w-[10px] rounded-t-md'
                style={{ height: `${h}%` }}
              />
              <Skeleton
                className='hidden w-full max-w-[8px] rounded-t-md opacity-70 sm:block'
                style={{ height: `${Math.max(22, Math.round(h * 0.72))}%` }}
              />
              <Skeleton
                className='hidden w-full max-w-[8px] rounded-t-md opacity-50 md:block'
                style={{ height: `${Math.max(18, Math.round(h * 0.48))}%` }}
              />
            </div>
            <Skeleton className='h-2.5 w-4 rounded' />
          </div>
        ))}
      </div>

      {/* Bottom indicator bar matching CorbelLensBarChart */}
      <div className='flex min-h-11 flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/45 px-4 py-2'>
        <Skeleton className='h-4 w-24 rounded-md' />
        <div className='flex items-center gap-4'>
          <Skeleton className='h-4 w-16 rounded-md' />
          <Skeleton className='h-4 w-16 rounded-md' />
          <Skeleton className='h-4 w-16 rounded-md' />
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div
      role='status'
      aria-label='جاري تحميل لوحة التحكم'
      className='flex flex-1 flex-col gap-6 pb-0'
    >
      {/* Page 1: Exact match to md:min-h-[calc(100svh-6.125rem)] */}
      <div className='flex flex-col gap-4 md:min-h-[calc(100svh-6.125rem)]'>
        {/* Top Pair: Attendance Gauge + Fleet Status Donut */}
        <div className='grid flex-1 grid-cols-1 gap-4 md:grid-cols-2'>
          {/* Card 1: Fleet Attendance Gauge */}
          <section className='flex h-full flex-col justify-between rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
            <div className='mb-3 flex flex-wrap items-center justify-between gap-2.5'>
              <div className='flex items-center gap-2.5'>
                <Skeleton className='size-9 shrink-0 rounded-xl' />
                <Skeleton className='h-[18px] w-40 rounded-md' />
              </div>
              <div className='flex items-center gap-1.5'>
                <Skeleton className='h-6 w-28 rounded-full' />
                <Skeleton className='h-6 w-16 rounded-full' />
              </div>
            </div>

            <div className='flex flex-1 items-center justify-center py-2'>
              <div className='relative mx-auto mt-1 w-full max-w-[270px]'>
                <svg
                  viewBox='0 0 240 136'
                  className='block h-auto w-full animate-pulse overflow-visible text-muted'
                  aria-hidden='true'
                >
                  <path
                    d='M 30 125 A 90 90 0 0 1 210 125'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth={16}
                    strokeLinecap='round'
                  />
                </svg>
                <div className='absolute inset-x-0 bottom-0 grid justify-items-center'>
                  <Skeleton className='h-9 w-16 rounded-lg' />
                </div>
              </div>
            </div>
          </section>

          {/* Card 2: Fleet Status Donut */}
          <section className='flex h-full flex-col justify-between rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
            <div className='mb-3 flex items-center gap-2.5'>
              <Skeleton className='size-9 shrink-0 rounded-xl' />
              <Skeleton className='h-[18px] w-36 rounded-md' />
            </div>

            <div className='flex flex-1 items-center justify-center py-2'>
              <div className='grid w-full grid-cols-1 items-center gap-5 sm:grid-cols-[minmax(0,1fr)_164px]'>
                <div className='min-w-0'>
                  <Skeleton className='h-[30px] w-16 rounded-lg' />
                  <Skeleton className='mt-2 h-3.5 w-24 rounded' />
                  <div className='mt-4 grid gap-1.5'>
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div
                        key={idx}
                        className='flex items-center gap-2.5 rounded-xl px-2.5 py-1.5'
                      >
                        <Skeleton className='size-2.5 shrink-0 rounded-[3px]' />
                        <Skeleton className='h-3.5 flex-1 rounded' />
                        <Skeleton className='h-3.5 w-7 shrink-0 rounded' />
                      </div>
                    ))}
                  </div>
                </div>

                <div className='relative mx-auto aspect-square w-[160px]'>
                  <svg
                    viewBox='0 0 160 160'
                    className='block h-full w-full animate-pulse text-muted'
                    aria-hidden='true'
                  >
                    <circle
                      cx='80'
                      cy='80'
                      r='62'
                      fill='none'
                      stroke='currentColor'
                      strokeWidth={20}
                    />
                  </svg>
                  <div className='pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-1.5'>
                    <Skeleton className='h-6 w-12 rounded-md' />
                    <Skeleton className='h-3 w-16 rounded' />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Bottom of Page 1: Top 5 Performers Card */}
        <section className='rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
          <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
            <div className='flex items-center gap-2.5'>
              <Skeleton className='size-9 shrink-0 rounded-xl' />
              <Skeleton className='h-[18px] w-28 rounded-md' />
            </div>
            <div className='inline-flex items-center gap-1 rounded-full bg-muted/70 p-1'>
              <Skeleton className='h-8 w-14 rounded-full' />
              <Skeleton className='h-8 w-16 rounded-full' />
              <Skeleton className='h-8 w-14 rounded-full' />
              <Skeleton className='h-8 w-20 rounded-full' />
            </div>
          </div>

          <TopEmployeesCardsSkeleton />
        </section>
      </div>

      {/* Page 2: Daily Performance Chart — Exact md:h-[calc(100svh-6.125rem)] */}
      <section className='flex scroll-mt-[84px] flex-col justify-between rounded-[22px] border border-border bg-card p-4 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none sm:p-5 md:h-[calc(100svh-6.125rem)]'>
        <div className='mb-3 flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
            <div className='flex items-center gap-2.5'>
              <Skeleton className='size-9 shrink-0 rounded-xl' />
              <Skeleton className='h-[18px] w-36 rounded-md' />
            </div>
            <div className='flex items-center gap-2.5'>
              <Skeleton className='h-4 w-20 rounded' />
              <Skeleton className='h-4 w-20 rounded' />
              <Skeleton className='h-4 w-20 rounded' />
            </div>
          </div>

          <div className='inline-flex flex-wrap items-center gap-1 rounded-full bg-muted/70 p-1'>
            <Skeleton className='h-8 w-24 rounded-full' />
            <Skeleton className='h-8 w-16 rounded-full' />
            <Skeleton className='h-8 w-20 rounded-full' />
            <Skeleton className='h-8 w-20 rounded-full' />
          </div>
        </div>

        <DailyPerformanceChartSkeleton />
      </section>
    </div>
  );
}
