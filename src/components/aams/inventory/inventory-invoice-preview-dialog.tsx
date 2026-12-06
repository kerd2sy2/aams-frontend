'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import type { PurchaseInvoice } from '@/types/aams';
import { FileText } from 'lucide-react';

export function formatSar(val: number): string {
  return Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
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
