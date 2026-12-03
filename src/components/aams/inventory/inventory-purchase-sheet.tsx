'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import type { Branch, InventoryItem, PurchaseInvoice } from '@/types/aams';
import { FileText, Plus, Receipt, Trash2 } from 'lucide-react';

interface PurchaseRow {
  rowId: string;
  item_id: string;
  quantity: string;
  unit_price: string;
  notes: string;
}

function formatSar(val: number): string {
  return Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export interface InventoryPurchaseSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: InventoryItem[];
  branches: Branch[];
  defaultBranchId?: string;
  isSubmitting: boolean;
  onSubmit: (payload: {
    invoice_number: string;
    supplier_name: string;
    invoice_date: string;
    discount: number;
    tax_rate: number;
    branch_id?: string;
    notes?: string;
    items: { item_id: string; quantity: number; unit_price: number; notes?: string }[];
  }) => void;
}

export function InventoryPurchaseSheet({
  open,
  onOpenChange,
  items,
  branches,
  defaultBranchId,
  isSubmitting,
  onSubmit
}: InventoryPurchaseSheetProps) {
  const [supplierName, setSupplierName] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => formatRiyadh(new Date(), 'yyyy-MM-dd'));
  const [branchId, setBranchId] = useState(defaultBranchId || '');
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountValue, setDiscountValue] = useState('0');
  const [taxRate, setTaxRate] = useState('15');
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<PurchaseRow[]>([
    { rowId: 'r-1', item_id: '', quantity: '1', unit_price: '', notes: '' }
  ]);

  useEffect(() => {
    if (!open) return;
    setSupplierName('');
    setInvoiceNumber(`INV-${formatRiyadh(new Date(), 'yyyyMMdd')}-${Math.floor(100 + Math.random() * 900)}`);
    setInvoiceDate(formatRiyadh(new Date(), 'yyyy-MM-dd'));
    setBranchId(defaultBranchId || branches[0]?.id || '');
    setDiscountType('fixed');
    setDiscountValue('0');
    setTaxRate('15');
    setNotes('');
    setRows([
      {
        rowId: `r-${Date.now()}`,
        item_id: items[0]?.id || '',
        quantity: '1',
        unit_price: '',
        notes: ''
      }
    ]);
  }, [open, defaultBranchId, branches, items]);

  const totals = useMemo(() => {
    const subtotal = rows.reduce((sum, r) => {
      const qty = Math.max(0, parseInt(r.quantity, 10) || 0);
      const price = Math.max(0, parseFloat(r.unit_price) || 0);
      return sum + qty * price;
    }, 0);
    const rawDisc = Math.max(0, parseFloat(discountValue) || 0);
    const discountAmount =
      discountType === 'percent' ? subtotal * (Math.min(100, rawDisc) / 100) : rawDisc;
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const rate = Math.max(0, parseFloat(taxRate) || 0);
    const taxAmount = afterDiscount * (rate / 100);
    const grandTotal = afterDiscount + taxAmount;
    return { subtotal, discountAmount, rate, taxAmount, grandTotal };
  }, [rows, discountType, discountValue, taxRate]);

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { rowId: `r-${Date.now()}-${prev.length}`, item_id: '', quantity: '1', unit_price: '', notes: '' }
    ]);
  };

  const updateRow = (rowId: string, patch: Partial<PurchaseRow>) => {
    setRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  };

  const removeRow = (rowId: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.rowId !== rowId) : prev));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) {
      toast.error('يرجى إدخال اسم المورد');
      return;
    }
    if (!invoiceNumber.trim()) {
      toast.error('يرجى إدخال رقم الفاتورة');
      return;
    }

    const validItems = rows
      .filter((r) => r.item_id && (parseInt(r.quantity, 10) || 0) > 0)
      .map((r) => ({
        item_id: r.item_id,
        quantity: parseInt(r.quantity, 10),
        unit_price: Math.max(0, parseFloat(r.unit_price) || 0),
        notes: r.notes.trim() || undefined
      }));

    if (validItems.length === 0) {
      toast.error('يرجى اختيار صنف واحد على الأقل بكمية صحيحة');
      return;
    }

    onSubmit({
      invoice_number: invoiceNumber.trim(),
      supplier_name: supplierName.trim(),
      invoice_date: `${invoiceDate}T00:00:00Z`,
      discount: Number(totals.discountAmount.toFixed(2)),
      tax_rate: totals.rate,
      branch_id: branchId || undefined,
      notes: notes.trim() || undefined,
      items: validItems
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='left'
        showCloseButton={false}
        className='flex w-full flex-col p-0 sm:max-w-2xl'
        dir='rtl'
      >
        <SheetHeader className='border-b border-border/60 p-6 text-right'>
          <SheetTitle className='flex items-center gap-2 text-base font-extrabold'>
            <Receipt className='size-5 text-[#e15200]' />
            تسجيل فاتورة مشتريات جديدة
          </SheetTitle>
          <SheetDescription className='text-xs'>
            أدخل بيانات الفاتورة والأصناف — تُضاف الكميات تلقائياً إلى رصيد المخزن وتُعكس تلقائياً عند الحذف
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className='flex min-h-0 flex-1 flex-col'>
          <div className='flex-1 space-y-5 overflow-y-auto px-6 py-5'>
            {/* Invoice Header Metadata */}
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>اسم المورد *</label>
                <Input
                  placeholder='مثال: مؤسسة الزيوت المتحدة'
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  required
                  className='h-10 rounded-xl'
                />
              </div>
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>رقم الفاتورة *</label>
                <Input
                  placeholder='INV-001'
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  required
                  className='h-10 rounded-xl font-mono'
                />
              </div>
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-muted-foreground'>تاريخ الفاتورة</label>
                <Input
                  type='date'
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className='h-10 rounded-xl font-mono'
                />
              </div>
              {branches.length > 0 && (
                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-muted-foreground'>الفرع المستلم</label>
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
            </div>

            {/* Line Items Section */}
            <div className='space-y-2.5'>
              <div className='flex items-center justify-between'>
                <label className='text-xs font-extrabold text-foreground'>
                  أصناف الفاتورة ({rows.length})
                </label>
                <button
                  type='button'
                  onClick={addRow}
                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#ffe2ce] px-3 text-xs font-extrabold text-[#c94700] transition-colors hover:bg-[#e15200] hover:text-white dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'
                >
                  <Plus className='size-3.5' />
                  <span>إضافة صف</span>
                </button>
              </div>

              <div className='space-y-2.5'>
                {rows.map((row, idx) => {
                  const lineTotal =
                    (Math.max(0, parseInt(row.quantity, 10) || 0)) *
                    (Math.max(0, parseFloat(row.unit_price) || 0));

                  return (
                    <div
                      key={row.rowId}
                      className='rounded-2xl border border-border/80 bg-muted/20 p-3'
                    >
                      <div className='grid grid-cols-12 items-end gap-2'>
                        <div className='col-span-12 space-y-1 sm:col-span-5'>
                          <label className='text-[11px] font-bold text-muted-foreground'>
                            الصنف #{idx + 1}
                          </label>
                          <NativeSelect
                            value={row.item_id}
                            onChange={(e) => updateRow(row.rowId, { item_id: e.target.value })}
                            className='h-9 w-full rounded-xl text-xs'
                          >
                            <option value=''>— اختر الصنف —</option>
                            {items.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name} ({item.unit || 'وحدة'})
                              </option>
                            ))}
                          </NativeSelect>
                        </div>

                        <div className='col-span-4 space-y-1 sm:col-span-2'>
                          <label className='text-[11px] font-bold text-muted-foreground'>
                            الكمية
                          </label>
                          <Input
                            type='number'
                            min='1'
                            value={row.quantity}
                            onChange={(e) => updateRow(row.rowId, { quantity: e.target.value })}
                            className='h-9 rounded-xl text-center font-mono text-xs font-bold'
                          />
                        </div>

                        <div className='col-span-5 space-y-1 sm:col-span-3'>
                          <label className='text-[11px] font-bold text-muted-foreground'>
                            سعر الوحدة
                          </label>
                          <Input
                            type='number'
                            step='0.01'
                            min='0'
                            placeholder='0.00'
                            value={row.unit_price}
                            onChange={(e) => updateRow(row.rowId, { unit_price: e.target.value })}
                            className='h-9 rounded-xl font-mono text-xs font-bold'
                          />
                        </div>

                        <div className='col-span-3 flex items-center justify-end gap-1.5 sm:col-span-2'>
                          <span className='font-mono text-xs font-black text-foreground'>
                            {formatSar(lineTotal)}
                          </span>
                          {rows.length > 1 && (
                            <button
                              type='button'
                              onClick={() => removeRow(row.rowId)}
                              title='حذف الصف'
                              className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                            >
                              <Trash2 className='size-3.5' />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Discount + Tax + Grand Total Card */}
            <div className='space-y-3 rounded-2xl border border-border bg-muted/25 p-4'>
              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <div className='space-y-1'>
                  <label className='text-[11px] font-bold text-muted-foreground'>الخصم</label>
                  <div className='flex gap-1.5'>
                    <Input
                      type='number'
                      min='0'
                      step='0.01'
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      className='h-9 flex-1 rounded-xl font-mono text-xs font-bold'
                    />
                    <div className='inline-flex rounded-xl bg-muted p-0.5'>
                      <button
                        type='button'
                        onClick={() => setDiscountType('fixed')}
                        className={cn(
                          'cursor-pointer rounded-lg px-2.5 text-[11px] font-bold',
                          discountType === 'fixed'
                            ? 'bg-card text-foreground shadow-xs'
                            : 'text-muted-foreground'
                        )}
                      >
                        ر.س
                      </button>
                      <button
                        type='button'
                        onClick={() => setDiscountType('percent')}
                        className={cn(
                          'cursor-pointer rounded-lg px-2.5 text-[11px] font-bold',
                          discountType === 'percent'
                            ? 'bg-card text-foreground shadow-xs'
                            : 'text-muted-foreground'
                        )}
                      >
                        %
                      </button>
                    </div>
                  </div>
                </div>

                <div className='space-y-1'>
                  <label className='text-[11px] font-bold text-muted-foreground'>
                    ضريبة القيمة المضافة (%)
                  </label>
                  <Input
                    type='number'
                    min='0'
                    max='100'
                    step='0.5'
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    className='h-9 rounded-xl font-mono text-xs font-bold'
                  />
                </div>
              </div>

              <div className='space-y-1.5 border-t border-border/70 pt-3 text-xs'>
                <div className='flex justify-between text-muted-foreground'>
                  <span>المجموع الفرعي</span>
                  <span className='font-mono font-bold'>{formatSar(totals.subtotal)} ر.س</span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className='flex justify-between text-emerald-600 dark:text-emerald-400'>
                    <span>الخصم</span>
                    <span className='font-mono font-bold'>
                      -{formatSar(totals.discountAmount)} ر.س
                    </span>
                  </div>
                )}
                {totals.taxAmount > 0 && (
                  <div className='flex justify-between text-muted-foreground'>
                    <span>الضريبة ({totals.rate}%)</span>
                    <span className='font-mono font-bold'>+{formatSar(totals.taxAmount)} ر.س</span>
                  </div>
                )}
                <div className='flex items-baseline justify-between border-t border-border/70 pt-2 text-sm font-black text-foreground'>
                  <span>الإجمالي النهائي</span>
                  <span className='font-mono text-lg text-[#e15200]'>
                    {formatSar(totals.grandTotal)} ر.س
                  </span>
                </div>
              </div>
            </div>

            <div className='space-y-1.5'>
              <label className='text-xs font-bold text-muted-foreground'>ملاحظات الفاتورة</label>
              <Input
                placeholder='ملاحظات إضافية...'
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
              {isSubmitting ? 'جاري الترحيل...' : 'حفظ وترحيل للمخزن'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function InvoicePreviewDialog({
  invoice,
  onClose
}: {
  invoice: PurchaseInvoice | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(invoice)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='max-h-[88vh] overflow-y-auto sm:max-w-xl' dir='rtl'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-base font-extrabold'>
            <FileText className='size-5 text-[#e15200]' />
            فاتورة مشتريات #{invoice?.invoice_number}
          </DialogTitle>
        </DialogHeader>

        {invoice && (
          <div className='space-y-4 text-xs'>
            <div className='grid grid-cols-2 gap-3 rounded-2xl border bg-muted/30 p-4'>
              <div>
                <span className='block text-muted-foreground'>المورد</span>
                <span className='font-extrabold text-foreground'>{invoice.supplier_name}</span>
              </div>
              <div>
                <span className='block text-muted-foreground'>التاريخ</span>
                <span className='font-mono font-bold text-foreground'>
                  {invoice.invoice_date
                    ? formatRiyadh(new Date(invoice.invoice_date), 'yyyy-MM-dd')
                    : '—'}
                </span>
              </div>
              <div>
                <span className='block text-muted-foreground'>بواسطة</span>
                <span className='font-bold text-foreground'>{invoice.created_by_name || '—'}</span>
              </div>
              <div>
                <span className='block text-muted-foreground'>الإجمالي</span>
                <span className='font-mono text-sm font-black text-[#e15200]'>
                  {formatSar(invoice.total_amount)} ر.س
                </span>
              </div>
            </div>

            <div className='overflow-hidden rounded-2xl border'>
              <table className='w-full border-collapse text-right'>
                <thead>
                  <tr className='border-b bg-muted/40 text-[11px] font-bold text-muted-foreground'>
                    <th className='px-3 py-2'>الصنف</th>
                    <th className='px-3 py-2 text-center'>الكمية</th>
                    <th className='px-3 py-2 text-left'>السعر</th>
                    <th className='px-3 py-2 text-left'>الإجمالي</th>
                  </tr>
                </thead>
                <tbody className='divide-y'>
                  {(invoice.items ?? []).map((li) => (
                    <tr key={li.id}>
                      <td className='px-3 py-2 font-bold text-foreground'>
                        {li.item?.name || 'صنف'}
                      </td>
                      <td className='px-3 py-2 text-center font-mono font-bold'>{li.quantity}</td>
                      <td className='px-3 py-2 text-left font-mono'>{formatSar(li.unit_price)}</td>
                      <td className='px-3 py-2 text-left font-mono font-bold'>
                        {formatSar(li.total_price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button type='button' variant='outline' className='rounded-full' onClick={onClose}>
            إغلاق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
