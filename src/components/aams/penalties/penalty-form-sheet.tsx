'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import type { Employee, TrafficViolation } from '@/types/aams';
import { PENALTY_REASONS } from './penalty-constants';

interface PenaltyFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPenalty: TrafficViolation | null;
  employees: Employee[];
  employeeId: string;
  onEmployeeIdChange: (val: string) => void;
  reason: string;
  onReasonChange: (val: string) => void;
  amount: string;
  onAmountChange: (val: string) => void;
  paidAmount: string;
  onPaidAmountChange: (val: string) => void;
  status: string;
  onStatusChange: (val: string) => void;
  penaltyNumber: string;
  onPenaltyNumberChange: (val: string) => void;
  penaltyDate: string;
  onPenaltyDateChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function PenaltyFormSheet({
  open,
  onOpenChange,
  editingPenalty,
  employees,
  employeeId,
  onEmployeeIdChange,
  reason,
  onReasonChange,
  amount,
  onAmountChange,
  paidAmount,
  onPaidAmountChange,
  status,
  onStatusChange,
  penaltyNumber,
  onPenaltyNumberChange,
  penaltyDate,
  onPenaltyDateChange,
  notes,
  onNotesChange,
  submitting,
  onSubmit
}: PenaltyFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='sm:max-w-lg w-full p-0 flex flex-col'>
        <SheetHeader>
          <div className='flex items-center gap-3'>
            <div className='size-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0'>
              <Icons.warning className='size-5' />
            </div>
            <div className='min-w-0 flex-1'>
              <SheetTitle>
                {editingPenalty ? 'تعديل بيانات الجزاء الإداري' : 'تسجيل جزاء إداري / مالي جديد'}
              </SheetTitle>
              <SheetDescription>
                حدد الموظف ونوع الجزاء والمبلغ المطلوب خصمه وتفاصيل الواقعة
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <form onSubmit={onSubmit} className='flex-1 flex flex-col min-h-0'>
          <div className='flex-1 overflow-y-auto px-6 py-5 space-y-4'>
            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold'>
                الموظف / المندوب المعني <span className='text-destructive'>*</span>
              </Label>
              <EmployeeSearchSelect
                employees={employees}
                value={employeeId}
                onChange={(val) => onEmployeeIdChange(val || '')}
                placeholder='اختر الموظف / المندوب (اكتب أول حرفين)...'
              />
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>
                  نوع الجزاء / السبب <span className='text-destructive'>*</span>
                </Label>
                <Select value={reason} onValueChange={(val) => onReasonChange(val || '')}>
                  <SelectTrigger className='h-10'>
                    <SelectValue placeholder='اختر السبب' />
                  </SelectTrigger>
                  <SelectContent>
                    {PENALTY_REASONS.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>
                  المبلغ الإجمالي للجزاء (ر.س) <span className='text-destructive'>*</span>
                </Label>
                <Input
                  type='number'
                  step='0.01'
                  placeholder='مثال: 50'
                  value={amount}
                  onChange={(e) => onAmountChange(e.target.value)}
                  required
                  className='h-10 text-start font-mono font-bold'
                />
              </div>
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>المبلغ المخصوم حالياً (ر.س)</Label>
                <Input
                  type='number'
                  step='0.01'
                  placeholder='0.00'
                  value={paidAmount}
                  onChange={(e) => onPaidAmountChange(e.target.value)}
                  className='h-10 text-start font-mono text-emerald-600 font-bold'
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>حالة الجزاء</Label>
                <Select value={status} onValueChange={(val) => onStatusChange(val || '')}>
                  <SelectTrigger className='h-10'>
                    <SelectValue placeholder='الحالة' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='RECORDED'>مسجل (جديد)</SelectItem>
                    <SelectItem value='PARTIAL'>مخصوم جزئياً</SelectItem>
                    <SelectItem value='DEDUCTED'>تم الخصم بالكامل</SelectItem>
                    <SelectItem value='DISPUTED'>معترض عليه</SelectItem>
                    <SelectItem value='PAID'>مسدد بالكامل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>رقم الإشعار / الجزاء (اختياري)</Label>
                <Input
                  placeholder='مثال: PEN-1049'
                  value={penaltyNumber}
                  onChange={(e) => onPenaltyNumberChange(e.target.value)}
                  className='h-10 text-start font-mono'
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>تاريخ الجزاء</Label>
                <Input
                  type='date'
                  value={penaltyDate}
                  onChange={(e) => onPenaltyDateChange(e.target.value)}
                  className='h-10'
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold'>ملاحظات وتفاصيل الواقعة</Label>
              <Textarea
                placeholder='أي تفاصيل أو مبررات إدارية...'
                value={notes}
                onChange={(e) => onNotesChange(e.target.value)}
                rows={3}
                className='resize-none rounded-lg'
              />
            </div>
          </div>

          <SheetFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              className='h-10 px-5 font-medium'
            >
              إلغاء
            </Button>
            <Button
              type='submit'
              disabled={submitting}
              className='h-10 px-6 font-bold shadow-xs bg-amber-600 hover:bg-amber-700 text-white'
            >
              {submitting ? 'جارٍ الحفظ...' : editingPenalty ? 'حفظ التعديلات' : 'تسجيل الجزاء'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
