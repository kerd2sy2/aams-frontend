'use client';

import React from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import type { IdentifierMonthlyTargetItem } from '@/lib/aams/api/identifiers-monthly-target';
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
  return (
    <Sheet open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side='left'
        className='flex h-[100dvh] w-full flex-col overflow-y-auto sm:max-w-lg'
        dir='rtl'
      >
        {item && (
          <div className='flex flex-col gap-5 pb-8'>
            <SheetHeader className='space-y-1 text-right'>
              <div className='flex items-center justify-between gap-2'>
                <SheetTitle className='text-lg font-extrabold'>{item.name}</SheetTitle>
                <Badge variant='outline' className='font-mono text-xs'>
                  {item.code}
                </Badge>
              </div>
              <SheetDescription className='text-right text-xs'>
                {item.app_name} {item.branch ? `• ${item.branch}` : ''} • متبقي {remainingDays} يوم
                في الشهر
              </SheetDescription>
            </SheetHeader>

            {/* KPI Summary Grid */}
            <div className='grid grid-cols-3 gap-2.5'>
              <div className='rounded-xl border bg-muted/40 p-3 text-center'>
                <p className='text-[11px] text-muted-foreground'>إجمالي الشهر</p>
                <p className='mt-1 text-xl font-black text-foreground'>{item.total_orders}</p>
                <p className='text-[10px] text-muted-foreground'>من {item.monthly_target}</p>
              </div>
              <div className='rounded-xl border bg-muted/40 p-3 text-center'>
                <p className='text-[11px] text-muted-foreground'>المطلوب يومياً</p>
                <p className='mt-1 text-xl font-black text-orange-600 dark:text-orange-400'>
                  {item.required_daily_avg}
                </p>
                <p className='text-[10px] text-muted-foreground'>
                  باقي {item.remaining_orders} طلب
                </p>
              </div>
              <div className='rounded-xl border bg-muted/40 p-3 text-center'>
                <p className='text-[11px] text-muted-foreground'>التوقع آخر الشهر</p>
                <p className='mt-1 text-xl font-black text-foreground'>{item.projected_orders}</p>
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

            {/* Drivers Breakdown */}
            <section className='space-y-2.5'>
              <div className='flex items-center justify-between'>
                <h3 className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                  <Users className='h-4 w-4 text-primary' />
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
                  {item.drivers.map((drv) => (
                    <div key={drv.employee_id || drv.name} className='space-y-2 p-3'>
                      <div className='flex items-center justify-between gap-2'>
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

                        <div className='shrink-0 text-left'>
                          <p className='text-base font-black text-primary'>{drv.orders} طلب</p>
                          <p className='text-[11px] text-muted-foreground'>
                            {drv.shifts} شفت • {drv.avg_per_day}/يوم
                          </p>
                        </div>
                      </div>

                      <div className='flex items-center gap-2'>
                        <div className='h-1.5 flex-1 overflow-hidden rounded-full bg-muted'>
                          <div
                            className='h-full rounded-full bg-primary'
                            style={{ width: `${Math.min(100, drv.share_pct)}%` }}
                          />
                        </div>
                        <span className='text-[11px] font-bold text-muted-foreground'>
                          {drv.share_pct}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Smart Pairing Recommendations ("مين يطلع مع مين") */}
            {item.status === 'NEEDS_DOUBLE' && (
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
                    {item.recommended_partners.map((partner, idx) => (
                      <div
                        key={partner.employee_id}
                        className='rounded-xl border border-orange-500/30 bg-orange-500/5 p-3'
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <div className='flex items-center gap-2'>
                            <span className='flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-xs font-black text-white'>
                              {idx + 1}
                            </span>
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
                    ))}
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
