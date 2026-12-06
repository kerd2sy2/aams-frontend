'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import type { PurchaseInvoice } from '@/types/aams';
import { ChevronLeft, ChevronRight, Eye, Plus, Receipt, Trash2 } from 'lucide-react';
import { formatSar, INV_PAGE_SIZE } from './use-inventory-page';

interface InventoryInvoicesTabProps {
  isLoading: boolean;
  purchases: PurchaseInvoice[];
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onCreatePurchase: () => void;
  onPreviewInvoice: (inv: PurchaseInvoice) => void;
  onDeleteInvoice: (inv: PurchaseInvoice) => void;
}

export function InventoryInvoicesTab({
  isLoading,
  purchases,
  total,
  page,
  totalPages,
  onPageChange,
  onCreatePurchase,
  onPreviewInvoice,
  onDeleteInvoice
}: InventoryInvoicesTabProps) {
  if (isLoading) {
    return (
      <div className='space-y-3 p-5'>
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className='h-14 w-full rounded-xl' />
        ))}
      </div>
    );
  }

  if (purchases.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center gap-3 px-5 py-16 text-center'>
        <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/50'>
          <Receipt className='size-6' />
        </div>
        <p className='text-sm font-extrabold text-foreground'>لا توجد فواتير مشتريات</p>
        <Button
          type='button'
          variant='brand'
          size='sm'
          className='rounded-full'
          onClick={onCreatePurchase}
        >
          <Plus className='me-1 size-4' />
          تسجيل فاتورة مشتريات
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className='overflow-x-auto'>
        <table className='w-full border-collapse text-right'>
          <thead>
            <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
              <th className='px-5 py-3'>رقم الفاتورة</th>
              <th className='px-4 py-3'>المورد</th>
              <th className='px-4 py-3'>التاريخ</th>
              <th className='px-4 py-3'>الأصناف</th>
              <th className='px-4 py-3 text-left'>الإجمالي</th>
              <th className='px-4 py-3 text-center'>إجراءات</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-border/50 text-sm'>
            {purchases.map((inv) => (
              <tr key={inv.id} className='transition-colors hover:bg-muted/30'>
                <td className='px-5 py-3.5 font-mono text-xs font-black whitespace-nowrap text-foreground'>
                  #{inv.invoice_number}
                </td>
                <td className='px-4 py-3.5'>
                  <p className='font-extrabold text-foreground'>{inv.supplier_name}</p>
                  {inv.created_by_name && (
                    <p className='mt-0.5 text-[11px] text-muted-foreground'>
                      بواسطة {inv.created_by_name}
                    </p>
                  )}
                </td>
                <td className='px-4 py-3.5 font-mono text-xs whitespace-nowrap text-muted-foreground'>
                  {inv.invoice_date ? formatRiyadh(new Date(inv.invoice_date), 'yyyy-MM-dd') : '—'}
                </td>
                <td className='px-4 py-3.5 whitespace-nowrap'>
                  <span className='rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-bold text-foreground'>
                    {(inv.items ?? []).length} أصناف
                  </span>
                </td>
                <td className='px-4 py-3.5 text-left whitespace-nowrap'>
                  <span className='font-mono text-sm font-black text-foreground'>
                    {formatSar(inv.total_amount)}
                  </span>
                  <span className='ms-1 text-[11px] font-semibold text-muted-foreground'>ر.س</span>
                </td>
                <td className='px-4 py-3.5 text-center whitespace-nowrap'>
                  <div className='inline-flex items-center gap-1'>
                    <button
                      type='button'
                      onClick={() => onPreviewInvoice(inv)}
                      title='عرض تفاصيل الفاتورة'
                      className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                    >
                      <Eye className='size-4' />
                    </button>
                    <button
                      type='button'
                      onClick={() => onDeleteInvoice(inv)}
                      title='حذف الفاتورة وعكس الرصيد'
                      className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                    >
                      <Trash2 className='size-3.5' />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {total > INV_PAGE_SIZE && (
        <div className='flex items-center justify-between border-t border-border/70 bg-muted/20 px-5 py-3.5'>
          <p className='text-xs font-semibold text-muted-foreground'>
            صفحة <span className='font-mono font-bold text-foreground'>{page}</span> من{' '}
            <span className='font-mono font-bold text-foreground'>{totalPages}</span>
          </p>
          <div className='flex items-center gap-1.5'>
            <button
              type='button'
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold disabled:opacity-45'
            >
              <ChevronRight className='size-3.5' />
              السابق
            </button>
            <button
              type='button'
              disabled={page >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold disabled:opacity-45'
            >
              التالي
              <ChevronLeft className='size-3.5' />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
