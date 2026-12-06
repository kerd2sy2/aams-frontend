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
import type { CustodyLog } from '@/types/aams';
import { money } from './custody-logs-constants';

interface CustodyLogDeleteDialogProps {
  deleteTarget: CustodyLog | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (logId: string) => void;
}

export function CustodyLogDeleteDialog({
  deleteTarget,
  isPending,
  onClose,
  onConfirm
}: CustodyLogDeleteDialogProps) {
  return (
    <AlertDialog
      open={Boolean(deleteTarget)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent dir='rtl'>
        <AlertDialogHeader>
          <AlertDialogTitle>تأكيد حذف الحركة</AlertDialogTitle>
          <AlertDialogDescription>
            {deleteTarget?.action_type === 'ADD_CUSTODY'
              ? `هل أنت متأكد من إلغاء العهدة المضافة بقيمة ${money(deleteTarget.amount)} ر.س؟ سيتم خصم المبلغ وإعادة احتساب رصيد العهدة تلقائياً.`
              : `هل أنت متأكد من حذف هذه الحركة بقيمة ${money(deleteTarget?.amount || 0)} ر.س؟`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className='gap-2'>
          <AlertDialogCancel disabled={isPending}>إلغاء</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              if (deleteTarget) onConfirm(deleteTarget.id);
            }}
            className='bg-rose-600 text-white hover:bg-rose-700'
          >
            {isPending ? 'جاري الحذف...' : 'نعم، احذف الحركة'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
