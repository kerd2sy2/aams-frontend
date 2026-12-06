'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { WorkSessionDetail } from '@/types/aams';
import {
  IconCheck,
  IconClock,
  IconPhoto,
  IconCalendar,
  IconArrowsDiff,
  IconEdit
} from '@tabler/icons-react';
import type { PreviewImageState } from './odometer-audit-types';

interface OdometerAuditTableProps {
  sessions: WorkSessionDetail[];
  approvingId: string | null;
  onPreviewImage: (img: PreviewImageState) => void;
  onCompare: (session: WorkSessionDetail) => void;
  onOpenReview: (session: WorkSessionDetail) => void;
  onQuickApprove: (session: WorkSessionDetail) => void;
}

export function OdometerAuditTable({
  sessions,
  approvingId,
  onPreviewImage,
  onCompare,
  onOpenReview,
  onQuickApprove
}: OdometerAuditTableProps) {
  return (
    <div className='flex-1 overflow-x-auto'>
      <Table>
        <TableHeader>
          <TableRow className='border-b border-border/70 bg-muted/35 hover:bg-muted/35'>
            <TableHead className='px-5 py-3 text-right text-xs font-extrabold'>
              المندوب والفرع
            </TableHead>
            <TableHead className='py-3 text-right text-xs font-extrabold'>الدباب</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>عداد البداية</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>عداد النهاية</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>
              المسافة والطلبات
            </TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>الحالة</TableHead>
            <TableHead className='px-5 py-3 text-center text-xs font-extrabold'>الإجراءات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((session) => {
            const empName = session.employee_name || session.employee?.name || 'مندوب غير محدد';
            return (
              <TableRow
                key={session.id}
                className='border-b border-border/50 transition-colors hover:bg-muted/30'
              >
                {/* Employee & Branch */}
                <TableCell className='px-5 py-3.5'>
                  <div className='flex items-center gap-2.5'>
                    <Avatar className='size-9 shrink-0 border border-border'>
                      {session.employee?.personal_image ? (
                        <AvatarImage src={session.employee.personal_image} alt={empName} />
                      ) : null}
                      <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                        {empName.slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div className='min-w-0'>
                      <div className='flex items-center gap-1.5'>
                        <span className='truncate text-sm font-extrabold text-foreground'>
                          {empName}
                        </span>
                        {(session.branch_name || session.employee?.branch?.name) && (
                          <Badge
                            variant='outline'
                            className='px-1.5 py-0 text-[10px] font-semibold'
                          >
                            {session.branch_name || session.employee?.branch?.name}
                          </Badge>
                        )}
                      </div>
                      <div className='mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                        <IconCalendar className='size-3 shrink-0' />
                        <span>
                          {new Date(session.start_time).toLocaleDateString('ar-SA')}{' '}
                          {new Date(session.start_time).toLocaleTimeString('ar-SA', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </TableCell>

                {/* Motorcycle */}
                <TableCell className='py-3.5'>
                  <Badge variant='secondary' className='font-mono text-xs font-bold'>
                    {session.motorcycle_number || session.employee?.motorcycle_number || '—'}
                  </Badge>
                </TableCell>

                {/* Start KM & Photo */}
                <TableCell className='py-3.5 text-center'>
                  <div className='font-mono text-sm font-bold text-foreground'>
                    {session.start_km.toLocaleString()}{' '}
                    <span className='text-[11px] font-normal text-muted-foreground'>كم</span>
                  </div>
                  {session.original_start_km && session.original_start_km !== session.start_km && (
                    <span className='block text-[10px] text-muted-foreground line-through'>
                      الأصل: {session.original_start_km}
                    </span>
                  )}
                  {session.start_km_image ? (
                    <Button
                      variant='outline'
                      size='xs'
                      onClick={() =>
                        onPreviewImage({
                          url: session.start_km_image!,
                          title: 'صورة عداد البداية',
                          reading: session.start_km,
                          employeeName: empName
                        })
                      }
                      className='mt-1.5 gap-1 rounded-full border-sky-200 text-xs text-sky-700 hover:bg-sky-50 dark:border-sky-900 dark:text-sky-300'
                    >
                      <IconPhoto className='size-3.5' />
                      الصورة
                    </Button>
                  ) : (
                    <span className='mt-1 block text-[11px] text-muted-foreground'>بدون صورة</span>
                  )}
                </TableCell>

                {/* End KM & Photo */}
                <TableCell className='py-3.5 text-center'>
                  {session.status === 'COMPLETED' || Boolean(session.end_time) ? (
                    <>
                      <div className='font-mono text-sm font-bold text-foreground'>
                        {session.end_km.toLocaleString()}{' '}
                        <span className='text-[11px] font-normal text-muted-foreground'>كم</span>
                      </div>
                      {session.original_end_km && session.original_end_km !== session.end_km && (
                        <span className='block text-[10px] text-muted-foreground line-through'>
                          الأصل: {session.original_end_km}
                        </span>
                      )}
                      {session.end_km_image ? (
                        <Button
                          variant='outline'
                          size='xs'
                          onClick={() =>
                            onPreviewImage({
                              url: session.end_km_image!,
                              title: 'صورة عداد النهاية',
                              reading: session.end_km,
                              employeeName: empName
                            })
                          }
                          className='mt-1.5 gap-1 rounded-full border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300'
                        >
                          <IconPhoto className='size-3.5' />
                          الصورة
                        </Button>
                      ) : (
                        <span className='mt-1 block text-[11px] text-muted-foreground'>
                          بدون صورة
                        </span>
                      )}
                    </>
                  ) : (
                    <Badge
                      variant='outline'
                      className='rounded-full border-amber-500/30 text-xs text-amber-600'
                    >
                      الشفت قائم الآن
                    </Badge>
                  )}
                </TableCell>

                {/* Distance & Orders */}
                <TableCell className='py-3.5 text-center'>
                  <div className='font-mono text-sm font-black text-[#e15200] dark:text-[#ff8d4c]'>
                    {session.distance > 0 ? `${session.distance.toFixed(1)} كم` : '—'}
                  </div>
                  <div className='mt-0.5 text-xs font-semibold text-foreground'>
                    {session.orders_count} طلب · {session.fuel_cost} ر.س
                  </div>
                  {session.original_orders_count &&
                    session.original_orders_count !== session.orders_count && (
                      <div className='text-[10px] text-muted-foreground line-through'>
                        الأصل: {session.original_orders_count}
                      </div>
                    )}
                </TableCell>

                {/* Review Status & Supervisor Edit Badges */}
                <TableCell className='py-3.5 text-center'>
                  <div className='flex flex-col items-center gap-1'>
                    {session.is_reviewed ? (
                      <Badge
                        variant='outline'
                        className='gap-1 rounded-full border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                      >
                        <IconCheck className='size-3' />
                        مصادق عليه
                      </Badge>
                    ) : (
                      <Badge
                        variant='outline'
                        className='gap-1 rounded-full border-amber-200 bg-amber-50 text-xs font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
                      >
                        <IconClock className='size-3' />
                        بانتظار المصادقة
                      </Badge>
                    )}

                    {session.is_edited_by_supervisor && (
                      <Badge
                        variant='secondary'
                        className='gap-1 rounded-full border-violet-200 bg-violet-50 text-[10px] text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300'
                      >
                        <IconEdit className='size-2.5' />
                        عُدّل بواسطة {session.edited_by_name || 'المشرف'}
                      </Badge>
                    )}
                  </div>
                </TableCell>

                {/* Actions */}
                <TableCell className='px-5 py-3.5 text-center'>
                  <div className='flex items-center justify-center gap-1.5'>
                    {(session.start_km_image || session.end_km_image) && (
                      <Button
                        variant='outline'
                        size='xs'
                        onClick={() => onCompare(session)}
                        title='مقارنة الصورتين جنباً إلى جنب'
                        className='h-8 gap-1 rounded-full px-2.5 text-xs font-bold'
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
                      className='h-8 gap-1 rounded-full px-3 text-xs font-bold'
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
                        className='h-8 gap-1 rounded-full bg-[#e15200] px-3 text-xs font-bold text-white hover:bg-[#c84800]'
                      >
                        <IconCheck className='size-3.5' />
                        {approvingId === session.id ? 'جاري...' : 'مصادقة'}
                      </Button>
                    ) : (
                      <span className='inline-flex h-8 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-bold text-emerald-700 dark:text-emerald-300'>
                        <IconCheck className='size-3.5' />
                        مصدّق
                      </span>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
