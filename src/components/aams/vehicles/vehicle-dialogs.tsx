'use client';

import { AlertTriangle, Droplet, ExternalLink, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import type { Vehicle } from '@/types/aams';
import type { PreviewImageState } from './types';
import { resolveRegistrationImageUrl } from './use-vehicles-page';

interface VehicleDialogsProps {
  deleteTarget: Vehicle | null;
  onCloseDelete: () => void;
  onConfirmDelete: (id: string) => void;
  isDeleting: boolean;
  oilChangingVehicle: Vehicle | null;
  onCloseOilChange: () => void;
  onConfirmOilChange: (id: string) => void;
  isRecordingOilChange: boolean;
  previewImage: PreviewImageState | null;
  onClosePreview: () => void;
  previewFallbackTried: boolean;
  onPreviewFallbackTried: () => void;
  previewLoadError: boolean;
  onPreviewLoadError: () => void;
}

export function VehicleDialogs({
  deleteTarget,
  onCloseDelete,
  onConfirmDelete,
  isDeleting,
  oilChangingVehicle,
  onCloseOilChange,
  onConfirmOilChange,
  isRecordingOilChange,
  previewImage,
  onClosePreview,
  previewFallbackTried,
  onPreviewFallbackTried,
  previewLoadError,
  onPreviewLoadError
}: VehicleDialogsProps) {
  return (
    <>
      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) onCloseDelete();
        }}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف المركبة</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف المركبة رقم ({deleteTarget?.plate_number})؟ لا يمكن التراجع عن هذا
              الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={isDeleting}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                if (deleteTarget) onConfirmDelete(deleteTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {isDeleting ? 'جاري الحذف...' : 'نعم، احذف المركبة'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Oil Change Confirmation Modal */}
      <Dialog open={!!oilChangingVehicle} onOpenChange={(open) => !open && onCloseOilChange()}>
        <DialogContent className='sm:max-w-[420px]' dir='rtl'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2 text-base font-extrabold text-rose-600'>
              <Droplet className='size-5' />
              تسجيل غيار زيت
            </DialogTitle>
            <DialogDescription className='text-xs'>
              سيتم تصفير عداد الزيت لتكون قراءة آخر غيار مساوية للعداد الحالي وخصم عبوة زيت من
              المخزن تلقائياً.
            </DialogDescription>
          </DialogHeader>

          {oilChangingVehicle && (
            <div className='space-y-3'>
              <div className='flex justify-center rounded-2xl bg-muted/40 py-3'>
                <SaudiPlate plate={oilChangingVehicle.plate_number} size='xs' />
              </div>
              <div className='space-y-2 rounded-2xl border bg-muted/30 p-4 text-xs'>
                <div className='flex justify-between'>
                  <span className='text-muted-foreground'>العداد الحالي:</span>
                  <span className='font-mono font-bold'>
                    {(oilChangingVehicle.current_km ?? 0).toLocaleString('en-US')} كم
                  </span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-muted-foreground'>المسافة منذ آخر غيار:</span>
                  <span className='font-mono font-bold text-rose-600'>
                    {Math.max(
                      0,
                      (oilChangingVehicle.current_km || 0) -
                        (oilChangingVehicle.last_oil_change_km || 0)
                    ).toLocaleString('en-US')}{' '}
                    كم
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className='gap-2 pt-2'>
            <Button
              type='button'
              variant='outline'
              className='rounded-full'
              onClick={onCloseOilChange}
              disabled={isRecordingOilChange}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              variant='destructive'
              className='gap-1.5 rounded-full font-bold'
              onClick={() => oilChangingVehicle && onConfirmOilChange(oilChangingVehicle.id)}
              disabled={isRecordingOilChange}
            >
              {isRecordingOilChange ? (
                <Loader2 className='size-4 animate-spin' />
              ) : (
                <Droplet className='size-4' />
              )}
              تأكيد غيار الزيت
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Registration Image Preview Dialog */}
      <Dialog open={!!previewImage} onOpenChange={(open) => !open && onClosePreview()}>
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl' dir='rtl'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2 text-base font-extrabold'>
              <FileText className='size-5 text-[#e15200]' />
              {previewImage?.title || 'صورة استمارة المركبة'}
            </DialogTitle>
          </DialogHeader>
          <div className='flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-2xl bg-muted/30 p-3'>
            {previewImage?.url ? (
              previewLoadError ? (
                <div className='flex flex-col items-center justify-center gap-2 p-6 text-center'>
                  <AlertTriangle className='size-8 text-amber-500' />
                  <p className='text-sm font-semibold text-foreground'>
                    تعذر عرض الصورة داخل النافذة
                  </p>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolveRegistrationImageUrl(previewImage.url, previewFallbackTried)}
                  alt='استمارة المركبة'
                  referrerPolicy='no-referrer'
                  onError={() => {
                    if (!previewFallbackTried) onPreviewFallbackTried();
                    else onPreviewLoadError();
                  }}
                  className='max-h-[70vh] w-auto max-w-full rounded-xl object-contain shadow-sm'
                />
              )
            ) : null}
          </div>
          <DialogFooter className='flex items-center justify-between gap-2 sm:justify-between'>
            <Button
              type='button'
              variant='outline'
              className='rounded-full'
              onClick={onClosePreview}
            >
              إغلاق
            </Button>
            {previewImage?.url && (
              <a
                href={resolveRegistrationImageUrl(previewImage.url, true)}
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex items-center gap-1.5 text-xs font-bold text-[#e15200] hover:underline'
              >
                <ExternalLink className='size-3.5' />
                فتح الصورة الأصلية
              </a>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
