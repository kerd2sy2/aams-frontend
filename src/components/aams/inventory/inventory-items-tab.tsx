'use client';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { InventoryItem } from '@/types/aams';
import { Droplet, Minus, Package, Pencil, Plus, Trash2, Wrench } from 'lucide-react';

interface InventoryItemsTabProps {
  isLoading: boolean;
  items: InventoryItem[];
  onCreateNew: () => void;
  onStockAction: (target: { item: InventoryItem; action: 'add' | 'remove' }) => void;
  onEditItem: (item: InventoryItem) => void;
  onDeleteItem: (item: InventoryItem) => void;
}

export function InventoryItemsTab({
  isLoading,
  items,
  onCreateNew,
  onStockAction,
  onEditItem,
  onDeleteItem
}: InventoryItemsTabProps) {
  if (isLoading) {
    return (
      <div className='space-y-3 p-5'>
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className='h-14 w-full rounded-xl' />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center gap-3 px-5 py-16 text-center'>
        <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/50'>
          <Package className='size-6' />
        </div>
        <p className='text-sm font-extrabold text-foreground'>لا توجد أصناف مطابقة</p>
        <Button
          type='button'
          variant='brand'
          size='sm'
          className='rounded-full'
          onClick={onCreateNew}
        >
          <Plus className='me-1 size-4' />
          إضافة صنف جديد
        </Button>
      </div>
    );
  }

  return (
    <div className='overflow-x-auto'>
      <table className='w-full border-collapse text-right'>
        <thead>
          <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
            <th className='px-5 py-3'>الصنف</th>
            <th className='px-4 py-3'>التصنيف</th>
            <th className='px-4 py-3'>الرصيد الحالي</th>
            <th className='px-4 py-3'>حد التنبيه</th>
            <th className='px-4 py-3'>الحالة</th>
            <th className='px-4 py-3 text-center'>توريد / صرف</th>
            <th className='px-4 py-3 text-center'>إجراءات</th>
          </tr>
        </thead>
        <tbody className='divide-y divide-border/50 text-sm'>
          {items.map((item) => {
            const qty = Number(item.quantity || 0);
            const minAlert = Number(item.min_alert || 5);
            const isOut = qty <= 0;
            const isLow = qty > 0 && qty <= minAlert;
            const isOil = item.type === 'oil';

            return (
              <tr key={item.id} className='transition-colors hover:bg-muted/30'>
                <td className='px-5 py-3.5'>
                  <div className='flex items-center gap-3'>
                    <div
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-xl text-[#212121] dark:text-[#f5f5f5]',
                        isOil
                          ? 'bg-[#e0f2fe] dark:bg-sky-500/20'
                          : 'bg-[#f3e8ff] dark:bg-purple-500/20'
                      )}
                    >
                      {isOil ? (
                        <Droplet className='size-4' strokeWidth={2.2} />
                      ) : (
                        <Wrench className='size-4' strokeWidth={2.2} />
                      )}
                    </div>
                    <div className='min-w-0'>
                      <p className='truncate font-extrabold text-foreground'>{item.name}</p>
                      {(item.barcode || item.notes) && (
                        <p className='mt-0.5 truncate font-mono text-[11px] text-muted-foreground'>
                          {item.barcode ? `#${item.barcode}` : ''}
                          {item.barcode && item.notes ? ' · ' : ''}
                          {item.notes || ''}
                        </p>
                      )}
                    </div>
                  </div>
                </td>

                <td className='px-4 py-3.5 whitespace-nowrap'>
                  <span
                    className={cn(
                      'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                      isOil
                        ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                        : 'bg-purple-500/12 text-purple-700 dark:text-purple-300'
                    )}
                  >
                    {isOil ? 'زيوت محرك' : 'قطع غيار'}
                  </span>
                </td>

                <td className='px-4 py-3.5 whitespace-nowrap'>
                  <span
                    className={cn(
                      'font-mono text-base font-black tabular-nums',
                      isOut
                        ? 'text-rose-600 dark:text-rose-400'
                        : isLow
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-foreground'
                    )}
                  >
                    {qty.toLocaleString('en-US')}
                  </span>
                  <span className='ms-1 text-xs font-semibold text-muted-foreground'>
                    {item.unit || 'وحدة'}
                  </span>
                </td>

                <td className='px-4 py-3.5 font-mono text-xs font-bold whitespace-nowrap text-muted-foreground'>
                  {minAlert} {item.unit || ''}
                </td>

                <td className='px-4 py-3.5 whitespace-nowrap'>
                  {isOut ? (
                    <span className='inline-flex rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300'>
                      نفد الرصيد
                    </span>
                  ) : isLow ? (
                    <span className='inline-flex rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                      منخفض
                    </span>
                  ) : (
                    <span className='inline-flex rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                      متوفر
                    </span>
                  )}
                </td>

                <td className='px-4 py-3.5 text-center whitespace-nowrap'>
                  <div className='inline-flex items-center gap-1.5'>
                    <button
                      type='button'
                      onClick={() => onStockAction({ item, action: 'add' })}
                      className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-500/12 px-3 text-[11px] font-extrabold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white dark:text-emerald-300'
                    >
                      <Plus className='size-3' />
                      <span>توريد</span>
                    </button>
                    <button
                      type='button'
                      onClick={() => onStockAction({ item, action: 'remove' })}
                      className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#ffe2ce]/80 px-3 text-[11px] font-extrabold text-[#c94700] transition-colors hover:bg-[#e15200] hover:text-white dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'
                    >
                      <Minus className='size-3' />
                      <span>صرف</span>
                    </button>
                  </div>
                </td>

                <td className='px-4 py-3.5 text-center whitespace-nowrap'>
                  <div className='inline-flex items-center gap-1'>
                    <button
                      type='button'
                      onClick={() => onEditItem(item)}
                      title='تعديل الصنف'
                      className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                    >
                      <Pencil className='size-3.5' />
                    </button>
                    <button
                      type='button'
                      onClick={() => onDeleteItem(item)}
                      title='حذف الصنف'
                      className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                    >
                      <Trash2 className='size-3.5' />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
