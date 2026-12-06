'use client';

import React from 'react';
import { AlertTriangle, Pencil, User, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { ImageUploader } from '@/components/aams/image-uploader';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import type { Branch, Employee, Vehicle } from '@/types/aams';
import { DEFAULT_BRANCH_ID, type VehicleFormFields } from './types';

interface VehicleEditSheetProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
  branches: Branch[];
  employees: Employee[];
  form: VehicleFormFields;
}

export function VehicleEditSheet({
  vehicle,
  onClose,
  onSubmit,
  isPending,
  branches,
  employees,
  form
}: VehicleEditSheetProps) {
  return (
    <Sheet open={!!vehicle} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side='left'
        showCloseButton={false}
        className='flex w-full flex-col p-0 sm:max-w-lg'
        dir='rtl'
      >
        <SheetHeader className='border-b border-border/60 p-6 text-right'>
          <SheetTitle className='flex items-center gap-2 text-base font-extrabold'>
            <Pencil className='size-4 text-[#e15200]' />
            تعديل بيانات الدباب ({vehicle?.plate_number})
          </SheetTitle>
          <SheetDescription className='text-xs'>
            تعديل اللوحة، العداد، الاستمارة، المندوب المعين، أو الحالة التشغيلية
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={onSubmit} className='flex min-h-0 flex-1 flex-col'>
          <div className='flex-1 space-y-4 overflow-y-auto px-6 py-5'>
            {/* Live Saudi Plate Preview */}
            <div className='flex justify-center rounded-2xl bg-muted/40 py-4'>
              <SaudiPlate plate={form.plateNumber} size='sm' />
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>
                  رقم اللوحة / الدباب *
                </label>
                <Input
                  value={form.plateNumber}
                  onChange={(e) => form.setPlateNumber(e.target.value)}
                  required
                  className='h-10 rounded-xl font-mono'
                />
              </div>
              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>الحالة التشغيلية</label>
                <NativeSelect
                  value={form.vehicleStatus}
                  onChange={(e) => form.setVehicleStatus(e.target.value)}
                  className='h-10 w-full rounded-xl'
                >
                  <option value='AVAILABLE'>متاح للاستخدام</option>
                  <option value='IN_USE'>في شفت عمل</option>
                  <option value='MAINTENANCE'>في الصيانة</option>
                </NativeSelect>
              </div>
            </div>

            <div className='grid grid-cols-3 gap-3'>
              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>النوع</label>
                <NativeSelect
                  value={form.vehicleType}
                  onChange={(e) => form.setVehicleType(e.target.value)}
                  className='h-10 w-full rounded-xl'
                >
                  <option value='motorcycle'>دراجة نارية</option>
                  <option value='car'>سيارة</option>
                </NativeSelect>
              </div>
              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>الماركة</label>
                <Input
                  value={form.brand}
                  onChange={(e) => form.setBrand(e.target.value)}
                  className='h-10 rounded-xl'
                />
              </div>
              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>الموديل</label>
                <Input
                  value={form.modelYear}
                  onChange={(e) => form.setModelYear(e.target.value)}
                  className='h-10 rounded-xl font-mono'
                />
              </div>
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>الفرع *</label>
                <NativeSelect
                  value={form.branchId}
                  onChange={(e) => form.setBranchId(e.target.value)}
                  className='h-10 w-full rounded-xl'
                >
                  {branches.length > 0 ? (
                    branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))
                  ) : (
                    <option value={DEFAULT_BRANCH_ID}>الفرع الأول</option>
                  )}
                </NativeSelect>
              </div>
              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>رقم المفتاح</label>
                <Input
                  value={form.keyNumber}
                  onChange={(e) => form.setKeyNumber(e.target.value)}
                  className='h-10 rounded-xl font-mono'
                />
              </div>
            </div>

            <div className='space-y-2.5 rounded-2xl border border-border/70 bg-muted/20 p-3.5'>
              <label className='flex items-center justify-between text-xs font-bold text-foreground'>
                <span className='flex items-center gap-1.5'>
                  <Users className='size-3.5 text-[#e15200]' />
                  المندوبون المرتبطون بهذه المركبة
                </span>
                {form.assignedEmployeeIds.length > 0 && (
                  <span className='rounded-full bg-[#ffe2ce] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#c94700] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'>
                    {form.assignedEmployeeIds.length} محدد
                  </span>
                )}
              </label>

              {form.assignedEmployeeIds.length > 0 && (
                <div className='flex flex-wrap gap-1.5'>
                  {form.assignedEmployeeIds.map((empId) => {
                    const emp = employees.find((e) => e.id === empId);
                    if (!emp) return null;
                    return (
                      <span
                        key={empId}
                        className='inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground'
                      >
                        <User className='size-3 text-muted-foreground' />
                        <span>{emp.name}</span>
                        <button
                          type='button'
                          onClick={() =>
                            form.setAssignedEmployeeIds((prev) => prev.filter((id) => id !== empId))
                          }
                          className='flex size-4 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-500/15 hover:text-rose-600'
                          title='إزالة المندوب'
                        >
                          <X className='size-3' />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <EmployeeSearchSelect
                employees={employees.filter(
                  (e) => !form.assignedEmployeeIds.includes(e.id) && !isAbscondedOrResigned(e)
                )}
                value=''
                onChange={(val) => {
                  if (val && !form.assignedEmployeeIds.includes(val)) {
                    form.setAssignedEmployeeIds((prev) => [...prev, val]);
                  }
                }}
                placeholder='ابحث لإضافة مندوب آخر لنفس المركبة...'
              />
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>
                  العداد الحالي (كم)
                </label>
                <Input
                  type='number'
                  step='any'
                  value={form.currentKm}
                  onChange={(e) => form.setCurrentKm(e.target.value)}
                  className='h-10 rounded-xl font-mono'
                />
              </div>
              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>عداد آخر زيت (كم)</label>
                <Input
                  type='number'
                  step='any'
                  value={form.lastOilKm}
                  onChange={(e) => form.setLastOilKm(e.target.value)}
                  className='h-10 rounded-xl font-mono'
                />
              </div>
            </div>

            <div className='flex items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3.5'>
              <div className='space-y-0.5'>
                <p className='flex items-center gap-1.5 text-xs font-bold text-foreground'>
                  <AlertTriangle className='size-3.5 text-amber-500' />
                  عداد المسافات معطل / تالف
                </p>
                <p className='text-[11px] text-muted-foreground'>
                  يُعفى المندوب من تصوير وإدخال قراءة العداد عند بدء وإنهاء الشفت
                </p>
              </div>
              <Switch checked={form.isOdometerBroken} onCheckedChange={form.setIsOdometerBroken} />
            </div>

            <ImageUploader
              value={form.registrationImage}
              onChange={form.setRegistrationImage}
              label='صورة استمارة الدباب / المركبة'
              category='registration'
              description='تظهر الاستمارة تلقائياً في وثائق المندوب المرتبط بهذا الدباب'
            />

            <div className='space-y-1'>
              <label className='text-xs font-bold text-muted-foreground'>ملاحظات</label>
              <Input
                value={form.notes}
                onChange={(e) => form.setNotes(e.target.value)}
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
              disabled={isPending}
            >
              إلغاء
            </Button>
            <Button
              type='submit'
              variant='brand'
              className='min-h-10 flex-1 rounded-full font-bold'
              disabled={isPending}
            >
              {isPending ? 'جاري التحديث...' : 'حفظ التعديلات'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
