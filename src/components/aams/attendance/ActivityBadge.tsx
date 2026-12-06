'use client';

import { Icons } from '@/components/icons';
import type { AttendanceInfo } from '@/types/aams';
import { formatRiyadhTime } from './utils';

export function ActivityBadge({ emp }: { emp: AttendanceInfo }) {
  if (emp.has_work_session) {
    if (emp.session_status === 'ACTIVE') {
      const startTxt = formatRiyadhTime(emp.start_time);
      return (
        <span className='inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'>
          <span className='size-1.5 animate-pulse rounded-full bg-emerald-500' />
          <span>في الوردية</span>
          {startTxt ? <span className='text-[11px] opacity-80'>· {startTxt}</span> : null}
        </span>
      );
    }

    if (emp.is_manual_entry) {
      return (
        <span className='inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300'>
          <Icons.fileText className='size-3' />
          <span>طلبات يدوية</span>
          {typeof emp.orders_count === 'number' && emp.orders_count > 0 ? (
            <span className='tabular-nums font-semibold'>({emp.orders_count})</span>
          ) : null}
        </span>
      );
    }

    return (
      <span className='inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300'>
        <Icons.bike className='size-3' />
        <span>خرج للعمل</span>
        {typeof emp.orders_count === 'number' && emp.orders_count > 0 ? (
          <span className='tabular-nums font-semibold'>({emp.orders_count} طلب)</span>
        ) : null}
      </span>
    );
  }

  if (emp.is_manual_status && emp.status === 'present') {
    return (
      <span className='inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground'>
        <Icons.userCheck className='size-3' />
        <span>تحضير يدوي</span>
      </span>
    );
  }

  return <span className='text-muted-foreground/70 text-xs'>لم يخرج اليوم</span>;
}
