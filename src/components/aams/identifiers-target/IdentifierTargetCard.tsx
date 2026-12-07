'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { getAppMeta } from '@/components/aams/identifiers/identifier-types';
import type {
  IdentifierMonthlyTargetItem,
  IdentifierTargetStatus
} from '@/lib/aams/api/identifiers-monthly-target';
import { cn } from '@/lib/utils';
import { CheckCircle2, Flame, Sparkles, TrendingUp, AlertTriangle, Users } from 'lucide-react';

interface IdentifierTargetCardProps {
  item: IdentifierMonthlyTargetItem;
  onSelect: (item: IdentifierMonthlyTargetItem) => void;
}

const STATUS_STYLES: Record<
  IdentifierTargetStatus,
  { badge: string; bar: string; border: string; icon: React.ReactNode }
> = {
  ACHIEVED: {
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    bar: 'bg-emerald-500',
    border: 'hover:border-emerald-500/50',
    icon: <CheckCircle2 className='h-3.5 w-3.5' />
  },
  ON_TRACK: {
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    bar: 'bg-sky-500',
    border: 'hover:border-sky-500/50',
    icon: <TrendingUp className='h-3.5 w-3.5' />
  },
  NEEDS_DOUBLE: {
    badge: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/40',
    bar: 'bg-orange-500',
    border: 'border-orange-500/40 hover:border-orange-500',
    icon: <Flame className='h-3.5 w-3.5' />
  },
  AT_RISK: {
    badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    bar: 'bg-rose-500',
    border: 'hover:border-rose-500/40',
    icon: <AlertTriangle className='h-3.5 w-3.5' />
  }
};

export function IdentifierTargetCard({ item, onSelect }: IdentifierTargetCardProps) {
  const appMeta = getAppMeta(item.app_name);
  const st = STATUS_STYLES[item.status] || STATUS_STYLES.ON_TRACK;
  const topPartner = item.recommended_partners?.[0];

  return (
    <button
      type='button'
      onClick={() => onSelect(item)}
      className={cn(
        'group flex w-full flex-col gap-3 rounded-2xl border bg-card p-4 text-right transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        st.border
      )}
    >
      {/* Header: Name + Code + Status Badge */}
      <div className='flex items-start justify-between gap-2'>
        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-center gap-1.5'>
            <span className='truncate text-sm font-bold text-foreground'>{item.name}</span>
            {item.code && item.code !== item.name && (
              <span className='rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground'>
                {item.code}
              </span>
            )}
          </div>
          <div className='mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
            <span
              className='rounded-md border bg-muted/60 px-1.5 py-0.5 text-[11px] font-semibold'
              style={{ color: appMeta.color }}
            >
              {appMeta.label}
            </span>
            {item.primary_driver_name && (
              <span className='truncate'>الأساسي: {item.primary_driver_name}</span>
            )}
          </div>
        </div>

        <Badge
          variant='outline'
          className={cn('shrink-0 gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold', st.badge)}
        >
          {st.icon}
          {item.status_label}
        </Badge>
      </div>

      {/* Progress Row */}
      <div className='space-y-1.5'>
        <div className='flex items-baseline justify-between'>
          <div className='flex items-baseline gap-1.5'>
            <span className='text-2xl font-black tracking-tight text-foreground'>
              {item.total_orders.toLocaleString('en-US')}
            </span>
            <span className='text-xs font-medium text-muted-foreground'>
              / {item.monthly_target} طلب
            </span>
          </div>
          <span className='text-xs font-bold text-muted-foreground'>
            {item.progress_pct.toFixed(0)}%
          </span>
        </div>

        <div className='h-2 w-full overflow-hidden rounded-full bg-muted'>
          <div
            className={cn('h-full rounded-full transition-all', st.bar)}
            style={{ width: `${Math.min(100, item.progress_pct)}%` }}
          />
        </div>
      </div>

      {/* Metrics Footer */}
      <div className='flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs'>
        <div className='flex flex-wrap items-center gap-2 text-muted-foreground'>
          {item.remaining_orders > 0 ? (
            <span>
              باقي <strong className='text-foreground'>{item.remaining_orders}</strong> • مطلوب{' '}
              <strong className='text-foreground'>{item.required_daily_avg}</strong>/يوم
            </span>
          ) : (
            <span className='font-semibold text-emerald-600 dark:text-emerald-400'>
              تجاوز التارجت بـ +{item.total_orders - item.monthly_target} طلب
            </span>
          )}
        </div>

        <div
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold',
            item.has_multiple_drivers
              ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
              : 'bg-muted text-muted-foreground'
          )}
        >
          <Users className='h-3 w-3' />
          {item.drivers_count === 0
            ? 'بدون مناديب'
            : item.drivers_count === 1
              ? 'مندوب واحد'
              : `${item.drivers_count} مناديب`}
        </div>
      </div>

      {/* Smart Pairing Preview for NEEDS_DOUBLE */}
      {item.status === 'NEEDS_DOUBLE' && topPartner && (
        <div className='flex items-center gap-2 rounded-xl border border-orange-500/25 bg-orange-500/10 px-3 py-2 text-xs text-orange-800 dark:text-orange-200'>
          <Sparkles className='h-3.5 w-3.5 shrink-0 text-orange-500' />
          <span className='truncate font-semibold'>
            رشّحنا: {topPartner.name} ({topPartner.avg_per_day}/يوم) مع{' '}
            {item.primary_driver_name || 'الحساب'}
          </span>
        </div>
      )}
    </button>
  );
}
