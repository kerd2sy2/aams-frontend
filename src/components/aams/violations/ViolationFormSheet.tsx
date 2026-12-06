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
import type { Employee, TrafficViolation, Vehicle } from '@/types/aams';
import { VIOLATION_REASONS } from './constants';

export interface ViolationFormState {
  violationNumber: string;
  employeeId: string;
  vehiclePlate: string;
  amount: string;
  paidAmount: string;
  reason: string;
  violationDate: string;
  city: string;
  status: string;
  notes: string;
}

interface ViolationFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingViolation: TrafficViolation | null;
  form: ViolationFormState;
  onFormChange: <K extends keyof ViolationFormState>(
    field: K,
    value: ViolationFormState[K]
  ) => void;
  employees: Employee[];
  vehicles: Vehicle[];
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function ViolationFormSheet({
  open,
  onOpenChange,
  editingViolation,
  form,
  onFormChange,
  employees,
  vehicles,
  submitting,
  onSubmit
}: ViolationFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='sm:max-w-lg w-full p-0 flex flex-col'>
        <SheetHeader>
          <div className='flex items-center gap-3'>
            <div className='size-10 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0'>
              <Icons.violation className='size-5' />
            </div>
            <div className='min-w-0 flex-1'>
              <SheetTitle>
                {editingViolation ? 'تعديل بيانات المخالفة' : 'تسجيل مخالفة جديدة'}
              </SheetTitle>
              <SheetDescription>
                أدخل تفاصيل المخالفة والمبلغ والمندوب المعني والخصم
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <form onSubmit={onSubmit} className='flex-1 flex flex-col min-h-0'>
          <div className='flex-1 overflow-y-auto px-6 py-5 space-y-4'>
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>رقم المخالفة</Label>
                <Input
                  placeholder='مثال: 10458829'
                  value={form.violationNumber}
                  onChange={(e) => onFormChange('violationNumber', e.target.value)}
                  className='h-10 text-start'
                />
              </div>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>
                  المبلغ الإجمالي (ر.س) <span className='text-destructive'>*</span>
                </Label>
                <Input
                  type='number'
                  step='0.01'
                  placeholder='مثال: 150'
                  value={form.amount}
                  onChange={(e) => onFormChange('amount', e.target.value)}
                  required
                  className='h-10 text-start font-mono font-bold'
                />
              </div>
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>المبلغ المخصوم / المسدد (ر.س)</Label>
                <Input
                  type='number'
                  step='0.01'
                  placeholder='0.00'
                  value={form.paidAmount}
                  onChange={(e) => onFormChange('paidAmount', e.target.value)}
                  className='h-10 text-start font-mono text-emerald-600 font-bold'
                />
              </div>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>حالة المخالفة</Label>
                <Select
                  value={form.status}
                  onValueChange={(val) => onFormChange('status', val || '')}
                >
                  <SelectTrigger className='h-10'>
                    <SelectValue placeholder='الحالة' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='RECORDED'>مسجلة (جديدة)</SelectItem>
                    <SelectItem value='PARTIAL'>مخصومة جزئياً</SelectItem>
                    <SelectItem value='DEDUCTED'>تم الخصم من المندوب</SelectItem>
                    <SelectItem value='DISPUTED'>معترض عليها</SelectItem>
                    <SelectItem value='PAID'>مسددة بالكامل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>المندوب</Label>
                <EmployeeSearchSelect
                  employees={employees}
                  value={form.employeeId}
                  onChange={(val) => onFormChange('employeeId', val || '')}
                  placeholder='اختر المندوب (اكتب أول حرفين للبحث)...'
                />
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>الدباب / اللوحة</Label>
                <div className='flex gap-2'>
                  <Input
                    placeholder='مثال: 2565'
                    value={form.vehiclePlate}
                    onChange={(e) => onFormChange('vehiclePlate', e.target.value)}
                    className='h-10 font-mono'
                  />
                  {vehicles.length > 0 && (
                    <Select
                      value={form.vehiclePlate}
                      onValueChange={(val) => onFormChange('vehiclePlate', val || '')}
                    >
                      <SelectTrigger className='w-[110px] h-10'>
                        <SelectValue placeholder='الأسطول' />
                      </SelectTrigger>
                      <SelectContent>
                        {vehicles.map((v) => (
                          <SelectItem key={v.id} value={v.plate_number}>
                            {v.plate_number}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>
                  نوع المخالفة / السبب <span className='text-destructive'>*</span>
                </Label>
                <Select
                  value={form.reason}
                  onValueChange={(val) => onFormChange('reason', val || '')}
                >
                  <SelectTrigger className='h-10'>
                    <SelectValue placeholder='اختر السبب' />
                  </SelectTrigger>
                  <SelectContent>
                    {VIOLATION_REASONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs font-semibold'>تاريخ المخالفة</Label>
                <Input
                  type='date'
                  value={form.violationDate}
                  onChange={(e) => onFormChange('violationDate', e.target.value)}
                  className='h-10'
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold'>المدينة</Label>
              <Input
                value={form.city}
                onChange={(e) => onFormChange('city', e.target.value)}
                placeholder='مثال: الرياض'
                className='h-10'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold'>ملاحظات</Label>
              <Textarea
                placeholder='أي تفاصيل أو ملاحظات...'
                value={form.notes}
                onChange={(e) => onFormChange('notes', e.target.value)}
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
            <Button type='submit' disabled={submitting} className='h-10 px-6 font-bold shadow-xs'>
              {submitting ? 'جارٍ الحفظ...' : editingViolation ? 'حفظ التعديلات' : 'تسجيل المخالفة'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
