'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { Employee, WorkSessionDetail } from '@/types/aams';
import { Trash2 } from 'lucide-react';

interface EditShiftSheetProps {
  editSession: WorkSessionDetail | null;
  onClose: () => void;
  employees: Employee[];
  editEmployeeId: string;
  setEditEmployeeId: (v: string) => void;
  editStartKm: string;
  setEditStartKm: (v: string) => void;
  editEndKm: string;
  setEditEndKm: (v: string) => void;
  editOrdersCount: string;
  setEditOrdersCount: (v: string) => void;
  editFuelCost: string;
  setEditFuelCost: (v: string) => void;
  editStartTime: string;
  setEditStartTime: (v: string) => void;
  editEndTime: string;
  setEditEndTime: (v: string) => void;
  isSaving: boolean;
  onRequestDelete: (session: WorkSessionDetail) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function EditShiftSheet({
  editSession,
  onClose,
  employees,
  editEmployeeId,
  setEditEmployeeId,
  editStartKm,
  setEditStartKm,
  editEndKm,
  setEditEndKm,
  editOrdersCount,
  setEditOrdersCount,
  editFuelCost,
  setEditFuelCost,
  editStartTime,
  setEditStartTime,
  editEndTime,
  setEditEndTime,
  isSaving,
  onRequestDelete,
  onSubmit
}: EditShiftSheetProps) {
  return (
    <Sheet
      open={Boolean(editSession)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side='left'
        showCloseButton={false}
        className='flex h-full flex-col gap-4 overflow-y-auto p-5 sm:max-w-md'
      >
        <SheetHeader className='p-0'>
          <SheetTitle className='text-base font-extrabold'>
            تعديل بيانات الشفت — {editSession?.employee_name}
          </SheetTitle>
        </SheetHeader>

        <form onSubmit={onSubmit} className='flex flex-col gap-4'>
          <div className='flex flex-col gap-1.5'>
            <label className='text-xs font-bold text-foreground'>المندوب</label>
            <select
              value={editEmployeeId}
              onChange={(e) => setEditEmployeeId(e.target.value)}
              className='h-11 rounded-xl border border-input bg-background px-3 text-base font-bold text-foreground md:text-sm'
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.key_number ? `#${emp.key_number} — ` : ''}
                  {emp.name}
                </option>
              ))}
            </select>
          </div>

          <div className='grid grid-cols-2 gap-3'>
            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>عداد البداية</label>
              <Input
                type='text'
                inputMode='decimal'
                value={editStartKm}
                onChange={(e) => setEditStartKm(toEnglishDigits(e.target.value))}
                className='h-11 rounded-xl font-mono text-base font-bold md:text-sm'
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>عداد النهاية</label>
              <Input
                type='text'
                inputMode='decimal'
                value={editEndKm}
                onChange={(e) => setEditEndKm(toEnglishDigits(e.target.value))}
                className='h-11 rounded-xl font-mono text-base font-bold md:text-sm'
              />
            </div>
          </div>

          <div className='grid grid-cols-2 gap-3'>
            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>عدد الطلبات</label>
              <Input
                type='text'
                inputMode='numeric'
                value={editOrdersCount}
                onChange={(e) => setEditOrdersCount(toEnglishDigits(e.target.value))}
                className='h-11 rounded-xl font-mono text-base font-bold md:text-sm'
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>الوقود (ر.س)</label>
              <Input
                type='text'
                inputMode='decimal'
                value={editFuelCost}
                onChange={(e) => setEditFuelCost(toEnglishDigits(e.target.value))}
                className='h-11 rounded-xl font-mono text-base font-bold md:text-sm'
              />
            </div>
          </div>

          <div className='flex flex-col gap-1.5'>
            <label className='text-xs font-bold text-foreground'>وقت البداية</label>
            <Input
              type='datetime-local'
              value={editStartTime}
              onChange={(e) => setEditStartTime(e.target.value)}
              className='h-11 rounded-xl font-mono text-base md:text-sm'
            />
          </div>

          <div className='flex flex-col gap-1.5'>
            <label className='text-xs font-bold text-foreground'>وقت النهاية</label>
            <Input
              type='datetime-local'
              value={editEndTime}
              onChange={(e) => setEditEndTime(e.target.value)}
              className='h-11 rounded-xl font-mono text-base md:text-sm'
            />
          </div>

          <div className='flex items-center justify-between gap-2 pt-2'>
            {editSession && (
              <Button
                type='button'
                variant='outline'
                onClick={() => onRequestDelete(editSession)}
                className='h-11 gap-1.5 rounded-xl border-rose-200 px-3.5 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40'
              >
                <Trash2 className='size-4' />
                <span>حذف الشفت</span>
              </Button>
            )}
            <div className='flex items-center gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={onClose}
                className='h-11 rounded-xl px-4 font-bold'
              >
                إلغاء
              </Button>
              <LoadingButton
                type='submit'
                loading={isSaving}
                loadingLabel='جاري الحفظ...'
                className='h-11 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-5 font-extrabold text-white'
              >
                حفظ التعديلات
              </LoadingButton>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
