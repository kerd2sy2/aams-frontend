'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Clock, Ticket } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TicketCounts {
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  total: number;
}

interface TicketMetricsStripProps {
  counts: TicketCounts;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
}

export function TicketMetricsStrip({
  counts,
  statusFilter,
  onStatusFilterChange
}: TicketMetricsStripProps) {
  const items = [
    {
      key: 'OPEN',
      label: 'مفتوحة',
      sub: 'بانتظار الاستلام',
      value: counts.open,
      dot: 'bg-sky-500',
      valueCls: 'text-sky-600 dark:text-sky-400',
      icon: AlertCircle
    },
    {
      key: 'IN_PROGRESS',
      label: 'قيد المعالجة',
      sub: 'جاري المتابعة',
      value: counts.inProgress,
      dot: 'bg-amber-500',
      valueCls: 'text-amber-600 dark:text-amber-400',
      icon: Clock
    },
    {
      key: 'RESOLVED',
      label: 'تم الحل',
      sub: 'بانتظار الإغلاق',
      value: counts.resolved,
      dot: 'bg-emerald-500',
      valueCls: 'text-emerald-600 dark:text-emerald-400',
      icon: CheckCircle2
    },
    {
      key: 'ALL',
      label: 'إجمالي التذاكر',
      sub: `${counts.closed} مغلقة نهائياً`,
      value: counts.total,
      dot: 'bg-[#e15200]',
      valueCls: 'text-foreground',
      icon: Ticket
    }
  ];

  return (
    <div className='grid grid-cols-2 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)] lg:grid-cols-4 lg:divide-x lg:divide-x-reverse lg:divide-border/60'>
      {items.map((item) => {
        const active = item.key === 'ALL' ? statusFilter === 'ALL' : statusFilter === item.key;
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type='button'
            onClick={() =>
              onStatusFilterChange(
                item.key === 'ALL' ? 'ALL' : statusFilter === item.key ? 'ALL' : item.key
              )
            }
            className={cn(
              'group relative flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-start transition-colors hover:bg-muted/35',
              active && 'bg-muted/30'
            )}
          >
            {active && <span className='absolute inset-x-0 bottom-0 h-0.5 bg-[#e15200]' />}
            <div className='min-w-0'>
              <div className='flex items-center gap-1.5'>
                <span className={cn('size-2 shrink-0 rounded-full', item.dot)} />
                <span className='truncate text-xs font-bold text-muted-foreground'>
                  {item.label}
                </span>
              </div>
              <div className='mt-1 flex items-baseline gap-2'>
                <span
                  className={cn(
                    'font-mono text-2xl font-black tabular-nums leading-none',
                    item.valueCls
                  )}
                >
                  {item.value}
                </span>
                <span className='truncate text-[11px] font-medium text-muted-foreground/80'>
                  {item.sub}
                </span>
              </div>
            </div>
            <Icon className='size-4 shrink-0 text-muted-foreground/45 transition-colors group-hover:text-foreground/70' />
          </button>
        );
      })}
    </div>
  );
}
