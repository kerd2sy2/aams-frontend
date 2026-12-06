'use client';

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
import type { InventoryItem, InventoryTransaction, PurchaseInvoice } from '@/types/aams';

interface InventoryDeleteDialogsProps {
  deleteItemTarget: InventoryItem | null;
  onCloseDeleteItem: () => void;
  isDeletingItem: boolean;
  onConfirmDeleteItem: (id: string) => void;
  deleteInvoiceTarget: PurchaseInvoice | null;
  onCloseDeleteInvoice: () => void;
  isDeletingInvoice: boolean;
  onConfirmDeleteInvoice: (id: string) => void;
  deleteTxTarget: InventoryTransaction | null;
  onCloseDeleteTx: () => void;
  isDeletingTx: boolean;
  onConfirmDeleteTx: (id: string) => void;
}

export function InventoryDeleteDialogs({
  deleteItemTarget,
  onCloseDeleteItem,
  isDeletingItem,
  onConfirmDeleteItem,
  deleteInvoiceTarget,
  onCloseDeleteInvoice,
  isDeletingInvoice,
  onConfirmDeleteInvoice,
  deleteTxTarget,
  onCloseDeleteTx,
  isDeletingTx,
  onConfirmDeleteTx
}: InventoryDeleteDialogsProps) {
  return (
    <>
      <AlertDialog
        open={Boolean(deleteItemTarget)}
        onOpenChange={(open) => !open && onCloseDeleteItem()}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف الصنف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف الصنف «{deleteItemTarget?.name}» من المخزن؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={isDeletingItem}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeletingItem}
              onClick={(e) => {
                e.preventDefault();
                if (deleteItemTarget) onConfirmDeleteItem(deleteItemTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {isDeletingItem ? 'جاري الحذف...' : 'نعم، احذف الصنف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteInvoiceTarget)}
        onOpenChange={(open) => !open && onCloseDeleteInvoice()}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف فاتورة المشتريات</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف الفاتورة رقم #{deleteInvoiceTarget?.invoice_number} وعكس الكميات الواردة منها
              تلقائياً من رصيد المخزن.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={isDeletingInvoice}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeletingInvoice}
              onClick={(e) => {
                e.preventDefault();
                if (deleteInvoiceTarget) onConfirmDeleteInvoice(deleteInvoiceTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {isDeletingInvoice ? 'جاري الحذف...' : 'نعم، احذف الفاتورة'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(deleteTxTarget)}
        onOpenChange={(open) => !open && onCloseDeleteTx()}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف حركة المخزن</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف هذه الحركة ({deleteTxTarget?.type === 'in' ? 'وارد' : 'صرف'}{' '}
              {deleteTxTarget?.quantity} {deleteTxTarget?.item?.unit || ''}) وإعادة احتساب رصيد
              الصنف تلقائياً.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={isDeletingTx}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeletingTx}
              onClick={(e) => {
                e.preventDefault();
                if (deleteTxTarget) onConfirmDeleteTx(deleteTxTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {isDeletingTx ? 'جاري الحذف...' : 'نعم، احذف الحركة'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
