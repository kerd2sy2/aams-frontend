'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ManualIdentifierPickerDialog } from '@/components/aams/manual-identifier-picker';
import type { Employee } from '@/types/aams';
import { UserX } from 'lucide-react';
import {
  ABSENCE_REASONS,
  formatArabicDayName,
  makeIdentifierValue,
  type AbsenceTarget,
  type EntryRow,
  type IdentifierOption
} from './manual-entry-helpers';

interface ManualEntryDialogsProps {
  dir: 'rtl' | 'ltr';
  absenceTarget: AbsenceTarget | null;
  onCloseAbsence: () => void;
  absenceReason: string;
  setAbsenceReason: (reason: string) => void;
  customAbsenceReason: string;
  setCustomAbsenceReason: (reason: string) => void;
  isSubmittingAbsence: boolean;
  onSubmitAbsence: () => void;
  pickerRow: EntryRow | null;
  onClosePicker: () => void;
  identifierOptions: IdentifierOption[];
  selectedDefaultApp: { application_id: string; application_type: string };
  selectedEmployee: Employee | null;
  onSelectIdentifier: (rowId: string, encodedValue: string) => void;
}

export function ManualEntryDialogs({
  dir,
  absenceTarget,
  onCloseAbsence,
  absenceReason,
  setAbsenceReason,
  customAbsenceReason,
  setCustomAbsenceReason,
  isSubmittingAbsence,
  onSubmitAbsence,
  pickerRow,
  onClosePicker,
  identifierOptions,
  selectedDefaultApp,
  selectedEmployee,
  onSelectIdentifier
}: ManualEntryDialogsProps) {
  return (
    <>
      {/* Absence Reason Modal (Dropdown + Custom Note) */}
      <Dialog
        open={Boolean(absenceTarget)}
        onOpenChange={(open) => {
          if (!open) onCloseAbsence();
        }}
      >
        <DialogContent dir={dir} showCloseButton={false} className='p-5 sm:max-w-md'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2 text-base font-extrabold'>
              <UserX className='size-5 text-red-600' />
              <span>تسجيل غياب للمندوب</span>
            </DialogTitle>
          </DialogHeader>

          {absenceTarget && (
            <div className='flex flex-col gap-4'>
              <div className='flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-sm'>
                <span className='font-extrabold text-foreground'>
                  {absenceTarget.employee.name}
                </span>
                <span className='font-mono text-xs font-bold text-muted-foreground'>
                  {absenceTarget.date}
                </span>
              </div>

              <div className='flex flex-col gap-1.5'>
                <label className='text-xs font-bold text-foreground'>سبب الغياب</label>
                <select
                  value={absenceReason}
                  onChange={(e) => setAbsenceReason(e.target.value)}
                  className='h-11 w-full rounded-xl border border-input bg-background px-3 text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring md:text-sm'
                >
                  {ABSENCE_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </div>

              {absenceReason === 'أخرى' && (
                <div className='flex flex-col gap-1.5'>
                  <label className='text-xs font-bold text-foreground'>اكتب سبب الغياب</label>
                  <Input
                    type='text'
                    value={customAbsenceReason}
                    onChange={(e) => setCustomAbsenceReason(e.target.value)}
                    placeholder='اكتب السبب هنا...'
                    className='h-11 rounded-xl text-base md:text-sm'
                    autoFocus
                  />
                </div>
              )}

              <div className='flex items-center justify-end gap-2 pt-1'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={onCloseAbsence}
                  className='h-11 rounded-xl px-4 font-bold'
                >
                  إلغاء
                </Button>
                <LoadingButton
                  type='button'
                  loading={isSubmittingAbsence}
                  loadingLabel='جاري التسجيل...'
                  onClick={onSubmitAbsence}
                  className='h-11 rounded-xl bg-red-600 px-5 font-extrabold text-white hover:bg-red-700'
                >
                  تأكيد تسجيل الغياب
                </LoadingButton>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Visual App-First Identifier Picker Dialog */}
      <ManualIdentifierPickerDialog
        open={Boolean(pickerRow)}
        onClose={onClosePicker}
        options={identifierOptions}
        currentValue={
          pickerRow ? makeIdentifierValue(pickerRow.application_type, pickerRow.application_id) : ''
        }
        currentAppType={pickerRow?.application_type || selectedDefaultApp.application_type || ''}
        employeeId={selectedEmployee ? String(selectedEmployee.id) : ''}
        rowDateLabel={pickerRow ? formatArabicDayName(pickerRow.date) : undefined}
        onSelect={(val) => {
          if (pickerRow) onSelectIdentifier(pickerRow.id, val);
        }}
      />
    </>
  );
}
