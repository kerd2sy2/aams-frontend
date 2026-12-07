'use client';

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getAppMeta } from '@/components/aams/identifiers/identifier-types';
import {
  resolveTargetMediaUrl,
  type IdentifierMonthlyTargetItem,
  type IdentifierTargetStatus
} from '@/lib/aams/api/identifiers-monthly-target';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Flame,
  Phone,
  Sparkles,
  TrendingUp,
  Users
} from 'lucide-react';

interface IdentifierTargetCardProps {
  item: IdentifierMonthlyTargetItem;
  onSelect: (item: IdentifierMonthlyTargetItem) => void;
}

export const TARGET_STATUS_STYLES: Record<
  IdentifierTargetStatus,
  { badge: string; bar: string; border: string; icon: React.ReactNode }
> = {
  ACHIEVED: {
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
    bar: 'bg-emerald-500',
    border: 'border-emerald-500/30 hover:border-emerald-500/60',
    icon: <CheckCircle2 className='size-3.5' />
  },
  ON_TRACK: {
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
    bar: 'bg-sky-500',
    border: 'border-border/80 hover:border-sky-500/50',
    icon: <TrendingUp className='size-3.5' />
  },
  NEEDS_DOUBLE: {
    badge: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/45',
    bar: 'bg-orange-500',
    border: 'border-orange-500/45 hover:border-orange-500',
    icon: <Flame className='size-3.5' />
  },
  AT_RISK: {
    badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
    bar: 'bg-rose-500',
    border: 'border-border/80 hover:border-rose-500/45',
    icon: <AlertTriangle className='size-3.5' />
  }
};

