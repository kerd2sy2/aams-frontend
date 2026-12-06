'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { WorkSessionDetail } from '@/types/aams';
import {
  IconCheck,
  IconClock,
  IconPhoto,
  IconCalendar,
  IconArrowsDiff,
  IconEdit
} from '@tabler/icons-react';
import { resolveAuditImageUrl, type PreviewImageState } from './odometer-audit-types';

export function OdometerAuditCardsSkeleton() {
  return (
    <div className='grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3'>
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className='flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4'
        >
          <div className='flex items-center justify-between gap-2'>
            <div className='flex items-center gap-2.5'>
              <Skeleton className='size-10 rounded-full' />
              <div className='space-y-1.5'>
                <Skeleton className='h-4 w-28 rounded' />
                <Skeleton className='h-3 w-20 rounded' />
              </div>
            </div>
            <Skeleton className='h-5 w-20 rounded-full' />
          </div>
          <div className='grid grid-cols-2 gap-2'>
            <Skeleton className='h-24 rounded-xl' />
            <Skeleton className='h-24 rounded-xl' />
          </div>
          <Skeleton className='h-9 w-full rounded-xl' />
        </div>
      ))}
    </div>
  );
}

interface OdometerAuditCardsProps {
  sessions: WorkSessionDetail[];
  approvingId: string | null;
  onPreviewImage: (img: PreviewImageState) => void;
  onCompare: (session: WorkSessionDetail) => void;
  onOpenReview: (session: WorkSessionDetail) => void;
  onQuickApprove: (session: WorkSessionDetail) => void;
}

