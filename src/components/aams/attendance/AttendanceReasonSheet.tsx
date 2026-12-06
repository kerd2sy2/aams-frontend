'use client';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { AttendanceInfo } from '@/types/aams';
import { STATUS_OPTIONS } from './utils';

interface AttendanceReasonSheetProps {
  editingEmp: AttendanceInfo | null;
  selectedDate: string;
  editStatus: string;
  editNote: string;
  isSaving: boolean;
  onClose: () => void;
  onStatusChange: (status: string) => void;
  onNoteChange: (note: string) => void;
  onSave: () => void;
}

export function AttendanceReasonSheet({
  editingEmp,
  selectedDate,
  editStatus,
  editNote,
  isSaving,
  onClose,
  onStatusChange,
  onNoteChange,
  onSave
}: AttendanceReasonSheetProps) {
  return (
    <Sheet open={!!editingEmp} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side='left'
        showCloseButton={false}
        className='flex w-full flex-col sm:max-w-md'
      >
        <SheetHeader className='border-b border-border/60 pb-4 text-right'>
          <SheetTitle>{editingEmp?.employee_name}</SheetTitle>
          <SheetDescription>تحديد حالة الحضور أو سبب الغياب ليوم {selectedDate}</SheetDescription>
        </SheetHeader>

        <div className='flex-1 space-y-5 overflow-y-auto py-5'>
          <div className='space-y-2'>
            <Label className='text-xs font-semibold text-muted-foreground'>الحالة</Label>
            <div className='grid grid-cols-1 gap-2'>
              {STATUS_OPTIONS.map((opt) => {
                const selected = editStatus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type='button'
                    onClick={() => onStatusChange(opt.value)}
                    className={cn(
                      'flex min-h-11 cursor-pointer items-center justify-between rounded-xl border px-3.5 text-sm font-medium transition-all',
                      selected
                        ? opt.isPresent
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                        : 'border-border bg-card text-foreground hover:bg-muted/40'
                    )}
                  >
                    <span>{opt.label}</span>
                    {selected ? <Icons.check className='size-4' /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className='space-y-2'>
            <Label
              htmlFor='attendance-note'
              className='text-xs font-semibold text-muted-foreground'
            >
              ملاحظة (اختياري)
            </Label>
            <Textarea
              id='attendance-note'
              value={editNote}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder='اكتب سبب الغياب أو أي ملاحظة إضافية...'
              rows={3}
              className='text-base md:text-sm'
            />
          </div>
        </div>

        <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
          <Button type='button' variant='outline' className='min-h-11 flex-1' onClick={onClose}>
            إلغاء
          </Button>
          <Button type='button' className='min-h-11 flex-1' onClick={onSave} disabled={isSaving}>
            {isSaving ? <Icons.spinner className='me-1.5 size-4 animate-spin' /> : null}
            حفظ
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