export function IdentifierTargetCard({ item, onSelect }: IdentifierTargetCardProps) {
  const appMeta = getAppMeta(item.app_name);
  const st = TARGET_STATUS_STYLES[item.status] || TARGET_STATUS_STYLES.ON_TRACK;
  const topPartner = item.recommended_partners?.[0];
  const avatarSrc = resolveTargetMediaUrl(item.image_url || item.primary_driver_image);
  const displayName = item.name || item.code || 'معرّف';
  const showCode = item.code && item.code !== item.name;
  const isAchieved = item.remaining_orders <= 0;

  return (
    <div
      role='button'
      tabIndex={0}
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item);
        }
      }}
      className={cn(
        'group flex w-full cursor-pointer flex-col items-stretch justify-between gap-3.5 rounded-2xl border p-4 text-right transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e15200]',
        item.is_blocked
          ? 'border-red-500/60 bg-red-500/[0.06] hover:border-red-500'
          : cn('bg-card', st.border)
      )}
    >
      {/* Top Row: User Avatar + Platform Logo + Name + Code + Status */}
      <div className='flex w-full items-start justify-between gap-2.5'>
        <div className='flex min-w-0 flex-1 items-center gap-3'>
          <div className='relative shrink-0'>
            <Avatar className='size-12 border border-border shadow-xs'>
              {avatarSrc ? <AvatarImage src={avatarSrc} alt={displayName} /> : null}
              <AvatarFallback className='bg-muted text-xs font-extrabold text-foreground'>
                {displayName.slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            {appMeta.logo && (
              <img
                src={appMeta.logo}
                alt={appMeta.label}
                className='absolute -bottom-0.5 -end-0.5 size-5 rounded-md border border-background bg-white object-contain p-0.5 shadow-xs'
              />
            )}
          </div>

          <div className='min-w-0 flex-1'>
            <div className='flex items-center gap-1.5'>
              <p className='truncate text-sm font-extrabold text-foreground'>{displayName}</p>
              {item.is_blocked && (
                <span className='shrink-0 rounded-full border border-red-500/35 bg-red-500/10 px-1.5 py-0.5 text-[10px] font-bold text-red-700 dark:text-red-300'>
                  محظور
                </span>
              )}
            </div>
            <div className='mt-0.5 flex flex-wrap items-center gap-1.5 text-xs'>
              <span className='font-bold' style={{ color: appMeta.color }}>
                {appMeta.label}
              </span>
              {showCode && (
                <>
                  <span className='text-muted-foreground'>·</span>
                  <span className='inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground'>
                    <Phone className='size-3' />
                    {item.code}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {item.is_blocked ? (
          <Badge
            variant='outline'
            className='shrink-0 gap-1 rounded-full border-red-500/50 bg-red-500/15 px-2.5 py-1 text-[11px] font-extrabold text-red-700 dark:text-red-300'
          >
            <Ban className='size-3.5' />
            محظور
          </Badge>
        ) : (
          <Badge
            variant='outline'
            className={cn(
              'shrink-0 gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold',
              st.badge
            )}
          >
            {st.icon}
            {item.status_label}
          </Badge>
        )}
      </div>

      {/* Hero Metrics: حقق كام vs فاضل كام */}
      <div className='grid grid-cols-2 gap-2'>
        <div className='rounded-xl border border-border/70 bg-muted/35 px-3 py-2.5'>
          <span className='block text-[11px] font-semibold text-muted-foreground'>
            حقق في الشهر
          </span>
          <div className='mt-0.5 flex items-baseline gap-1'>
            <span className='text-2xl font-black tracking-tight text-foreground'>
              {item.total_orders.toLocaleString('en-US')}
            </span>
            <span className='text-[11px] font-medium text-muted-foreground'>
              / {item.monthly_target}
            </span>
          </div>
        </div>

        <div
          className={cn(
            'rounded-xl border px-3 py-2.5',
            isAchieved
              ? 'border-emerald-500/35 bg-emerald-500/10'
              : item.status === 'NEEDS_DOUBLE'
                ? 'border-orange-500/35 bg-orange-500/10'
                : 'border-border/70 bg-muted/35'
          )}
        >
          <span className='block text-[11px] font-semibold text-muted-foreground'>
            {isAchieved ? 'تجاوز التارجت' : 'فاضل على التارجت'}
          </span>
          <div className='mt-0.5 flex items-baseline gap-1'>
            {isAchieved ? (
              <span className='text-xl font-black text-emerald-600 dark:text-emerald-400'>
                +{item.total_orders - item.monthly_target} طلب
              </span>
            ) : (
              <>
                <span
                  className={cn(
                    'text-2xl font-black tracking-tight',
                    item.status === 'NEEDS_DOUBLE'
                      ? 'text-orange-600 dark:text-orange-400'
                      : item.status === 'AT_RISK'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-foreground'
                  )}
                >
                  {item.remaining_orders.toLocaleString('en-US')}
                </span>
                <span className='text-[11px] font-medium text-muted-foreground'>طلب</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Progress Bar + Daily Pace */}
      <div className='space-y-1.5'>
        <div className='flex items-center justify-between text-[11px] font-bold'>
          <span className='text-muted-foreground'>
            {isAchieved
              ? `معدل يومي ${item.current_daily_avg} طلب`
              : `مطلوب ${item.required_daily_avg} طلب/يوم (الحالي ${item.current_daily_avg})`}
          </span>
          <span className='text-foreground'>{item.progress_pct.toFixed(0)}%</span>
        </div>
        <div className='h-2 w-full overflow-hidden rounded-full bg-muted'>
          <div
            className={cn('h-full rounded-full transition-all', st.bar)}
            style={{ width: `${Math.min(100, item.progress_pct)}%` }}
          />
        </div>
      </div>

      {/* 4-Week Mini Strip (W1..W4) */}
      {item.weeks && item.weeks.length === 4 && (
        <div className='grid w-full grid-cols-4 gap-1.5'>
          {item.weeks.map((wk) => (
            <div
              key={wk.week}
              className={cn(
                'flex flex-col items-center rounded-lg border px-1.5 py-1 text-center',
                wk.achieved
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : wk.is_current
                    ? 'border-orange-500/35 bg-orange-500/10'
                    : wk.is_future
                      ? 'border-border/50 bg-muted/20 opacity-65'
                      : 'border-rose-500/25 bg-rose-500/5'
              )}
            >
              <span className='text-[10px] font-bold text-muted-foreground'>أ{wk.week}</span>
              <span
                className={cn(
                  'text-xs font-black',
                  wk.achieved
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : wk.is_future
                      ? 'text-muted-foreground'
                      : 'text-foreground'
                )}
              >
                {wk.is_future && wk.orders === 0 ? '—' : wk.orders}
                {wk.achieved ? ' ✓' : ''}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Drivers Strip with Avatars */}
      <div className='flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/25 px-3 py-2'>
        <div className='flex min-w-0 items-center gap-2'>
          {item.drivers.length > 0 ? (
            <div className='flex -space-x-2 space-x-reverse'>
              {item.drivers.slice(0, 3).map((d) => {
                const drvImg = resolveTargetMediaUrl(d.image_url);
                return (
                  <Avatar key={d.employee_id || d.name} className='size-6 border-2 border-card'>
                    {drvImg ? <AvatarImage src={drvImg} alt={d.name} /> : null}
                    <AvatarFallback className='bg-muted text-[9px] font-bold text-foreground'>
                      {(d.name || 'م').slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                );
              })}
            </div>
          ) : (
            <Users className='size-3.5 shrink-0 text-muted-foreground' />
          )}
          <span className='truncate text-xs font-bold text-foreground'>
            {item.primary_driver_name || 'بدون مندوب مسجّل'}
          </span>
        </div>

        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold',
            item.has_multiple_drivers
              ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
              : 'bg-background text-muted-foreground'
          )}
        >
          {item.drivers_count === 0
            ? '0 مناديب'
            : item.drivers_count === 1
              ? 'مندوب واحد'
              : `${item.drivers_count} مناديب`}
        </span>
      </div>

      {/* Smart Pairing Preview for NEEDS_DOUBLE / AT_RISK */}
      {(item.status === 'NEEDS_DOUBLE' || item.status === 'AT_RISK') && topPartner && (
        <div className='flex w-full items-center gap-2 rounded-xl border border-orange-500/30 bg-orange-500/10 px-3 py-2 text-xs text-orange-800 dark:text-orange-200'>
          <Sparkles className='size-3.5 shrink-0 text-orange-500' />
          <span className='truncate font-bold'>
            رشّحنا: {topPartner.name} ({topPartner.avg_per_day}/يوم) مع{' '}
            {item.primary_driver_name || displayName}
          </span>
        </div>
      )}
    </div>
  );
}
