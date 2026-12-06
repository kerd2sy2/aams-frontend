'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import type { WorkSessionDetail } from '@/types/aams';
import { IconCheck, IconPhoto, IconArrowsDiff, IconEdit } from '@tabler/icons-react';
import { resolveAuditImageUrl, type PreviewImageState } from './odometer-audit-types';

interface OdometerAuditDialogsProps {
  previewImage: PreviewImageState | null;
  onClosePreview: () => void;
  comparisonSession: WorkSessionDetail | null;
  onCloseComparison: () => void;
  approvingId: string | null;
  onOpenReview: (session: WorkSessionDetail) => void;
  onQuickApprove: (session: WorkSessionDetail) => void;
}

export function OdometerAuditDialogs({
  previewImage,
  onClosePreview,
  comparisonSession,
  onCloseComparison,
  approvingId,
  onOpenReview,
  onQuickApprove
}: OdometerAuditDialogsProps) {
  return (
    <>
      {/* ================= DIALOG 1: SINGLE IMAGE PREVIEW ================= */}
      <Dialog open={!!previewImage} onOpenChange={() => onClosePreview()}>
        <DialogContent className='max-w-xl' dir='rtl'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <IconPhoto className='h-5 w-5 text-primary' />
              {previewImage?.title} — {previewImage?.employeeName}
            </DialogTitle>
            <DialogDescription>
              قراءة العداد المسجلة بالنظام:{' '}
              <span className='font-bold text-foreground font-mono'>
                {previewImage?.reading} كم
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className='rounded-xl overflow-hidden border border-border/60 bg-black/5 flex items-center justify-center my-2 max-h-[450px]'>
            {previewImage?.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolveAuditImageUrl(previewImage.url)}
                alt={previewImage.title}
                referrerPolicy='no-referrer'
                onError={(e) => {
                  const target = e.currentTarget;
                  const directUrl = resolveAuditImageUrl(previewImage.url, true);
                  if (target.src !== directUrl) {
                    target.src = directUrl;
                  }
                }}
                className='w-full h-auto max-h-[440px] object-contain rounded-lg'
              />
            ) : (
              <div className='p-12 text-muted-foreground text-sm'>لا توجد صورة متوفرة</div>
            )}
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={onClosePreview}>
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= DIALOG 2: SIDE-BY-SIDE COMPARISON ================= */}
      <Dialog open={!!comparisonSession} onOpenChange={() => onCloseComparison()}>
        <DialogContent className='max-w-4xl' dir='rtl'>
          <DialogHeader>
            <DialogTitle className='flex items-center justify-between'>
              <span className='flex items-center gap-2'>
                <IconArrowsDiff className='h-5 w-5 text-primary' />
                مقارنة وتدقيق عدادات الشفت —{' '}
                {comparisonSession?.employee_name || comparisonSession?.employee?.name}
              </span>
              <Badge variant='secondary' className='font-mono text-xs'>
                المسافة: {comparisonSession?.distance.toFixed(1)} كم
              </Badge>
            </DialogTitle>
            <DialogDescription>
              تدقيق بصري لصور عداد البداية وعداد النهاية لمطابقة القراءات المدخلة من المندوب
            </DialogDescription>
          </DialogHeader>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-4 my-2'>
            {/* Start Odometer Box */}
            <div className='border border-border/60 rounded-xl p-3 bg-muted/10 flex flex-col'>
              <div className='flex items-center justify-between mb-2'>
                <span className='font-bold text-sm text-foreground flex items-center gap-1.5'>
                  <span className='h-2.5 w-2.5 rounded-full bg-blue-500 inline-block' />
                  عداد البداية (Start KM)
                </span>
                <Badge variant='outline' className='font-mono font-bold'>
                  {comparisonSession?.start_km} كم
                </Badge>
              </div>
              <div className='rounded-lg overflow-hidden border border-border/40 bg-black/5 flex-1 flex items-center justify-center min-h-[260px] max-h-[300px]'>
                {comparisonSession?.start_km_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveAuditImageUrl(comparisonSession.start_km_image)}
                    alt='Start KM'
                    referrerPolicy='no-referrer'
                    onError={(e) => {
                      const target = e.currentTarget;
                      const directUrl = resolveAuditImageUrl(
                        comparisonSession.start_km_image,
                        true
                      );
                      if (target.src !== directUrl) {
                        target.src = directUrl;
                      }
                    }}
                    className='w-full h-full object-contain'
                  />
                ) : (
                  <div className='text-xs text-muted-foreground p-6'>
                    لم يتم رفع صورة لعداد البداية
                  </div>
                )}
              </div>
            </div>

            {/* End Odometer Box */}
            <div className='border border-border/60 rounded-xl p-3 bg-muted/10 flex flex-col'>
              <div className='flex items-center justify-between mb-2'>
                <span className='font-bold text-sm text-foreground flex items-center gap-1.5'>
                  <span className='h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block' />
                  عداد النهاية (End KM)
                </span>
                <Badge variant='outline' className='font-mono font-bold'>
                  {comparisonSession?.end_km} كم
                </Badge>
              </div>
              <div className='rounded-lg overflow-hidden border border-border/40 bg-black/5 flex-1 flex items-center justify-center min-h-[260px] max-h-[300px]'>
                {comparisonSession?.end_km_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveAuditImageUrl(comparisonSession.end_km_image)}
                    alt='End KM'
                    referrerPolicy='no-referrer'
                    onError={(e) => {
                      const target = e.currentTarget;
                      const directUrl = resolveAuditImageUrl(comparisonSession.end_km_image, true);
                      if (target.src !== directUrl) {
                        target.src = directUrl;
                      }
                    }}
                    className='w-full h-full object-contain'
                  />
                ) : (
                  <div className='text-xs text-muted-foreground p-6'>
                    لم يتم رفع صورة لعداد النهاية
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Shift Details Footer Banner */}
          <div className='bg-muted/30 border border-border/40 rounded-lg p-3 text-xs flex flex-wrap items-center justify-between gap-2'>
            <span>
              <strong>رقم الدباب:</strong> {comparisonSession?.motorcycle_number || '—'}
            </span>
            <span>
              <strong>الطلبات المنجزة:</strong> {comparisonSession?.orders_count}
            </span>
            <span>
              <strong>تكلفة الوقود:</strong> {comparisonSession?.fuel_cost} ر.س
            </span>
          </div>

          <DialogFooter className='gap-2'>
            <Button variant='outline' onClick={onCloseComparison}>
              إغلاق
            </Button>
            <Button
              type='button'
              variant='outline'
              onClick={() => {
                const s = comparisonSession;
                onCloseComparison();
                if (s) onOpenReview(s);
              }}
              className='gap-1.5'
            >
              <IconEdit className='h-4 w-4' />
              تعديل القراءات
            </Button>
            {comparisonSession && !comparisonSession.is_reviewed && (
              <Button
                type='button'
                variant='default'
                disabled={approvingId === comparisonSession.id}
                onClick={() => {
                  const s = comparisonSession;
                  onCloseComparison();
                  if (s) onQuickApprove(s);
                }}
                className='gap-1.5 bg-[#e15200] text-white hover:bg-[#c84800]'
              >
                <IconCheck className='h-4 w-4' />
                مصادقة مباشرة
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
