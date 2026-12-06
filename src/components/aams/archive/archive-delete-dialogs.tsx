'use client';

import React from 'react';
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
import { AlertTriangle, Trash2 } from 'lucide-react';
import type { ArchivedItem } from '@/types/aams';

interface ArchiveDeleteDialogsProps {
  deleteTarget: ArchivedItem | null;
  onCloseSingle: () => void;
  onConfirmSingle: () => void;
  isBulkDeleteOpen: boolean;
  onBulkDeleteOpenChange: (open: boolean) => void;
  selectedCount: number;
  onConfirmBulk: () => void;
  isActionLoading: boolean;
}

export function ArchiveDeleteDialogs({
  deleteTarget,
  onCloseSingle,
  onConfirmSingle,
  isBulkDeleteOpen,
  onBulkDeleteOpenChange,
  selectedCount,
  onConfirmBulk,
  isActionLoading
}: ArchiveDeleteDialogsProps) {
  return (
    <>
      {/* Single Item Permanent Delete Confirmation Modal */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && onCloseSingle()}>
        <AlertDialogContent dir='rtl' className='max-w-md'>
          <AlertDialogHeader className='text-right space-y-3'>
            <div className='size-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center'>
              <AlertTriangle className='size-6' />
            </div>
            <AlertDialogTitle className='text-lg font-bold text-foreground'>
              تأكيد الحذف النهائي بلا رجعة
            </AlertDialogTitle>
            <AlertDialogDescription className='text-xs text-muted-foreground leading-relaxed'>
              أنت على وشك حذف العنصر{' '}
              <strong className='text-foreground'>«{deleteTarget?.title}»</strong> نهائياً من قاعدة
              البيانات.
              <br />
              <span className='font-bold text-rose-600 block mt-2'>
                ⚠️ تنبيه: هذه العملية لا يمكن التراجع عنها، وستتم إزالة كافة السجلات المرتبطة بهذا
                العنصر للأبد.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='flex-row-reverse justify-start gap-2 pt-2'>
            <AlertDialogAction
              onClick={onConfirmSingle}
              disabled={isActionLoading}
              className='bg-rose-600 hover:bg-rose-700 text-white font-bold gap-1.5'
            >
              <Trash2 className='size-4' />
              تأكيد الحذف النهائي
            </AlertDialogAction>
            <AlertDialogCancel disabled={isActionLoading} className='font-semibold'>
              إلغاء
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Permanent Delete Confirmation Modal */}
      <AlertDialog open={isBulkDeleteOpen} onOpenChange={onBulkDeleteOpenChange}>
        <AlertDialogContent dir='rtl' className='max-w-md'>
          <AlertDialogHeader className='text-right space-y-3'>
            <div className='size-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center'>
              <AlertTriangle className='size-6' />
            </div>
            <AlertDialogTitle className='text-lg font-bold text-foreground'>
              تأكيد الحذف النهائي لـ {selectedCount} عنصر
            </AlertDialogTitle>
            <AlertDialogDescription className='text-xs text-muted-foreground leading-relaxed'>
              أنت على وشك حذف <strong className='text-foreground'>{selectedCount}</strong> عنصر محدد
              نهائياً من قاعدة البيانات.
              <br />
              <span className='font-bold text-rose-600 block mt-2'>
                ⚠️ تنبيه: لا يمكن استرجاع هذه العناصر بعد تنفيذ هذا الإجراء.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='flex-row-reverse justify-start gap-2 pt-2'>
            <AlertDialogAction
              onClick={onConfirmBulk}
              disabled={isActionLoading}
              className='bg-rose-600 hover:bg-rose-700 text-white font-bold gap-1.5'
            >
              <Trash2 className='size-4' />
              حذف الكل نهائياً
            </AlertDialogAction>
            <AlertDialogCancel disabled={isActionLoading} className='font-semibold'>
              إلغاء
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
