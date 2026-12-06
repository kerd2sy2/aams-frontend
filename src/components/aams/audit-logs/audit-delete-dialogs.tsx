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
import { Trash2, AlertTriangle, ShieldAlert } from 'lucide-react';

interface AuditDeleteDialogsProps {
  singleDeleteId: string | null;
  onCloseSingleDelete: () => void;
  onConfirmSingleDelete: () => void;
  isBulkDeleteOpen: boolean;
  onBulkDeleteOpenChange: (open: boolean) => void;
  selectedCount: number;
  onConfirmBulkDelete: () => void;
  isClearAllOpen: boolean;
  onClearAllOpenChange: (open: boolean) => void;
  totalCount: number;
  onConfirmClearAll: () => void;
  isDeleting: boolean;
}

export function AuditDeleteDialogs({
  singleDeleteId,
  onCloseSingleDelete,
  onConfirmSingleDelete,
  isBulkDeleteOpen,
  onBulkDeleteOpenChange,
  selectedCount,
  onConfirmBulkDelete,
  isClearAllOpen,
  onClearAllOpenChange,
  totalCount,
  onConfirmClearAll,
  isDeleting
}: AuditDeleteDialogsProps) {
  return (
    <>
      <AlertDialog open={!!singleDeleteId} onOpenChange={(open) => !open && onCloseSingleDelete()}>
        <AlertDialogContent dir='rtl' className='max-w-md'>
          <AlertDialogHeader className='text-right space-y-2'>
            <div className='size-10 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center'>
              <AlertTriangle className='size-5' />
            </div>
            <AlertDialogTitle className='text-base font-bold text-foreground'>
              تأكيد حذف سجل العملية نهائياً
            </AlertDialogTitle>
            <AlertDialogDescription className='text-xs text-muted-foreground'>
              هل أنت متأكد من رغبتك في حذف هذا السجل نهائياً من قاعدة البيانات؟ لا يمكن التراجع عن هذه
              الخطوة.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='flex-row-reverse justify-start gap-2 pt-2'>
            <AlertDialogAction
              onClick={onConfirmSingleDelete}
              disabled={isDeleting}
              className='bg-rose-600 hover:bg-rose-700 text-white font-bold gap-1.5'
            >
              <Trash2 className='size-3.5' />
              حذف نهائي
            </AlertDialogAction>
            <AlertDialogCancel disabled={isDeleting}>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isBulkDeleteOpen} onOpenChange={onBulkDeleteOpenChange}>
        <AlertDialogContent dir='rtl' className='max-w-md'>
          <AlertDialogHeader className='text-right space-y-2'>
            <div className='size-10 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center'>
              <AlertTriangle className='size-5' />
            </div>
            <AlertDialogTitle className='text-base font-bold text-foreground'>
              تأكيد حذف {selectedCount} سجل محدد
            </AlertDialogTitle>
            <AlertDialogDescription className='text-xs text-muted-foreground'>
              سيتم حذف كافة السجلات المحددة نهائياً وبلا رجعة من قاعدة البيانات.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='flex-row-reverse justify-start gap-2 pt-2'>
            <AlertDialogAction
              onClick={onConfirmBulkDelete}
              disabled={isDeleting}
              className='bg-rose-600 hover:bg-rose-700 text-white font-bold gap-1.5'
            >
              <Trash2 className='size-3.5' />
              حذف المحدد نهائياً
            </AlertDialogAction>
            <AlertDialogCancel disabled={isDeleting}>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isClearAllOpen} onOpenChange={onClearAllOpenChange}>
        <AlertDialogContent dir='rtl' className='max-w-md'>
          <AlertDialogHeader className='text-right space-y-3'>
            <div className='size-12 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center'>
              <ShieldAlert className='size-6' />
            </div>
            <AlertDialogTitle className='text-lg font-bold text-foreground'>
              تفريغ ومسح سجل العمليات بالكامل
            </AlertDialogTitle>
            <AlertDialogDescription className='text-xs text-muted-foreground leading-relaxed'>
              أنت على وشك{' '}
              <strong className='text-rose-600'>
                حذف كافة سجلات العمليات والنشاطات ({totalCount} سجل)
              </strong>{' '}
              نهائياً من قاعدة البيانات.
              <br />
              <span className='font-bold text-rose-600 block mt-2'>
                ⚠️ تحذير: هذه العملية لا يمكن التراجع عنها وستقوم بتصفير سجل النشاط بالكامل.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='flex-row-reverse justify-start gap-2 pt-2'>
            <AlertDialogAction
              onClick={onConfirmClearAll}
              disabled={isDeleting}
              className='bg-rose-600 hover:bg-rose-700 text-white font-bold gap-1.5'
            >
              <Trash2 className='size-4' />
              تأكيد مسح كافة السجلات نهائياً
            </AlertDialogAction>
            <AlertDialogCancel disabled={isDeleting}>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
