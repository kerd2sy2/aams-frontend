'use client';

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getAppMeta } from '@/components/aams/identifiers/identifier-types';
import {
  resolveTargetMediaUrl,
  type IdentifierMonthlyTargetItem
} from '@/lib/aams/api/identifiers-monthly-target';
import { TARGET_STATUS_STYLES } from './IdentifierTargetCard';
import { cn } from '@/lib/utils';
import { Ban, ChevronLeft, Sparkles, Users } from 'lucide-react';

interface IdentifierTargetListProps {
  items: IdentifierMonthlyTargetItem[];
  onSelect: (item: IdentifierMonthlyTargetItem) => void;
}

export function IdentifierTargetList({ items, onSelect }: IdentifierTargetListProps) {
  return (
    <div className='overflow-hidden rounded-2xl border border-border/80 bg-card'>
      <div className='overflow-x-auto'>
        <table className='w-full min-w-[760px] text-right'>
          <thead>
            <tr className='border-b border-border/70 bg-muted/40 text-xs font-extrabold text-muted-foreground'>
              <th className='px-4 py-3'>اليوزر / المعرّف</th>
              <th className='px-3 py-3'>المناديب</th>
              <th className='px-3 py-3 text-center'>حقق</th>
              <th className='px-3 py-3 text-center'>فاضل</th>
              <th className='px-2 py-3 text-center'>أ1</th>
              <th className='px-2 py-3 text-center'>أ2</th>
              <th className='px-2 py-3 text-center'>أ3</th>
              <th className='px-2 py-3 text-center'>أ4</th>
              <th className='px-3 py-3'>التقدم</th>
              <th className='px-4 py-3'>الحالة والترشيح</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-border/60'>
            {items.map((item) => {
              const appMeta = getAppMeta(item.app_name);
              const st = TARGET_STATUS_STYLES[item.status] || TARGET_STATUS_STYLES.ON_TRACK;
              const avatarSrc = resolveTargetMediaUrl(item.image_url || item.primary_driver_image);
              const displayName = item.name || item.code || 'معرّف';
              const isAchieved = item.remaining_orders <= 0;
              const topPartner = item.recommended_partners?.[0];

              return (
                <tr
                  key={item.identifier_id}
                  onClick={() => onSelect(item)}
                  className={cn(
                    'cursor-pointer transition-colors',
                    item.is_blocked
                      ? 'border-r-4 border-r-red-500 bg-red-500/[0.06] hover:bg-red-500/[0.11]'
                      : 'hover:bg-muted/40'
                  )}
                >
                  {/* Identifier Avatar + Name + Code */}
                  <td className='px-4 py-3'>
                    <div className='flex items-center gap-3'>
                      <div className='relative shrink-0'>
                        <Avatar className='size-10 border border-border'>
                          {avatarSrc ? <AvatarImage src={avatarSrc} alt={displayName} /> : null}
                          <AvatarFallback className='bg-muted text-xs font-extrabold text-foreground'>
                            {displayName.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        {appMeta.logo && (
                          <img
                            src={appMeta.logo}
                            alt={appMeta.label}
                            className='absolute -bottom-0.5 -end-0.5 size-4 rounded border border-background bg-white object-contain p-0.5'
                          />
                        )}
                      </div>
                      <div className='min-w-0'>
                        <div className='flex items-center gap-1.5'>
                          <p className='truncate text-sm font-extrabold text-foreground'>
                            {displayName}
                          </p>
                          {item.is_blocked && (
                            <span className='shrink-0 rounded-full border border-red-500/35 bg-red-500/10 px-1.5 py-0.5 text-[10px] font-bold text-red-700 dark:text-red-300'>
                              محظور
                            </span>
                          )}
                        </div>
                        <div className='flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                          <span className='font-bold' style={{ color: appMeta.color }}>
                            {appMeta.label}
                          </span>
                          {item.code && item.code !== item.name && (
                            <>
                              <span>·</span>
                              <span className='font-mono'>{item.code}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Drivers */}
                  <td className='px-3 py-3'>
                    <div className='flex items-center gap-2'>
                      {item.drivers.length > 0 ? (
                        <div className='flex -space-x-2 space-x-reverse'>
                          {item.drivers.slice(0, 2).map((d) => {
                            const drvImg = resolveTargetMediaUrl(d.image_url);
                            return (
                              <Avatar
                                key={d.employee_id || d.name}
                                className='size-6 border-2 border-card'
                              >
                                {drvImg ? <AvatarImage src={drvImg} alt={d.name} /> : null}
                                <AvatarFallback className='bg-muted text-[9px] font-bold'>
                                  {(d.name || 'م').slice(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                            );
                          })}
                        </div>
                      ) : (
                        <Users className='size-3.5 text-muted-foreground' />
                      )}
                      <div className='min-w-0'>
                        <p className='max-w-[140px] truncate text-xs font-bold text-foreground'>
                          {item.primary_driver_name || '—'}
                        </p>
                        {item.drivers_count > 1 && (
                          <span className='text-[10px] font-bold text-violet-600 dark:text-violet-400'>
                            +{item.drivers_count - 1} مندوب آخر
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Achieved */}
                  <td className='px-3 py-3 text-center'>
                    <span className='text-base font-black text-foreground'>
                      {item.total_orders.toLocaleString('en-US')}
                    </span>
                    <span className='block text-[10px] text-muted-foreground'>
                      من {item.monthly_target}
                    </span>
                  </td>

                  {/* Remaining */}
                  <td className='px-3 py-3 text-center'>
                    {isAchieved ? (
                      <span className='inline-flex rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300'>
                        مكتمل ✓
                      </span>
                    ) : (
                      <span
                        className={cn(
                          'text-base font-black',
                          item.status === 'NEEDS_DOUBLE'
                            ? 'text-orange-600 dark:text-orange-400'
                            : item.status === 'AT_RISK'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-foreground'
                        )}
                      >
                        {item.remaining_orders.toLocaleString('en-US')}
                      </span>
                    )}
                  </td>

                  {/* 4 Weeks Columns */}
                  {(item.weeks && item.weeks.length === 4
                    ? item.weeks
                    : [1, 2, 3, 4].map((w) => ({
                        week: w,
                        orders: 0,
                        achieved: false,
                        is_current: false,
                        is_future: true
                      }))
                  ).map((wk) => (
                    <td key={wk.week} className='px-2 py-3 text-center'>
                      <span
                        className={cn(
                          'inline-flex min-w-[34px] items-center justify-center rounded-md px-1.5 py-0.5 text-xs font-extrabold',
                          wk.achieved
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : wk.is_current
                              ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                              : wk.is_future && wk.orders === 0
                                ? 'text-muted-foreground/60'
                                : 'bg-muted text-foreground'
                        )}
                      >
                        {wk.is_future && wk.orders === 0 ? '—' : wk.orders}
                        {wk.achieved ? '✓' : ''}
                      </span>
                    </td>
                  ))}

                  {/* Progress Bar */}
                  <td className='w-32 px-3 py-3'>
                    <div className='flex items-center gap-2'>
                      <div className='h-2 flex-1 overflow-hidden rounded-full bg-muted'>
                        <div
                          className={cn('h-full rounded-full', st.bar)}
                          style={{ width: `${Math.min(100, item.progress_pct)}%` }}
                        />
                      </div>
                      <span className='w-9 text-left text-xs font-extrabold text-foreground'>
                        {item.progress_pct.toFixed(0)}%
                      </span>
                    </div>
                  </td>

                  {/* Status + Smart Pairing */}
                  <td className='px-4 py-3'>
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex flex-col gap-1'>
                        {item.is_blocked ? (
                          <Badge
                            variant='outline'
                            className='w-fit gap-1 rounded-full border-red-500/50 bg-red-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-red-700 dark:text-red-300'
                          >
                            <Ban className='size-3' />
                            محظور
                          </Badge>
                        ) : (
                          <Badge
                            variant='outline'
                            className={cn(
                              'w-fit gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold',
                              st.badge
                            )}
                          >
                            {st.icon}
                            {item.status_label}
                          </Badge>
                        )}
                        {(item.status === 'NEEDS_DOUBLE' || item.status === 'AT_RISK') &&
                          topPartner && (
                            <span className='inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 dark:text-orange-300'>
                              <Sparkles className='size-3 shrink-0' />
                              رشّحنا: {topPartner.name}
                            </span>
                          )}
                      </div>
                      <ChevronLeft className='size-4 shrink-0 text-muted-foreground' />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
