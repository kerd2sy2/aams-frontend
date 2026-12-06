'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Icons } from '@/components/icons';
import type { TrafficViolation } from '@/types/aams';

interface PenaltyPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payingPenalty: TrafficViolation | null;
  paymentAmount: string;
  onPaymentAmountChange: (val: string) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function PenaltyPaymentDialog({
  open,
  onOpenChange,
  payingPenalty,
  paymentAmount,
  onPaymentAmountChange,
  submitting,
  onSubmit
}: PenaltyPaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md' dir='rtl'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-emerald-600'>
            <Icons.check className='h-5 w-5' />
            تسجيل دفعة / تجزئة خصم الجزاء
          </DialogTitle>
          <DialogDescription>يمكنك خصم جزء من مبلغ الجزاء أو تسويته بالكامل.</DialogDescription>
        </DialogHeader>

        {payingPenalty && (
          <form onSubmit={onSubmit} className='space-y-4 py-2'>
            <div className='rounded-lg bg-slate-50 dark:bg-slate-900/60 p-3 space-y-2 border text-sm'>
              <div className='flex justify-between'>
                <span className='text-slate-500'>رقم الجزاء:</span>
                <span className='font-mono font-bold'>{payingPenalty.violation_number || '-'}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-slate-500'>الموظف / المندوب:</span>
                <span className='font-semibold'>{payingPenalty.employee?.name || '-'}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-slate-500'>إجمالي المبلغ:</span>
                <span className='font-bold text-rose-600'>{payingPenalty.amount} ر.س</span>
              </div>
              <div className='flex justify-between border-t pt-1'>
                <span className='text-slate-500'>المخصوم سابقاً:</span>
                <span className='font-bold text-emerald-600'>
                  {payingPenalty.paid_amount || 0} ر.س
                </span>
              </div>
              <div className='flex justify-between font-bold'>
                <span className='text-slate-700 dark:text-slate-300'>المتبقي حالياً:</span>
                <span className='text-amber-600'>
                  {Math.max(0, (payingPenalty.amount || 0) - (payingPenalty.paid_amount || 0))} ر.س
                </span>
              </div>
            </div>

            <div className='space-y-2'>
              <Label className='text-xs font-semibold'>
                المبلغ المراد خصمه الآن (ر.س) <span className='text-destructive'>*</span>
              </Label>
              <Input
                type='number'
                step='0.01'
                placeholder='أدخل المبلغ...'
                value={paymentAmount}
                onChange={(e) => onPaymentAmountChange(e.target.value)}
                required
                className='font-mono font-bold text-lg text-start'
              />
              <div className='flex gap-2 pt-1'>
                {[25, 50, 100].map((quickVal) => (
                  <Button
                    key={quickVal}
                    type='button'
                    size='sm'
                    variant='outline'
                    onClick={() => onPaymentAmountChange(quickVal.toString())}
                    className='text-xs h-7'
                  >
                    +{quickVal} ر.س
                  </Button>
                ))}
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  onClick={() => {
                    const rem = Math.max(
                      0,
                      (payingPenalty.amount || 0) - (payingPenalty.paid_amount || 0)
                    );
                    onPaymentAmountChange(rem.toString());
                  }}
                  className='text-xs h-7 text-emerald-600 border-emerald-300 hover:bg-emerald-50'
                >
                  كامل المتبقي
                </Button>
              </div>
            </div>

            <DialogFooter className='gap-2 sm:gap-0 pt-2'>
              <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
                إلغاء
              </Button>
              <Button
                type='submit'
                disabled={submitting}
                className='bg-emerald-600 hover:bg-emerald-700 text-white font-bold'
              >
                {submitting ? 'جارٍ الحفظ...' : 'تأكيد الخصم'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
