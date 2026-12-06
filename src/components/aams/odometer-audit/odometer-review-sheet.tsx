'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter
} from '@/components/ui/sheet';
import type { WorkSessionDetail } from '@/types/aams';
import { IconEdit } from '@tabler/icons-react';
import { resolveAuditImageUrl, type PreviewImageState } from './odometer-audit-types';

interface OdometerReviewSheetProps {
  dir: 'rtl' | 'ltr';
  session: WorkSessionDetail | null;
  onClose: () => void;
  reviewNotes: string;
  setReviewNotes: (value: string) => void;
  editOrdersCount: number;
  setEditOrdersCount: (value: number) => void;
  editStartKM: number;
  setEditStartKM: (value: number) => void;
  editEndKM: number;
  setEditEndKM: (value: number) => void;
  editFuelCost: number;
  setEditFuelCost: (value: number) => void;
  isPending: boolean;
  onSaveEdits: () => void;
  onPreviewImage: (img: PreviewImageState) => void;
}

export function OdometerReviewSheet({
  dir,
  session,
  onClose,
  reviewNotes,
  setReviewNotes,
  editOrdersCount,
  setEditOrdersCount,
  editStartKM,
  setEditStartKM,
  editEndKM,
  setEditEndKM,
  editFuelCost,
  setEditFuelCost,
  isPending,
  onSaveEdits,
  onPreviewImage
}: OdometerReviewSheetProps) {
  return (
    <Sheet open={!!session} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={dir === 'rtl' ? 'left' : 'right'}
        className='w-full sm:max-w-lg p-0 flex flex-col h-full max-h-screen overflow-hidden'
        dir='rtl'
      >
        <SheetHeader className='p-6 pb-4 border-b bg-muted/30 text-right'>
          <SheetTitle className='text-lg font-bold flex items-center gap-2'>
            <IconEdit className='h-5 w-5 text-[#e15200]' />
            تعديل قراءات وبيانات الشفت
          </SheetTitle>
          <SheetDescription className='text-xs flex flex-wrap items-center gap-2 mt-1'>
            <span className='font-semibold text-foreground'>
              {session?.employee_name || session?.employee?.name}
            </span>
            <span>•</span>
            <span className='font-mono'>دباب: {session?.motorcycle_number || '—'}</span>
            {session?.start_time && (
              <>
                <span>•</span>
                <span>{new Date(session.start_time).toLocaleDateString('ar-SA')}</span>
              </>
            )}
          </SheetDescription>
        </SheetHeader>

        {/* Scrollable Body */}
        <div className='flex-1 overflow-y-auto px-6 py-5 space-y-5'>
          {/* Odometer Photos Side-by-Side Preview Cards */}
          {(session?.start_km_image || session?.end_km_image) && (
            <div className='space-y-2'>
              <label className='text-xs font-semibold text-foreground block'>
                صور العدادات المرفقة (اضغط على الصورة للتكبير)
              </label>
              <div className='grid grid-cols-2 gap-3'>
                {/* Start KM Photo */}
                <div className='rounded-xl border border-border/60 bg-muted/20 p-2.5 flex flex-col gap-2'>
                  <div className='flex items-center justify-between text-xs'>
                    <span className='font-semibold text-muted-foreground'>عداد البداية</span>
                    <Badge variant='outline' className='font-mono text-[11px]'>
                      {session?.start_km} كم
                    </Badge>
                  </div>
                  {session?.start_km_image ? (
                    <button
                      type='button'
                      onClick={() =>
                        onPreviewImage({
                          url: session.start_km_image!,
                          title: 'صورة عداد البداية',
                          reading: session.start_km,
                          employeeName: session.employee_name || session.employee?.name || ''
                        })
                      }
                      className='relative group rounded-lg overflow-hidden border border-border/40 bg-black/5 h-32 w-full flex items-center justify-center'
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveAuditImageUrl(session.start_km_image)}
                        alt='Start KM'
                        referrerPolicy='no-referrer'
                        onError={(e) => {
                          const target = e.currentTarget;
                          const directUrl = resolveAuditImageUrl(session.start_km_image, true);
                          if (target.src !== directUrl) {
                            target.src = directUrl;
                          }
                        }}
                        className='h-full w-full object-cover transition-transform group-hover:scale-105'
                      />
                    </button>
                  ) : (
                    <div className='h-32 rounded-lg border border-dashed flex items-center justify-center text-[11px] text-muted-foreground'>
                      لا توجد صورة بداية
                    </div>
                  )}
                </div>

                {/* End KM Photo */}
                <div className='rounded-xl border border-border/60 bg-muted/20 p-2.5 flex flex-col gap-2'>
                  <div className='flex items-center justify-between text-xs'>
                    <span className='font-semibold text-muted-foreground'>عداد النهاية</span>
                    <Badge variant='outline' className='font-mono text-[11px]'>
                      {session?.end_km} كم
                    </Badge>
                  </div>
                  {session?.end_km_image ? (
                    <button
                      type='button'
                      onClick={() =>
                        onPreviewImage({
                          url: session.end_km_image!,
                          title: 'صورة عداد النهاية',
                          reading: session.end_km,
                          employeeName: session.employee_name || session.employee?.name || ''
                        })
                      }
                      className='relative group rounded-lg overflow-hidden border border-border/40 bg-black/5 h-32 w-full flex items-center justify-center'
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveAuditImageUrl(session.end_km_image)}
                        alt='End KM'
                        referrerPolicy='no-referrer'
                        onError={(e) => {
                          const target = e.currentTarget;
                          const directUrl = resolveAuditImageUrl(session.end_km_image, true);
                          if (target.src !== directUrl) {
                            target.src = directUrl;
                          }
                        }}
                        className='h-full w-full object-cover transition-transform group-hover:scale-105'
                      />
                    </button>
                  ) : (
                    <div className='h-32 rounded-lg border border-dashed flex items-center justify-center text-[11px] text-muted-foreground'>
                      لا توجد صورة نهاية
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Editable Fields Grid */}
          <div className='grid grid-cols-2 gap-3.5'>
            <div className='space-y-1'>
              <label className='text-xs font-semibold text-foreground block'>
                عدد الطلبات المنجزة
              </label>
              <Input
                type='number'
                value={editOrdersCount}
                onChange={(e) => setEditOrdersCount(Number(e.target.value))}
                className='font-mono text-sm'
              />
              {session?.original_orders_count ? (
                <span className='text-[10px] text-muted-foreground block'>
                  المدخل الأصلي: {session.original_orders_count}
                </span>
              ) : null}
            </div>

            <div className='space-y-1'>
              <label className='text-xs font-semibold text-foreground block'>
                تكلفة الوقود (ر.س)
              </label>
              <Input
                type='number'
                step='0.1'
                value={editFuelCost}
                onChange={(e) => setEditFuelCost(Number(e.target.value))}
                className='font-mono text-sm'
              />
            </div>

            <div className='space-y-1'>
              <label className='text-xs font-semibold text-foreground block'>
                قراءة عداد البداية (كم)
              </label>
              <Input
                type='number'
                value={editStartKM}
                onChange={(e) => setEditStartKM(Number(e.target.value))}
                className='font-mono text-sm'
              />
            </div>

            <div className='space-y-1'>
              <label className='text-xs font-semibold text-foreground block'>
                قراءة عداد النهاية (كم)
              </label>
              <Input
                type='number'
                value={editEndKM}
                onChange={(e) => setEditEndKM(Number(e.target.value))}
                className='font-mono text-sm'
              />
            </div>
          </div>

          {/* Calculated Distance Feedback */}
          <div className='bg-primary/5 border border-primary/20 rounded-xl p-3.5 flex items-center justify-between text-xs'>
            <span className='text-muted-foreground font-medium'>المسافة المحسوبة بعد التدقيق:</span>
            <span className='font-bold text-primary font-mono text-base'>
              {editEndKM > editStartKM ? `${(editEndKM - editStartKM).toFixed(1)} كم` : '0 كم'}
            </span>
          </div>

          <div className='space-y-1.5'>
            <label className='text-xs font-semibold text-foreground block'>
              ملاحظات المشرف على المصادقة / سبب التعديل (اختياري)
            </label>
            <Textarea
              placeholder='أدخل أي ملاحظات حول قراءة العدادات أو سبب تعديل الطلبات...'
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              rows={3}
              className='text-sm'
            />
          </div>
        </div>

        <SheetFooter className='p-4 border-t bg-muted/20 flex items-center justify-end gap-2'>
          <Button type='button' variant='outline' onClick={onClose} disabled={isPending}>
            إلغاء
          </Button>
          <Button
            type='button'
            variant='default'
            onClick={onSaveEdits}
            disabled={isPending}
            className='gap-1.5 bg-[#212121] text-white hover:bg-[#e15200] dark:bg-[#f5f5f5] dark:text-[#141416] dark:hover:bg-[#e15200] dark:hover:text-white'
          >
            <IconEdit className='h-4 w-4' />
            {isPending ? 'جاري حفظ التعديل...' : 'حفظ التعديلات'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
