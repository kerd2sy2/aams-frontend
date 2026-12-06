'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';
import type { InventoryTransaction } from '@/types/aams';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  History,
  Trash2
} from 'lucide-react';
import { TX_PAGE_SIZE } from './use-inventory-page';

interface InventoryTransactionsTabProps {
  isLoading: boolean;
  isFetching: boolean;
  transactions: InventoryTransaction[];
  branchNameById: Map<string, string>;
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onDeleteTransaction: (tx: InventoryTransaction) => void;
}

export function InventoryTransactionsTab({
  isLoading,
  isFetching,
  transactions,
  branchNameById,
  total,
  page,
  totalPages,
  onPageChange,
  onDeleteTransaction
}: InventoryTransactionsTabProps) {
  if (isLoading) {
    return (
      <div className='space-y-3 p-5'>
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className='h-14 w-full rounded-xl' />
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center gap-2 px-5 py-16 text-center'>
        <History className='size-8 text-muted-foreground/40' />
        <p className='text-sm font-extrabold text-foreground'>لا توجد حركات مطابقة</p>
      </div>
    );
  }

  return (
    <>
      <div className='overflow-x-auto'>
        <table className='w-full border-collapse text-right'>
          <thead>
            <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
              <th className='px-5 py-3'>النوع</th>
              <th className='px-4 py-3'>الصنف</th>
              <th className='px-4 py-3'>البيان والملاحظات</th>
              <th className='px-4 py-3'>الفرع والوقت</th>
              <th className='px-4 py-3 text-left'>الكمية</th>
              <th className='w-14 px-4 py-3 text-center'>حذف</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-border/50 text-sm'>
            {transactions.map((tx) => {
              const isIn = tx.type === 'in';
              const bName = tx.branch_id
                ? branchNameById.get(tx.branch_id) || 'الفرع الأول'
                : 'عام (بدون فرع)';
              const timeStr = tx.created_at
                ? formatRiyadh(new Date(tx.created_at), 'yyyy-MM-dd · HH:mm')
                : '—';

              return (
                <tr key={tx.id} className='transition-colors hover:bg-muted/30'>
                  <td className='px-5 py-3.5 whitespace-nowrap'>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                        isIn
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                          : 'bg-orange-500/12 text-orange-800 dark:text-orange-300'
                      )}
                    >
                      {isIn ? (
                        <ArrowDownLeft className='size-3' />
                      ) : (
                        <ArrowUpRight className='size-3' />
                      )}
                      {isIn ? 'وارد' : 'صرف'}
                    </span>
                  </td>

                  <td className='px-4 py-3.5 font-extrabold whitespace-nowrap text-foreground'>
                    {tx.item?.name || 'صنف'}
                  </td>

                  <td className='max-w-[340px] px-4 py-3.5 text-xs font-medium text-muted-foreground'>
                    <p className='line-clamp-2'>{tx.notes || '—'}</p>
                  </td>

                  <td className='px-4 py-3.5 whitespace-nowrap'>
                    <p className='text-xs font-bold text-foreground'>{bName}</p>
                    <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>{timeStr}</p>
                  </td>

                  <td className='px-4 py-3.5 text-left whitespace-nowrap'>
                    <span
                      className={cn(
                        'font-mono text-sm font-black tabular-nums',
                        isIn
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      )}
                    >
                      {isIn ? '+' : '-'}
                      {tx.quantity}
                    </span>
                    <span className='ms-1 text-[11px] font-semibold text-muted-foreground'>
                      {tx.item?.unit || ''}
                    </span>
                  </td>

                  <td className='px-4 py-3.5 text-center'>
                    <button
                      type='button'
                      onClick={() => onDeleteTransaction(tx)}
                      title='حذف الحركة وعكس تأثيرها'
                      className='inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                    >
                      <Trash2 className='size-3.5' />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {total > TX_PAGE_SIZE && (
        <div className='flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-5 py-3.5'>
          <p className='text-xs font-semibold text-muted-foreground'>
            عرض{' '}
            <span className='font-mono font-bold text-foreground'>
              {(page - 1) * TX_PAGE_SIZE + 1}–{Math.min(page * TX_PAGE_SIZE, total)}
            </span>{' '}
            من أصل <span className='font-mono font-bold text-foreground'>{total}</span> حركة
          </p>
          <div className='flex items-center gap-1.5'>
            <button
              type='button'
              disabled={page <= 1 || isFetching}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold disabled:opacity-45'
            >
              <ChevronRight className='size-3.5' />
              السابق
            </button>
            <span className='px-2 font-mono text-xs font-extrabold'>
              {page} / {totalPages}
            </span>
            <button
              type='button'
              disabled={page >= totalPages || isFetching}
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
