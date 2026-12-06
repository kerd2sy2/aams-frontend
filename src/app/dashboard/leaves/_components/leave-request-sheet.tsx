'use client';

import React, { useEffect, useState } from 'react';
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
import { toast } from 'sonner';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import { leaveApi } from '@/lib/aams/services';
import type { Employee } from '@/types/aams';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';

export const LEAVE_TYPES: Record<string, string> = {
  ANNUAL: 'إجازة سنوية',
  SICK: 'إجازة مرضية',
  EMERGENCY: 'إجازة طارئة',
  UNPAID: 'إجازة بدون راتب'
};

export interface LeaveRequestSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: Employee[];
  onCreated: () => void;
}

export function LeaveRequestSheet({
  open,
  onOpenChange,
  employees,
  onCreated
}: LeaveRequestSheetProps) {
  const [submitting, setSubmitting] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [leaveType, setLeaveType] = useState('ANNUAL');
  const [startDate, setStartDate] = useState(() => getTodayRiyadh());
  const [endDate, setEndDate] = useState(() => getTodayRiyadh());
  const [daysCount, setDaysCount] = useState('1');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!open) return;
    setEmployeeId('');
    setLeaveType('ANNUAL');
    const today = getTodayRiyadh();
    setStartDate(today);
    setEndDate(today);
    setDaysCount('1');
    setReason('');
  }, [open]);

  const calcDays = (start: string, end: string) => {
    const s = new Date(start);
    const e = new Date(end);
    const diffTime = Math.abs(e.getTime() - s.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    setDaysCount(diffDays.toString());
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (new Date(val) > new Date(endDate)) {
      setEndDate(val);
      setDaysCount('1');
    } else {
      calcDays(val, endDate);
    }
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    calcDays(startDate, val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !startDate || !endDate) {
      toast.error('يرجى اختيار المندوب وتحديد التواريخ');
      return;
    }

    setSubmitting(true);
    try {
      await leaveApi.create({
        employee_id: employeeId,
        leave_type: leaveType,
        start_date: startDate,
        end_date: endDate,
        days_count: parseInt(daysCount) || 1,
        reason
      });
      toast.success('تم تقديم طلب الإجازة بنجاح');
      onOpenChange(false);
      onCreated();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'حدث خطأ أثناء تقديم الطلب');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='sm:max-w-lg w-full p-0 flex flex-col'>
        <SheetHeader className='p-6'>
          <SheetTitle>تقديم طلب إجازة جديد</SheetTitle>
          <SheetDescription>أدخل تفاصيل الإجازة والمندوب وفترة الإجازة</SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className='flex-1 flex flex-col min-h-0'>
          <div className='flex-1 overflow-y-auto px-6 py-5 space-y-4'>
            <div className='space-y-1.5'>
              <Label className='text-xs font-medium text-muted-foreground'>المندوب *</Label>
              <EmployeeSearchSelect
                employees={employees}
                value={employeeId}
                onChange={(val) => setEmployeeId(val || '')}
                placeholder='اختر المندوب (اكتب أول حرفين للبحث)...'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-medium text-muted-foreground'>نوع الإجازة *</Label>
              <Select value={leaveType} onValueChange={(val) => setLeaveType(val || '')}>
                <SelectTrigger className='w-full'>
                  <SelectValue placeholder='نوع الإجازة'>
                    {LEAVE_TYPES[leaveType] || 'نوع الإجازة'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ANNUAL'>إجازة سنوية</SelectItem>
                  <SelectItem value='SICK'>إجازة مرضية</SelectItem>
                  <SelectItem value='EMERGENCY'>إجازة طارئة</SelectItem>
                  <SelectItem value='UNPAID'>إجازة بدون راتب</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-medium text-muted-foreground'>من تاريخ *</Label>
                <Input
                  type='date'
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  required
                />
              </div>
              <div className='space-y-1.5'>
                <Label className='text-xs font-medium text-muted-foreground'>إلى تاريخ *</Label>
                <Input
                  type='date'
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-medium text-muted-foreground'>
                عدد الأيام المحسوبة
              </Label>
              <Input
                type='number'
                value={daysCount}
                onChange={(e) => setDaysCount(e.target.value)}
                min='1'
                required
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-medium text-muted-foreground'>السبب أو الملاحظات</Label>
              <Textarea
                placeholder='سبب طلب الإجازة أو الملاحظات...'
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className='resize-none'
                rows={3}
              />
            </div>
          </div>

          <SheetFooter className='p-4 border-t bg-muted/20 flex items-center justify-end gap-2'>
            <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button
              type='submit'
              disabled={submitting}
              className='bg-emerald-600 hover:bg-emerald-700 text-white'
            >
              {submitting ? 'جارٍ التقديم...' : 'تقديم طلب الإجازة'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
