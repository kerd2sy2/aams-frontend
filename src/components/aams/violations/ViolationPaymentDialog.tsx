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

interface ViolationPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payingViolation: TrafficViolation | null;
  paymentAmount: string;
  onPaymentAmountChange: (value: string) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function ViolationPaymentDialog({
  open,
  onOpenChange,
  payingViolation,
  paymentAmount,
  onPaymentAmountChange,
  submitting,
  onSubmit
}: ViolationPaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md' dir='rtl'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-emerald-600'>
            <Icons.check className='h-5 w-5' />
            تسجيل دفعة / تجزئة خصم المخالفة
          </DialogTitle>
          <DialogDescription>يمكنك خصم جزء من مبلغ المخالفة أو تسديدها بالكامل.</DialogDescription>
        </DialogHeader>

        {payingViolation && (
          <form onSubmit={onSubmit} className='space-y-4 py-2'>
            <div className='rounded-lg bg-slate-50 dark:bg-slate-900/60 p-3 space-y-2 border text-sm'>
              <div className='flex justify-between'>
                <span className='text-slate-500'>رقم المخالفة:</span>
                <span className='font-mono font-bold'>
                  {payingViolation.violation_number || '-'}
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-slate-500'>المندوب:</span>
                <span className='font-semibold'>{payingViolation.employee?.name || '-'}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-slate-500'>إجمالي المبلغ:</span>
                <span className='font-bold text-rose-600'>{payingViolation.amount} ر.س</span>
              </div>
              <div className='flex justify-between border-t pt-1'>
                <span className='text-slate-500'>المخصوم سابقاً:</span>
                <span className='font-bold text-emerald-600'>
                  {payingViolation.paid_amount || 0} ر.س
                </span>
              </div>
              <div className='flex justify-between font-bold'>
                <span className='text-slate-700 dark:text-slate-300'>المتبقي حالياً:</span>
                <span className='text-amber-600'>
                  {Math.max(0, (payingViolation.amount || 0) - (payingViolation.paid_amount || 0))}{' '}
                  ر.س
                </span>
              </div>
            </div>

            <div className='space-y-2'>
              <Label className='text-xs font-semibold'>
                المبلغ المراد خصمه / دفعه الآن (ر.س) <span className='text-destructive'>*</span>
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
                {[50, 100, 200].map((quickVal) => (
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
                      (payingViolation.amount || 0) - (payingViolation.paid_amount || 0)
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
