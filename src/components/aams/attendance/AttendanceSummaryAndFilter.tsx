'use client';

import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { FilterTab } from './utils';

interface AttendanceStats {
  total: number;
  present: number;
  pending: number;
  absent: number;
  autoActive: number;
  rate: number;
}

interface AttendanceSummaryAndFilterProps {
  stats: AttendanceStats;
  activeTab: FilterTab;
  onTabChange: (tab: FilterTab) => void;
  isFetching: boolean;
}

export function AttendanceSummaryAndFilter({
  stats,
  activeTab,
  onTabChange,
  isFetching
}: AttendanceSummaryAndFilterProps) {
  return (
    <>
      {/* Compact 5-metric Summary Strip */}
      <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5'>
        <div className='rounded-xl border border-border/70 bg-card px-4 py-3'>
          <p className='text-muted-foreground text-xs'>إجمالي المناديب</p>
          <div className='mt-1 flex items-baseline justify-between'>
            <span className='tabular-nums text-2xl font-bold'>{stats.total}</span>
            <Icons.user className='text-muted-foreground/60 size-4' />
          </div>
        </div>

        <div className='rounded-xl border border-emerald-200/70 bg-emerald-50/40 px-4 py-3 dark:border-emerald-900/40 dark:bg-emerald-950/20'>
          <p className='text-emerald-700 dark:text-emerald-400 text-xs font-medium'>الحضور</p>
          <div className='mt-1 flex items-baseline justify-between'>
            <span className='tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-300'>
              {stats.present}
            </span>
            <span className='tabular-nums rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'>
              {stats.rate}%
            </span>
          </div>
        </div>

        <div className='rounded-xl border border-indigo-200/70 bg-indigo-50/40 px-4 py-3 dark:border-indigo-900/40 dark:bg-indigo-950/20'>
          <p className='text-indigo-700 dark:text-indigo-400 text-xs font-medium'>انتظار الوردية</p>
          <div className='mt-1 flex items-baseline justify-between'>
            <span className='tabular-nums text-2xl font-bold text-indigo-700 dark:text-indigo-300'>
              {stats.pending}
            </span>
            <Icons.clock className='size-4 text-indigo-500/70' />
          </div>
        </div>

        <div className='rounded-xl border border-rose-200/70 bg-rose-50/40 px-4 py-3 dark:border-rose-900/40 dark:bg-rose-950/20'>
          <p className='text-rose-700 dark:text-rose-400 text-xs font-medium'>الغياب</p>
          <div className='mt-1 flex items-baseline justify-between'>
            <span className='tabular-nums text-2xl font-bold text-rose-700 dark:text-rose-300'>
              {stats.absent}
            </span>
            <Icons.circleX className='size-4 text-rose-500/70' />
          </div>
        </div>

        <div className='col-span-2 rounded-xl border border-border/70 bg-card px-4 py-3 sm:col-span-1'>
          <p className='text-muted-foreground text-xs'>خرجوا / طلبات يدوية</p>
          <div className='mt-1 flex items-baseline justify-between'>
            <span className='tabular-nums text-2xl font-bold'>{stats.autoActive}</span>
            <Icons.bike className='text-muted-foreground/60 size-4' />
          </div>
        </div>
      </div>

      {/* Single-row Filter Bar */}
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='inline-flex flex-wrap rounded-xl border border-border/70 bg-muted/40 p-1'>
          {(
            [
              { id: 'all', label: 'الكل', count: stats.total },
              { id: 'present', label: 'الحضور', count: stats.present },
              { id: 'pending', label: 'انتظار الوردية', count: stats.pending },
              { id: 'absent', label: 'الغياب', count: stats.absent }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type='button'
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-all md:text-sm',
                activeTab === tab.id
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  'tabular-nums rounded-md px-1.5 py-0.5 text-[11px]',
                  activeTab === tab.id
                    ? 'bg-muted text-foreground'
                    : 'bg-background/60 text-muted-foreground'
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className='text-muted-foreground flex items-center gap-2 text-xs'>
          {isFetching ? <Icons.spinner className='size-3.5 animate-spin' /> : null}
          <span>
            يُسجَّل المندوب حاضراً تلقائياً عند الخروج للوردية أو إضافة طلبات يدوية، إلا إذا سُجّل غياباً
            يدوياً.
          </span>
        </div>
      </div>
    </>
  );
}
