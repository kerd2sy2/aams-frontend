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
import { BarcodeScannerModal } from '@/components/aams/barcode-scanner-modal';
import { cn } from '@/lib/utils';
import type { Branch, InventoryItem } from '@/types/aams';
import { Droplet, Package, ScanBarcode, Wrench } from 'lucide-react';

const UNIT_PRESETS = ['لتر', 'عبوة', 'جركن', 'قطعة', 'طقم', 'كرتون'];

export interface InventoryItemSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: InventoryItem | null;
  branches: Branch[];
  defaultBranchId?: string;
  isSubmitting: boolean;
  onSubmitCreate: (payload: {
    name: string;
    type: string;
    unit?: string;
    barcode?: string;
    quantity: number;
    min_alert?: number;
    notes?: string;
    branch_id?: string;
  }) => void;
  onSubmitUpdate: (id: string, payload: Partial<InventoryItem>) => void;
}

export function InventoryItemSheet({
  open,
  onOpenChange,
  editingItem,
  branches,
  defaultBranchId,
  isSubmitting,
  onSubmitCreate,
  onSubmitUpdate
}: InventoryItemSheetProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'oil' | 'spare_part'>('spare_part');
  const [unit, setUnit] = useState('قطعة');
  const [barcode, setBarcode] = useState('');
  const [openingQty, setOpeningQty] = useState('0');
  const [minAlert, setMinAlert] = useState('5');
  const [branchId, setBranchId] = useState(defaultBranchId || '');
  const [notes, setNotes] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setName(editingItem.name || '');
      setType(editingItem.type === 'oil' ? 'oil' : 'spare_part');
      setUnit(editingItem.unit || (editingItem.type === 'oil' ? 'لتر' : 'قطعة'));
      setBarcode(editingItem.barcode || '');
      setMinAlert(String(editingItem.min_alert ?? 5));
      setOpeningQty('0');
      setNotes(editingItem.notes || '');
    } else {
      setName('');
      setType('spare_part');
      setUnit('قطعة');
      setBarcode('');
      setOpeningQty('0');
      setMinAlert('5');
      setBranchId(defaultBranchId || branches[0]?.id || '');
      setNotes('');
    }
  }, [open, editingItem, defaultBranchId, branches]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('يرجى إدخال اسم الصنف');
      return;
    }
    const parsedMin = Math.max(1, parseInt(minAlert, 10) || 5);

    if (editingItem) {
      onSubmitUpdate(editingItem.id, {
        name: name.trim(),
        type,
        unit: unit.trim() || (type === 'oil' ? 'لتر' : 'قطعة'),
        barcode: barcode.trim(),
        min_alert: parsedMin,
        notes: notes.trim()
      });
    } else {
      const parsedQty = Math.max(0, parseInt(openingQty, 10) || 0);
      onSubmitCreate({
        name: name.trim(),
        type,
        unit: unit.trim() || (type === 'oil' ? 'لتر' : 'قطعة'),
        barcode: barcode.trim(),
        quantity: parsedQty,
        min_alert: parsedMin,
        notes: notes.trim(),
        branch_id: branchId || undefined
      });
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col p-0 sm:max-w-md'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 p-6 text-right'>
            <SheetTitle className='flex items-center gap-2 text-base font-extrabold'>
              <Package className='size-5 text-[#e15200]' />
              {editingItem ? 'تعديل بيانات الصنف' : 'إضافة صنف جديد للمخزن'}
            </SheetTitle>
            <SheetDescription className='text-xs'>
              {editingItem
                ? 'تحديث الاسم، التصنيف، الوحدة، الباركود، أو حد التنبيه'
                : 'عرّف الصنف مرة واحدة ثم ورّد له كميات من الفواتير أو التوريد السريع'}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className='flex min-h-0 flex-1 flex-col'>
            <div className='flex-1 space-y-4 overflow-y-auto px-6 py-5'>
              {/* Item Type Visual Toggle */}
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>تصنيف الصنف</label>
                <div className='grid grid-cols-2 gap-2'>
                  <button
                    type='button'
                    onClick={() => {
                      setType('oil');
                      if (!unit || unit === 'قطعة') setUnit('لتر');
                    }}
                    className={cn(
                      'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-extrabold transition-colors',
                      type === 'oil'
                        ? 'border-[#212121] bg-[#212121] text-white dark:border-[#f5f5f5] dark:bg-[#f5f5f5] dark:text-[#141416]'
                        : 'border-border bg-muted/30 text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Droplet className='size-4' />
                    <span>زيوت محرك</span>
                  </button>
                  <button
                    type='button'
                    onClick={() => {
                      setType('spare_part');
                      if (!unit || unit === 'لتر') setUnit('قطعة');
                    }}
                    className={cn(
                      'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-extrabold transition-colors',
                      type === 'spare_part'
                        ? 'border-[#212121] bg-[#212121] text-white dark:border-[#f5f5f5] dark:bg-[#f5f5f5] dark:text-[#141416]'
                        : 'border-border bg-muted/30 text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Wrench className='size-4' />
                    <span>قطع غيار</span>
                  </button>
                </div>
              </div>

              {/* Name */}
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>اسم الصنف *</label>
                <Input
                  placeholder={type === 'oil' ? 'مثال: زيت موبيل 10W-30' : 'مثال: فحمات فرامل أمامي'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className='h-10 rounded-xl'
                />
              </div>

              {/* Unit + Quick Presets */}
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>وحدة القياس</label>
                <Input
                  placeholder='لتر / عبوة / قطعة'
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className='h-10 rounded-xl'
                />
                <div className='flex flex-wrap gap-1.5 pt-1'>
                  {UNIT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type='button'
                      onClick={() => setUnit(preset)}
                      className={cn(
                        'cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors',
                        unit === preset
                          ? 'bg-[#ffe2ce] text-[#c94700] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Barcode with Scanner Button */}
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>
                  الباركود (اختياري)
                </label>
                <div className='flex gap-2'>
                  <Input
                    placeholder='امسح أو اكتب الباركود'
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    className='h-10 flex-1 rounded-xl font-mono'
                  />
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => setScannerOpen(true)}
                    className='h-10 gap-1.5 rounded-xl px-3 text-xs font-bold'
                  >
                    <ScanBarcode className='size-4' />
                    <span>مسح</span>
                  </Button>
                </div>
              </div>

              {/* Min Alert + Opening Balance (Create Only) */}
              <div className={cn('grid gap-3', !editingItem ? 'grid-cols-2' : 'grid-cols-1')}>
                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-muted-foreground'>
                    حد تنبيه النفاد
                  </label>
                  <Input
                    type='number'
                    min='1'
                    value={minAlert}
                    onChange={(e) => setMinAlert(e.target.value)}
                    className='h-10 rounded-xl font-mono font-bold'
                  />
                </div>
                {!editingItem && (
                  <div className='space-y-1.5'>
                    <label className='text-xs font-bold text-muted-foreground'>
                      رصيد افتتاحي (اختياري)
                    </label>
                    <Input
                      type='number'
                      min='0'
                      value={openingQty}
                      onChange={(e) => setOpeningQty(e.target.value)}
                      className='h-10 rounded-xl font-mono font-bold'
                    />
                  </div>
                )}
              </div>

              {!editingItem && Number(openingQty) > 0 && branches.length > 0 && (
                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-muted-foreground'>
                    فرع الرصيد الافتتاحي
                  </label>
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

              {/* Notes */}
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>ملاحظات</label>
                <Input
                  placeholder='أي ملاحظات إضافية عن الصنف...'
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
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                إلغاء
              </Button>
              <Button
                type='submit'
                variant='brand'
                className='min-h-10 flex-1 rounded-full font-bold'
                disabled={isSubmitting}
              >
                {isSubmitting ? 'جاري الحفظ...' : editingItem ? 'حفظ التعديلات' : 'إضافة الصنف'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanCode={(code: string) => {
          setBarcode(code);
          setScannerOpen(false);
          toast.success(`تم مسح الباركود: ${code}`);
        }}
      />
    </>
  );
}
