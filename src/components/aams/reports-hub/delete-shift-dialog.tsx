'use client';

import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { ar } from 'date-fns/locale';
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
import type { WorkSessionDetail } from '@/types/aams';

interface DeleteShiftDialogProps {
  deleteTarget: WorkSessionDetail | null;
  dir: 'rtl' | 'ltr';
  isDeleting: boolean;
  onClose: () => void;
  onConfirmDelete: (sessionId: string) => void;
}

export function DeleteShiftDialog({
  deleteTarget,
  dir,
  isDeleting,
  onClose,
  onConfirmDelete
}: DeleteShiftDialogProps) {
  return (
    <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent dir={dir}>
        <AlertDialogHeader>
          <AlertDialogTitle>تأكيد حذف الشفت</AlertDialogTitle>
          <AlertDialogDescription>
            هل أنت متأكد من حذف شفت المندوب{' '}
            <strong className='text-foreground'>{deleteTarget?.employee_name}</strong>
            {deleteTarget?.start_time ? (
              <>
                {' '}
                بتاريخ{' '}
                <strong className='font-mono text-foreground'>
                  {formatRiyadh(new Date(deleteTarget.start_time), 'yyyy-MM-dd · hh:mm a', {
                    locale: ar
                  })}
                </strong>
              </>
            ) : null}{' '}
            ({deleteTarget?.orders_count ?? 0} طلب)؟ سيتم إزالته من كشف الشفتات والتقارير والحضور.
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
            {isDeleting ? 'جاري الحذف...' : 'نعم، احذف الشفت'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
