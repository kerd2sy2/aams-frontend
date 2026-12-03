'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { NativeSelect } from '@/components/ui/native-select';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import type { Branch, Employee, InventoryItem } from '@/types/aams';
import { ArrowDownLeft, ArrowUpRight, Minus, Plus } from 'lucide-react';

export interface InventoryStockSheetProps {
  target: { item: InventoryItem; action: 'add' | 'remove' } | null;
  onClose: () => void;
  branches: Branch[];
  employees: Employee[];
  defaultBranchId?: string;
  isSubmitting: boolean;
  onSubmit: (payload: {
    item_id: string;
    action: 'add' | 'remove';
    quantity: number;
    branch_id?: string;
    employee_id?: string;
    notes?: string;
  }) => void;
}

export function InventoryStockSheet({
  target,
  onClose,
  branches,
  employees,
  defaultBranchId,
  isSubmitting,
  onSubmit
}: InventoryStockSheetProps) {
  const [quantity, setQuantity] = useState('1');
  const [branchId, setBranchId] = useState(defaultBranchId || '');
  const [employeeId, setEmployeeId] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!target) return;
    setQuantity('1');
    setBranchId(defaultBranchId || branches[0]?.id || '');
    setEmployeeId('');
    setNotes('');
  }, [target, defaultBranchId, branches]);

  const isAdd = target?.action === 'add';
  const currentQty = target?.item.quantity ?? 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const qty = parseInt(quantity, 10);
    if (!qty || qty <= 0) {
      toast.error('يرجى إدخال كمية صحيحة أكبر من صفر');
      return;
    }
    onSubmit({
      item_id: target.item.id,
      action: target.action,
      quantity: qty,
      branch_id: branchId || undefined,
      employee_id: !isAdd && employeeId ? employeeId : undefined,
      notes: notes.trim() || undefined
    });
  };

  return (
    <Sheet open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side='left'
        showCloseButton={false}
        className='flex w-full flex-col p-0 sm:max-w-md'
        dir='rtl'
      >
        <SheetHeader className='border-b border-border/60 p-6 text-right'>
          <SheetTitle className='flex items-center gap-2 text-base font-extrabold'>
            {isAdd ? (
              <span className='flex size-8 items-center justify-center rounded-xl bg-[#dcfce7] text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'>
                <ArrowDownLeft className='size-4' />
              </span>
            ) : (
              <span className='flex size-8 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#c94700] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'>
                <ArrowUpRight className='size-4' />
              </span>
            )}
            <span>{isAdd ? 'توريد كمية للمخزن' : 'صرف كمية من المخزن'}</span>
          </SheetTitle>
          <SheetDescription className='text-xs'>
            {target?.item.name} · الرصيد الحالي:{' '}
            <strong className='font-mono text-foreground'>
              {currentQty} {target?.item.unit || 'وحدة'}
            </strong>
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className='flex min-h-0 flex-1 flex-col'>
          <div className='flex-1 space-y-4 overflow-y-auto px-6 py-5'>
            {/* Quantity Stepper */}
            <div className='space-y-1.5'>
              <label className='text-xs font-bold text-muted-foreground'>
                الكمية ({target?.item.unit || 'وحدة'}) *
              </label>
              <div className='flex items-center gap-2'>
                <button
                  type='button'
                  onClick={() =>
                    setQuantity((q) => String(Math.max(1, (parseInt(q, 10) || 1) - 1)))
                  }
                  className='flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-muted/40 text-foreground hover:bg-muted'
                >
                  <Minus className='size-4' />
                </button>
                <Input
                  type='number'
                  min='1'
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className='h-10 text-center font-mono text-base font-black'
                />
                <button
                  type='button'
                  onClick={() => setQuantity((q) => String((parseInt(q, 10) || 0) + 1))}
                  className='flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-muted/40 text-foreground hover:bg-muted'
                >
                  <Plus className='size-4' />
                </button>
              </div>
              {/* Quick Amount Chips */}
              <div className='flex flex-wrap gap-1.5 pt-1'>
                {[1, 2, 5, 10, 24].map((n) => (
                  <button
                    key={n}
                    type='button'
                    onClick={() => setQuantity(String(n))}
                    className='cursor-pointer rounded-full bg-muted px-3 py-0.5 font-mono text-xs font-bold text-muted-foreground transition-colors hover:bg-[#212121] hover:text-white dark:hover:bg-[#f5f5f5] dark:hover:text-[#141416]'
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Branch */}
            {branches.length > 0 && (
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>الفرع</label>
                <NativeSelect
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className='h-10 w-full rounded-xl'
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}

            {/* Recipient Employee (For Stock Out) */}
            {!isAdd && (
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>
                  المندوب المستلم (اختياري)
                </label>
                <EmployeeSearchSelect
                  employees={employees}
                  value={employeeId}
                  onChange={(val) => setEmployeeId(val || '')}
                  placeholder='ابحث عن المندوب...'
                />
              </div>
            )}

            {/* Notes */}
            <div className='space-y-1.5'>
              <label className='text-xs font-bold text-muted-foreground'>ملاحظات</label>
              <Input
                placeholder={isAdd ? 'مثال: توريد مباشر من المورد' : 'مثال: صرف لصيانة دباب 7030'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className='h-10 rounded-xl'
              />
            </div>
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 bg-muted/20 p-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-10 flex-1 rounded-full'
              onClick={onClose}
              disabled={isSubmitting}
            >
              إلغاء
            </Button>
            <Button
              type='submit'
              variant={isAdd ? 'brand' : 'destructive'}
              className='min-h-10 flex-1 rounded-full font-bold'
              disabled={isSubmitting}
            >
              {isSubmitting ? 'جاري التسجيل...' : isAdd ? 'تأكيد التوريد' : 'تأكيد الصرف'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