export function OdometerAuditCards({
  sessions,
  approvingId,
  onPreviewImage,
  onCompare,
  onOpenReview,
  onQuickApprove
}: OdometerAuditCardsProps) {
  return (
    <div className='grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3'>
      {sessions.map((session) => {
        const empName = session.employee_name || session.employee?.name || 'مندوب غير محدد';
        const branchLabel = session.branch_name || session.employee?.branch?.name;
        const isCompleted = session.status === 'COMPLETED' || Boolean(session.end_time);
        const initials = empName
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w.charAt(0))
          .join('');

        return (
          <article
            key={session.id}
            className={cn(
              'group flex flex-col justify-between gap-3.5 rounded-2xl border border-border/80 border-s-4 bg-card p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all hover:-translate-y-0.5 hover:border-[#e15200]/50 hover:shadow-md',
              session.is_reviewed ? 'border-s-emerald-500' : 'border-s-[#e15200]'
            )}
          >
            {/* Card Top: Driver + Branch + Date + Status */}
            <div className='flex items-start justify-between gap-2.5'>
              <div className='flex min-w-0 items-center gap-2.5'>
                <Avatar
                  className={cn(
                    'size-10 shrink-0 border border-border ring-2',
                    session.is_reviewed ? 'ring-emerald-500/20' : 'ring-[#e15200]/20'
                  )}
                >
                  {session.employee?.personal_image ? (
                    <AvatarImage src={session.employee.personal_image} alt={empName} />
                  ) : null}
                  <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                    {initials || 'م'}
                  </AvatarFallback>
                </Avatar>
                <div className='min-w-0'>
                  <div className='flex items-center gap-1.5'>
                    <p className='truncate text-sm font-extrabold text-foreground'>{empName}</p>
                    {branchLabel && (
                      <span className='shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground'>
                        {branchLabel}
                      </span>
                    )}
                  </div>
                  <p className='mt-0.5 flex items-center gap-1 font-mono text-[11px] text-muted-foreground'>
                    <IconCalendar className='size-3 shrink-0' />
                    <span>
                      {new Date(session.start_time).toLocaleDateString('ar-SA')}{' '}
                      {new Date(session.start_time).toLocaleTimeString('ar-SA', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </p>
                </div>
              </div>

              <Badge
                variant='outline'
                className={cn(
                  'shrink-0 gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
                  session.is_reviewed
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-[#e15200]/30 bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                )}
              >
                {session.is_reviewed ? (
                  <IconCheck className='size-3' />
                ) : (
                  <IconClock className='size-3' />
                )}
                {session.is_reviewed ? 'مصادق عليه' : 'بانتظار المصادقة'}
              </Badge>
            </div>

            {/* Card Visual Middle: Start & End Odometer Photo Cards */}
            <div className='grid grid-cols-2 gap-2.5'>
              {/* Start KM Thumbnail */}
              <button
                type='button'
                disabled={!session.start_km_image}
                onClick={() =>
                  session.start_km_image &&
                  onPreviewImage({
                    url: session.start_km_image,
                    title: 'صورة عداد البداية',
                    reading: session.start_km,
                    employeeName: empName
                  })
                }
                className={cn(
                  'group/img relative flex h-24 flex-col justify-between overflow-hidden rounded-xl border border-border/70 bg-muted/35 p-2 text-start',
                  session.start_km_image && 'cursor-pointer hover:border-sky-500/50'
                )}
              >
                {session.start_km_image ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveAuditImageUrl(session.start_km_image)}
                      alt='Start KM'
                      referrerPolicy='no-referrer'
                      onError={(e) => {
                        const target = e.currentTarget;
                        const directUrl = resolveAuditImageUrl(session.start_km_image, true);
                        if (target.src !== directUrl) target.src = directUrl;
                      }}
                      className='absolute inset-0 size-full object-cover transition-transform duration-300 group-hover/img:scale-105'
                    />
                    <span className='pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent' />
                  </>
                ) : (
                  <div className='flex flex-1 items-center justify-center text-muted-foreground/40'>
                    <IconPhoto className='size-5' />
                  </div>
                )}
                <div className='relative z-10 flex items-center justify-between'>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-bold',
                      session.start_km_image
                        ? 'bg-black/55 text-white backdrop-blur-xs'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    البداية
                  </span>
                </div>
                <p
                  className={cn(
                    'relative z-10 font-mono text-xs font-extrabold tabular-nums',
                    session.start_km_image ? 'text-white' : 'text-foreground'
                  )}
                >
                  {session.start_km.toLocaleString()} كم
                </p>
              </button>

              {/* End KM Thumbnail */}
              <button
                type='button'
                disabled={!session.end_km_image}
                onClick={() =>
                  session.end_km_image &&
                  onPreviewImage({
                    url: session.end_km_image,
                    title: 'صورة عداد النهاية',
                    reading: session.end_km,
                    employeeName: empName
                  })
                }
                className={cn(
                  'group/img relative flex h-24 flex-col justify-between overflow-hidden rounded-xl border border-border/70 bg-muted/35 p-2 text-start',
                  session.end_km_image && 'cursor-pointer hover:border-emerald-500/50'
                )}
              >
                {session.end_km_image ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveAuditImageUrl(session.end_km_image)}
                      alt='End KM'
                      referrerPolicy='no-referrer'
                      onError={(e) => {
                        const target = e.currentTarget;
                        const directUrl = resolveAuditImageUrl(session.end_km_image, true);
                        if (target.src !== directUrl) target.src = directUrl;
                      }}
                      className='absolute inset-0 size-full object-cover transition-transform duration-300 group-hover/img:scale-105'
                    />
                    <span className='pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent' />
                  </>
                ) : (
                  <div className='flex flex-1 items-center justify-center text-muted-foreground/40'>
                    <IconPhoto className='size-5' />
                  </div>
                )}
                <div className='relative z-10 flex items-center justify-between'>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-bold',
                      session.end_km_image
                        ? 'bg-black/55 text-white backdrop-blur-xs'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    النهاية
                  </span>
                </div>
                <p
                  className={cn(
                    'relative z-10 font-mono text-xs font-extrabold tabular-nums',
                    session.end_km_image ? 'text-white' : 'text-foreground'
                  )}
                >
                  {isCompleted ? `${session.end_km.toLocaleString()} كم` : 'قائم'}
                </p>
              </button>
            </div>

            {/* Card Strip: Plate + Distance + Orders/Fuel */}
            <div className='flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/35 px-3 py-2 text-xs'>
              <span className='font-mono font-bold text-foreground/85'>
                دباب: {session.motorcycle_number || session.employee?.motorcycle_number || '—'}
              </span>
              <span className='font-mono font-black text-[#e15200] dark:text-[#ff8d4c]'>
                {session.distance > 0 ? `${session.distance.toFixed(1)} كم` : '0 كم'}
              </span>
              <span className='font-semibold text-muted-foreground'>
                {session.orders_count} طلب · {session.fuel_cost} ر.س
              </span>
            </div>

            {/* Card Footer Actions */}
            <div className='flex items-center justify-between gap-2 border-t border-border/60 pt-2.5'>
              <div className='flex min-w-0 items-center gap-1.5'>
                {session.is_edited_by_supervisor ? (
                  <Badge
                    variant='secondary'
                    className='truncate rounded-full px-2 py-0.5 text-[10px] font-bold'
                  >
                    معدّل: {session.edited_by_name || 'المشرف'}
                  </Badge>
                ) : (
                  <span className='text-[11px] font-medium text-muted-foreground'>
                    {session.review_notes || 'مطابقة العداد والطلبات'}
                  </span>
                )}
              </div>

              <div className='flex shrink-0 items-center gap-1.5'>
                {(session.start_km_image || session.end_km_image) && (
                  <Button
                    type='button'
                    variant='outline'
                    size='xs'
                    onClick={() => onCompare(session)}
                    className='h-8 gap-1 rounded-full px-2.5 text-[11px] font-bold'
                  >
                    <IconArrowsDiff className='size-3.5 text-sky-600' />
                    مقارنة
                  </Button>
                )}
                <Button
                  type='button'
                  variant='outline'
                  size='xs'
                  onClick={() => onOpenReview(session)}
                  className='h-8 gap-1 rounded-full px-3 text-[11px] font-bold'
                >
                  <IconEdit className='size-3.5' />
                  تعديل
                </Button>
                {!session.is_reviewed ? (
                  <Button
                    type='button'
                    variant='default'
                    size='xs'
                    disabled={approvingId === session.id}
                    onClick={() => onQuickApprove(session)}
                    className='h-8 gap-1 rounded-full bg-[#e15200] px-3 text-[11px] font-bold text-white hover:bg-[#c84800]'
                  >
                    <IconCheck className='size-3.5' />
                    {approvingId === session.id ? 'جاري...' : 'مصادقة'}
                  </Button>
                ) : (
                  <span className='inline-flex h-8 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                    <IconCheck className='size-3.5' />
                    مصدّق
                  </span>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
