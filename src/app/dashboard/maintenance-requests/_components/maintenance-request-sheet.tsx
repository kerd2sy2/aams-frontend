'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter
} from '@/components/ui/sheet';
import { Icons } from '@/components/icons';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import type { Employee, MaintenanceRequest, Vehicle } from '@/types/aams';

interface MaintenanceRequestSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingReq: MaintenanceRequest | null;
  submitting: boolean;
  employees: Employee[];
  vehicles: Vehicle[];
  vehiclePlate: string;
  onVehiclePlateChange: (val: string) => void;
  employeeId: string;
  onEmployeeIdChange: (val: string) => void;
  issueDescription: string;
  onIssueDescriptionChange: (val: string) => void;
  priority: string;
  onPriorityChange: (val: string) => void;
  status: string;
  onStatusChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function MaintenanceRequestSheet({
  open,
  onOpenChange,
  editingReq,
  submitting,
  employees,
  vehicles,
  vehiclePlate,
  onVehiclePlateChange,
  employeeId,
  onEmployeeIdChange,
  issueDescription,
  onIssueDescriptionChange,
  priority,
  onPriorityChange,
  status,
  onStatusChange,
  notes,
  onNotesChange,
  onSubmit
}: MaintenanceRequestSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex w-full flex-col p-0 sm:max-w-lg'>
        <SheetHeader className='p-6'>
          <SheetTitle className='flex items-center gap-2 text-indigo-600'>
            <Icons.tool className='h-5 w-5' />
            {editingReq ? 'تعديل طلب الصيانة' : 'إنشاء طلب صيانة جديد'}
          </SheetTitle>
          <SheetDescription>
            أدخل تفاصيل العطل، حدد رقم اللوحة والمندوب المُبلغ ومستوى الأولوية.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={onSubmit} className='flex min-h-0 flex-1 flex-col'>
          <div className='flex-1 space-y-4 overflow-y-auto px-6 py-5'>
            <div className='space-y-1.5'>
              <Label className='text-muted-foreground text-xs font-medium'>
                رقم اللوحة / الدباب *
              </Label>
              <div className='flex gap-2'>
                <Input
                  placeholder='مثال: 2565'
                  value={vehiclePlate}
                  onChange={(e) => onVehiclePlateChange(e.target.value)}
                  required
                  className='h-10 flex-1 font-mono'
                />
                {vehicles.length > 0 && (
                  <Select
                    value={vehiclePlate}
                    onValueChange={(val) => onVehiclePlateChange(val || '')}
                  >
                    <SelectTrigger className='h-10 w-[120px] font-mono'>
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

            <div className='space-y-1.5'>
              <Label className='text-muted-foreground text-xs font-medium'>
                المندوب المُبلغ (اختياري)
              </Label>
              <EmployeeSearchSelect
                employees={employees}
                value={employeeId}
                onChange={(val) => onEmployeeIdChange(val || '')}
                placeholder='اختر المندوب (اكتب أول حرفين للبحث)...'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-muted-foreground text-xs font-medium'>
                وصف العطل / المشكلة *
              </Label>
              <Textarea
                placeholder='مثال: مشكلة في الفرامل الخلفية وصوت في المحرك...'
                value={issueDescription}
                onChange={(e) => onIssueDescriptionChange(e.target.value)}
                required
                rows={3}
                className='resize-none'
              />
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label className='text-muted-foreground text-xs font-medium'>مستوى الأولوية</Label>
                <Select value={priority} onValueChange={(val) => onPriorityChange(val || 'MEDIUM')}>
                  <SelectTrigger className='h-10 w-full'>
                    <SelectValue placeholder='الأولوية' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='LOW'>منخفض</SelectItem>
                    <SelectItem value='MEDIUM'>متوسط</SelectItem>
                    <SelectItem value='HIGH'>عالي</SelectItem>
                    <SelectItem value='URGENT'>حرج / عاجل</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-muted-foreground text-xs font-medium'>حالة الطلب</Label>
                <Select value={status} onValueChange={(val) => onStatusChange(val || 'OPEN')}>
                  <SelectTrigger className='h-10 w-full'>
                    <SelectValue placeholder='الحالة' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='OPEN'>مفتوح (جديد)</SelectItem>
                    <SelectItem value='IN_PROGRESS'>قيد الإصلاح</SelectItem>
                    <SelectItem value='RESOLVED'>تم الإصلاح</SelectItem>
                    <SelectItem value='CLOSED'>مغلق</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-muted-foreground text-xs font-medium'>ملاحظات إضافية</Label>
              <Textarea
                placeholder='ملاحظات إضافية عن البلاغ...'
                value={notes}
                onChange={(e) => onNotesChange(e.target.value)}
                rows={3}
                className='resize-none'
              />
            </div>
          </div>

          <SheetFooter className='bg-muted/20 flex items-center justify-end gap-2 border-t p-4'>
            <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button
              type='submit'
              disabled={submitting}
              className='gap-2 bg-indigo-600 font-medium text-white hover:bg-indigo-700'
            >
              {submitting ? (
                <Icons.spinner className='h-4 w-4 animate-spin' />
              ) : (
                <Icons.save className='h-4 w-4' />
              )}
              {editingReq ? 'حفظ التعديلات' : 'إنشاء الطلب'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
