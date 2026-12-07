'use client';

import React from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getAppMeta } from '@/components/aams/identifiers/identifier-types';
import {
  resolveTargetMediaUrl,
  type IdentifierMonthlyTargetItem
} from '@/lib/aams/api/identifiers-monthly-target';
import { cn } from '@/lib/utils';
import { Calendar, Sparkles, TrendingUp, Users, Phone, KeyRound } from 'lucide-react';

interface IdentifierTargetDrawerProps {
  item: IdentifierMonthlyTargetItem | null;
  remainingDays: number;
  onClose: () => void;
}

export function IdentifierTargetDrawer({
  item,
  remainingDays,
  onClose
}: IdentifierTargetDrawerProps) {
  const appMeta = item ? getAppMeta(item.app_name) : null;
  const headerAvatar = item
    ? resolveTargetMediaUrl(item.image_url || item.primary_driver_image)
    : '';

  return (
    <Sheet open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side='left'
        className='flex h-[100dvh] w-full flex-col overflow-y-auto sm:max-w-lg'
        dir='rtl'
      >
        {item && appMeta && (
          <div className='flex flex-col gap-5 pb-8'>
            <SheetHeader className='space-y-2 text-right'>
              <div className='flex items-center gap-3'>
                <div className='relative shrink-0'>
                  <Avatar className='size-14 border border-border'>
                    {headerAvatar ? <AvatarImage src={headerAvatar} alt={item.name} /> : null}
                    <AvatarFallback className='bg-muted text-sm font-extrabold'>
                      {(item.name || item.code || 'م').slice(0, 2)}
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
                  <div className='flex flex-wrap items-center gap-2'>
                    <SheetTitle className='truncate text-lg font-extrabold'>{item.name}</SheetTitle>
                    {item.is_blocked && (
                      <Badge
                        variant='outline'
                        className='rounded-full border-red-500/50 bg-red-500/15 px-2 py-0.5 text-[11px] font-extrabold text-red-700 dark:text-red-300'
                      >
                        محظور
                      </Badge>
                    )}
                    {item.code && item.code !== item.name && (
                      <Badge variant='outline' className='font-mono text-xs'>
                        {item.code}
                      </Badge>
                    )}
                  </div>
                  <SheetDescription className='mt-0.5 text-right text-xs'>
                    <span className='font-bold' style={{ color: appMeta.color }}>
                      {appMeta.label}
                    </span>
                    {item.branch ? ` • ${item.branch}` : ''} • متبقي {remainingDays} يوم في الشهر
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>

            {/* KPI Summary Grid: حقق / فاضل / المطلوب يومياً */}
            <div className='grid grid-cols-3 gap-2.5'>
              <div className='rounded-xl border bg-muted/40 p-3 text-center'>
                <p className='text-[11px] font-semibold text-muted-foreground'>حقق في الشهر</p>
                <p className='mt-1 text-2xl font-black text-foreground'>
                  {item.total_orders.toLocaleString('en-US')}
                </p>
                <p className='text-[10px] text-muted-foreground'>من {item.monthly_target}</p>
              </div>
              <div
                className={cn(
                  'rounded-xl border p-3 text-center',
                  item.remaining_orders <= 0
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : 'border-orange-500/35 bg-orange-500/10'
                )}
              >
                <p className='text-[11px] font-semibold text-muted-foreground'>
                  {item.remaining_orders <= 0 ? 'تجاوز التارجت' : 'فاضل على التارجت'}
                </p>
                <p
                  className={cn(
                    'mt-1 text-2xl font-black',
                    item.remaining_orders <= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-orange-600 dark:text-orange-400'
                  )}
                >
                  {item.remaining_orders <= 0
                    ? `+${item.total_orders - item.monthly_target}`
                    : item.remaining_orders.toLocaleString('en-US')}
                </p>
                <p className='text-[10px] text-muted-foreground'>
                  {item.progress_pct.toFixed(0)}% مكتمل
                </p>
              </div>
              <div className='rounded-xl border bg-muted/40 p-3 text-center'>
                <p className='text-[11px] font-semibold text-muted-foreground'>المطلوب يومياً</p>
                <p className='mt-1 text-2xl font-black text-foreground'>
                  {item.remaining_orders <= 0 ? '—' : item.required_daily_avg}
                </p>
                <p className='text-[10px] text-muted-foreground'>
                  حالي {item.current_daily_avg}/يوم
                </p>
              </div>
            </div>

            {/* Operational Advice Box */}
            <div
              className={cn(
                'rounded-xl border p-3.5 text-sm',
                item.status === 'NEEDS_DOUBLE'
                  ? 'border-orange-500/40 bg-orange-500/10 text-orange-900 dark:text-orange-100'
                  : item.status === 'ACHIEVED'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100'
                    : 'border-border bg-muted/40 text-foreground'
              )}
            >
              <div className='flex items-center gap-2 font-bold'>
                <TrendingUp className='h-4 w-4 shrink-0' />
                <span>قرار التشغيل: {item.status_label}</span>
              </div>
              <p className='mt-1 text-xs leading-relaxed opacity-90'>{item.action_advice}</p>
            </div>

            {/* 4-Week Breakdown Grid */}
            {item.weeks && item.weeks.length === 4 && (
              <section className='space-y-2'>
                <h3 className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                  <Calendar className='h-4 w-4 text-[#e15200]' />
                  تقسيم الشهر على 4 أسابيع (تارجت {item.weeks[0].target} / أسبوع)
                </h3>
                <div className='grid grid-cols-2 gap-2'>
                  {item.weeks.map((wk) => (
                    <div
                      key={wk.week}
                      className={cn(
                        'rounded-xl border p-2.5',
                        wk.achieved
                          ? 'border-emerald-500/35 bg-emerald-500/10'
                          : wk.is_current
                            ? 'border-orange-500/35 bg-orange-500/10'
                            : 'border-border/70 bg-muted/30'
                      )}
                    >
                      <div className='flex items-center justify-between text-xs'>
                        <span className='font-extrabold text-foreground'>{wk.label}</span>
                        <span className='font-mono text-[10px] text-muted-foreground'>
                          أيام {wk.date_range}
                        </span>
                      </div>
                      <div className='mt-1 flex items-baseline justify-between'>
                        <span className='text-lg font-black text-foreground'>
                          {wk.orders}
                          <span className='text-[11px] font-medium text-muted-foreground'>
                            {' '}
                            / {wk.target}
                          </span>
                        </span>
                        <span
                          className={cn(
                            'text-[11px] font-bold',
                            wk.achieved
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : wk.is_future
                                ? 'text-muted-foreground'
                                : 'text-orange-600 dark:text-orange-400'
                          )}
                        >
                          {wk.achieved
                            ? 'حقق ✓'
                            : wk.is_future && wk.orders === 0
                              ? 'قادم'
                              : `باقي ${wk.remaining}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Drivers Breakdown */}
            <section className='space-y-2.5'>
              <div className='flex items-center justify-between'>
                <h3 className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                  <Users className='h-4 w-4 text-[#e15200]' />
                  المناديب اللي طلعوا على المعرّف ({item.drivers.length})
                </h3>
                <span className='text-xs text-muted-foreground'>{item.total_shifts} وردية</span>
              </div>

              {item.drivers.length === 0 ? (
                <div className='rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground'>
                  لا توجد ورديات مسجلة على هذا المعرّف خلال الشهر المحدد
                </div>
              ) : (
                <div className='divide-y rounded-xl border bg-card'>
                  {item.drivers.map((drv) => {
                    const drvImg = resolveTargetMediaUrl(drv.image_url);
                    return (
                      <div key={drv.employee_id || drv.name} className='space-y-2 p-3'>
                        <div className='flex items-center justify-between gap-2.5'>
                          <div className='flex min-w-0 flex-1 items-center gap-2.5'>
                            <Avatar className='size-9 shrink-0 border border-border'>
                              {drvImg ? <AvatarImage src={drvImg} alt={drv.name} /> : null}
                              <AvatarFallback className='bg-muted text-xs font-bold'>
                                {(drv.name || 'م').slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <div className='min-w-0 flex-1'>
                              <p className='truncate text-sm font-bold text-foreground'>
                                {drv.name || 'مندوب غير مسمى'}
                              </p>
                              <div className='mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground'>
                                {drv.key_number && (
                                  <span className='inline-flex items-center gap-1'>
                                    <KeyRound className='h-3 w-3' />
                                    {drv.key_number}
                                  </span>
                                )}
                                {drv.phone && (
                                  <span className='inline-flex items-center gap-1'>
                                    <Phone className='h-3 w-3' />
                                    {drv.phone}
                                  </span>
                                )}
                                {drv.last_shift_date && (
                                  <span className='inline-flex items-center gap-1'>
                                    <Calendar className='h-3 w-3' />
                                    آخر شفت: {drv.last_shift_date}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className='shrink-0 text-left'>
                            <p className='text-base font-black text-[#e15200]'>{drv.orders} طلب</p>
                            <p className='text-[11px] text-muted-foreground'>
                              {drv.shifts} شفت • {drv.avg_per_day}/يوم
                            </p>
                          </div>
                        </div>

                        <div className='flex items-center gap-2'>
                          <div className='h-1.5 flex-1 overflow-hidden rounded-full bg-muted'>
                            <div
                              className='h-full rounded-full bg-[#e15200]'
                              style={{ width: `${Math.min(100, drv.share_pct)}%` }}
                            />
                          </div>
                          <span className='text-[11px] font-bold text-muted-foreground'>
                            {drv.share_pct}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Smart Pairing Recommendations ("مين يطلع مع مين") */}
            {(item.status === 'NEEDS_DOUBLE' || item.status === 'AT_RISK') && (
              <section className='space-y-2.5'>
                <h3 className='flex items-center gap-1.5 text-sm font-bold text-orange-600 dark:text-orange-400'>
                  <Sparkles className='h-4 w-4' />
                  ترشيح ذكي: مين يطلع مع {item.primary_driver_name || 'الحساب ده'}؟
                </h3>

                {!item.recommended_partners || item.recommended_partners.length === 0 ? (
                  <div className='rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground'>
                    لا يوجد مناديب متاحين حالياً للترشيح في هذا الفرع (كل المناديب النشطين مرتبطون
                    بحسابات قريبة من التارجت)
                  </div>
                ) : (
                  <div className='space-y-2.5'>
                    {item.recommended_partners.map((partner, idx) => {
                      const pImg = resolveTargetMediaUrl(partner.image_url);
                      return (
                        <div
                          key={partner.employee_id}
                          className='rounded-xl border border-orange-500/30 bg-orange-500/5 p-3'
                        >
                          <div className='flex items-center justify-between gap-2'>
                            <div className='flex items-center gap-2.5'>
                              <div className='relative shrink-0'>
                                <Avatar className='size-9 border border-orange-500/30'>
                                  {pImg ? <AvatarImage src={pImg} alt={partner.name} /> : null}
                                  <AvatarFallback className='bg-orange-500/15 text-xs font-extrabold text-orange-700 dark:text-orange-300'>
                                    {(partner.name || 'م').slice(0, 2)}
                                  </AvatarFallback>
                                </Avatar>
                                <span className='absolute -top-1 -start-1 flex size-4 items-center justify-center rounded-full bg-orange-500 text-[10px] font-black text-white'>
                                  {idx + 1}
                                </span>
                              </div>
                              <div>
                                <p className='text-sm font-bold text-foreground'>{partner.name}</p>
                                <p className='text-[11px] text-muted-foreground'>
                                  {partner.source_reason_label}
                                </p>
                              </div>
                            </div>

                            <Badge
                              variant='outline'
                              className={cn(
                                'text-[11px] font-bold',
                                partner.can_reach_target
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'border-orange-500/40 bg-orange-500/15 text-orange-700 dark:text-orange-300'
                              )}
                            >
                              {partner.combined_daily_avg} طلب/يوم معاً
                            </Badge>
                          </div>

                          <p className='mt-2 text-xs leading-relaxed text-muted-foreground'>
                            {partner.recommendation_text}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
