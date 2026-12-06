'use client';

import React from 'react';
import { UserX } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export interface AbsentDriverRow {
  employee_id: string;
  employee_name: string;
  branch_name?: string;
  key_number?: string;
  note?: string;
}

interface DashboardAbsentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dir: 'rtl' | 'ltr';
  isAr: boolean;
  attendanceDate?: string;
  isLoadingAttendance: boolean;
  absentOrNotStarted: number;
  absentDrivers: AbsentDriverRow[];
}

export function DashboardAbsentDialog({
  open,
  onOpenChange,
  dir,
  isAr,
  attendanceDate,
  isLoadingAttendance,
  absentOrNotStarted,
  absentDrivers
}: DashboardAbsentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={dir}
        showCloseButton={false}
        className='flex max-h-[85dvh] flex-col gap-4 overflow-hidden sm:max-w-lg'
      >
        <DialogHeader className='flex-row items-center justify-between gap-3 space-y-0'>
          <div className='flex items-center gap-2.5'>
            <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-500/15 text-foreground dark:bg-slate-400/20'>
              <UserX className='size-4' strokeWidth={2.2} />
            </div>
            <div className='min-w-0'>
              <DialogTitle className='text-[15px] font-extrabold text-foreground'>
                {isAr ? 'المناديب الغائبون اليوم' : 'Absent Drivers Today'}
              </DialogTitle>
              {attendanceDate ? (
                <p className='mt-0.5 font-mono text-[11px] font-semibold text-muted-foreground tabular-nums'>
                  {attendanceDate}
                </p>
              ) : null}
            </div>
          </div>

          <span className='inline-flex shrink-0 items-center gap-1 rounded-full border border-border/70 bg-muted/60 px-3 py-1 font-mono text-xs font-extrabold text-foreground tabular-nums'>
            {isLoadingAttendance ? absentOrNotStarted : absentDrivers.length}
          </span>
        </DialogHeader>

        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain pe-0.5'>
          {isLoadingAttendance ? (
            <div className='grid gap-2'>
              {Array.from({ length: 4 }, (_, idx) => (
                <div
                  key={idx}
                  className='h-14 animate-pulse rounded-xl border border-border/50 bg-muted/40'
                />
              ))}
            </div>
          ) : absentDrivers.length === 0 ? (
            <div className='flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 py-10 text-center'>
              <p className='text-sm font-bold text-foreground'>
                {isAr ? 'لا يوجد غياب اليوم' : 'No absent drivers today'}
              </p>
            </div>
          ) : (
            <ul className='m-0 grid list-none gap-2 p-0'>
              {absentDrivers.map((emp, idx) => (
                <li
                  key={emp.employee_id}
                  className='flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5'
                >
                  <div className='flex min-w-0 items-center gap-3'>
                    <span className='flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted font-mono text-xs font-extrabold text-muted-foreground tabular-nums'>
                      {idx + 1}
                    </span>
                    <div className='min-w-0'>
                      <p className='truncate text-[13.5px] font-bold text-foreground'>
                        {emp.employee_name}
                      </p>
                      <div className='mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-muted-foreground'>
                        {emp.branch_name ? <span>{emp.branch_name}</span> : null}
                        {emp.key_number ? (
                          <span className='font-mono tabular-nums'>#{emp.key_number}</span>
                        ) : null}
                        {emp.note ? (
                          <span className='truncate text-amber-700 dark:text-amber-300'>
                            {emp.note}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <span className='shrink-0 rounded-full bg-slate-500/15 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:bg-slate-400/20 dark:text-slate-200'>
                    {isAr ? 'غياب' : 'Absent'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type='button'
          onClick={() => onOpenChange(false)}
          className='min-h-11 w-full cursor-pointer touch-manipulation rounded-xl bg-muted px-4 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-muted/80 active:scale-[0.99]'
        >
          {isAr ? 'إغلاق' : 'Close'}
        </button>
      </DialogContent>
    </Dialog>
  );
}
