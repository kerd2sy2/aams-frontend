'use client';

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getAppMeta } from '@/components/aams/identifiers/identifier-types';
import {
  resolveTargetMediaUrl,
  type IdentifierMonthlyTargetItem
} from '@/lib/aams/api/identifiers-monthly-target';
import { cn } from '@/lib/utils';
import { Ban, CheckCircle2, Phone, Users } from 'lucide-react';

interface IdentifierTargetCardProps {
  item: IdentifierMonthlyTargetItem;
  onSelect: (item: IdentifierMonthlyTargetItem) => void;
}

export function IdentifierTargetCard({ item, onSelect }: IdentifierTargetCardProps) {
  const appMeta = getAppMeta(item.app_name);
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
          : isAchieved
            ? 'border-emerald-500/40 bg-card hover:border-emerald-500'
            : 'border-border/80 bg-card hover:border-[#e15200]/50'
      )}
    >
      {/* Top Row: User Avatar + Platform Logo + Name + Code + Blocked/Achieved Badge */}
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
            <p className='truncate text-sm font-extrabold text-foreground'>{displayName}</p>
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
        ) : isAchieved ? (
          <Badge
            variant='outline'
            className='shrink-0 gap-1 rounded-full border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300'
          >
            <CheckCircle2 className='size-3.5' />
            حقق
          </Badge>
        ) : null}
      </div>

      {/* Hero Metrics: حقق كام vs فاضل كام */}
      <div className='grid w-full grid-cols-2 gap-2'>
        <div className='rounded-xl border border-border/70 bg-muted/35 px-3 py-2'>
          <span className='block text-[11px] font-semibold text-muted-foreground'>حقق</span>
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
            'rounded-xl border px-3 py-2',
            isAchieved ? 'border-emerald-500/35 bg-emerald-500/10' : 'border-border/70 bg-muted/35'
          )}
        >
          <span className='block text-[11px] font-semibold text-muted-foreground'>
            {isAchieved ? 'تجاوز التارجت' : 'فاضل'}
          </span>
          <div className='mt-0.5 flex items-baseline gap-1'>
            {isAchieved ? (
              <span className='text-xl font-black text-emerald-600 dark:text-emerald-400'>
                +{item.total_orders - item.monthly_target}
              </span>
            ) : (
              <span className='text-2xl font-black tracking-tight text-foreground'>
                {item.remaining_orders.toLocaleString('en-US')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className='space-y-1'>
        <div className='flex items-center justify-between text-[11px] font-bold'>
          <span className='text-muted-foreground'>معدل يومي {item.current_daily_avg} طلب</span>
          <span className='text-foreground'>{item.progress_pct.toFixed(0)}%</span>
        </div>
        <div className='h-2 w-full overflow-hidden rounded-full bg-muted'>
          <div
            className={cn(
              'h-full rounded-full transition-all',
              isAchieved ? 'bg-emerald-500' : item.is_blocked ? 'bg-red-500' : 'bg-[#e15200]'
            )}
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
                      : 'border-border/70 bg-muted/30'
              )}
            >
              <span className='text-[10px] font-bold text-muted-foreground'>أ{wk.week}</span>
              <span
                className={cn(
                  'text-xs font-black',
                  wk.achieved
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : wk.is_future && wk.orders === 0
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
      <div className='flex w-full items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/25 px-3 py-2'>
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
    </div>
  );
}
