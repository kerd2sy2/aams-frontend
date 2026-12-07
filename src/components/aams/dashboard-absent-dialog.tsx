'use client';

import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Clock, FileCheck2, Loader2, Pencil, UserX } from 'lucide-react';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { formatRiyadhTime } from '@/components/aams/attendance/utils';
import { normalizeDriverShift, type DriverShift } from '@/lib/aams/riyadh-time';

export type FleetStatusCategory = 'working' | 'finished' | 'excused' | 'pending' | 'absent';

export interface AbsentDriverRow {
  employee_id: string;
  employee_name: string;
  branch_name?: string;
  key_number?: string;
  shift?: DriverShift;
  is_flexible?: boolean;
  last_shift_start_at?: string | null;
  cutoff_at?: string | null;
  application_type?: string;
  status?: string;
  note?: string;
  orders_count?: number;
  start_time?: string | null;
  end_time?: string | null;
  session_status?: string;
}

interface DashboardAbsentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: FleetStatusCategory;
  dir: 'rtl' | 'ltr';
  isAr: boolean;
  attendanceDate?: string;
  isLoadingAttendance: boolean;
  fallbackCount: number;
  drivers: AbsentDriverRow[];
  pendingDrivers?: AbsentDriverRow[];
  onMarkExcused?: (employeeId: string, excuseNote: string) => Promise<void>;
  savingEmployeeId?: string | null;
  onToggleShift?: (employeeId: string, nextShift: DriverShift) => Promise<void>;
  updatingShiftEmployeeId?: string | null;
  onAutoAssignShifts?: () => Promise<void>;
  isAutoAssigningShifts?: boolean;
}

function getCategoryMeta(category: FleetStatusCategory, isAr: boolean) {
  switch (category) {
    case 'working':
      return {
        title: isAr ? 'المناديب العاملون الآن' : 'Working Drivers Now',
        emptyText: isAr ? 'لا يوجد مناديب يعملون حالياً' : 'No drivers working right now',
        badgeText: isAr ? 'يعمل الآن' : 'Working',
        iconBoxClass:
          'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        badgeClass:
          'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        Icon: Activity
      };
    case 'finished':
      return {
        title: isAr ? 'أنهوا الوردية اليوم' : 'Finished Shift Today',
        emptyText: isAr ? 'لا يوجد مناديب أنهوا الوردية بعد' : 'No drivers finished shift yet',
        badgeText: isAr ? 'أنهى الوردية' : 'Finished',
        iconBoxClass: 'bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        badgeClass: 'bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        Icon: CheckCircle2
      };
    case 'excused':
      return {
        title: isAr ? 'الغياب بعذر اليوم' : 'Excused Absences Today',
        emptyText: isAr ? 'لا يوجد غياب بعذر اليوم' : 'No excused absences today',
        badgeText: isAr ? 'غياب بعذر' : 'Excused',
        iconBoxClass: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
        badgeClass: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
        Icon: FileCheck2
      };
    case 'pending':
      return {
        title: isAr ? 'في انتظار موعد الوردية' : 'Pending Shift Start',
        emptyText: isAr ? 'لا يوجد مناديب في انتظار الوردية' : 'No drivers pending shift',
        badgeText: isAr ? 'انتظار الوردية' : 'Pending',
        iconBoxClass: 'bg-indigo-500/15 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
        badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
        Icon: Clock
      };
    case 'absent':
    default:
      return {
        title: isAr ? 'المناديب الغائبون اليوم' : 'Absent Drivers Today',
        emptyText: isAr ? 'لا يوجد غياب اليوم' : 'No absent drivers today',
        badgeText: isAr ? 'غياب' : 'Absent',
        iconBoxClass: 'bg-slate-500/15 text-foreground dark:bg-slate-400/20',
        badgeClass: 'bg-slate-500/15 text-slate-700 dark:bg-slate-400/20 dark:text-slate-200',
        Icon: UserX
      };
  }
}

export function DashboardAbsentDialog({
  open,
  onOpenChange,
  category,
  dir,
  isAr,
  attendanceDate,
  isLoadingAttendance,
  fallbackCount,
  drivers,
  pendingDrivers = [],
  onMarkExcused,
  savingEmployeeId = null,
  onToggleShift,
  updatingShiftEmployeeId = null,
  onAutoAssignShifts,
  isAutoAssigningShifts = false
}: DashboardAbsentDialogProps) {
  const [activeExcuseEmpId, setActiveExcuseEmpId] = useState<string | null>(null);
  const [excuseNote, setExcuseNote] = useState('');
  const [absentSubTab, setAbsentSubTab] = useState<'absent' | 'pending'>('absent');

  useEffect(() => {
    if (!open) {
      setActiveExcuseEmpId(null);
      setExcuseNote('');
      setAbsentSubTab('absent');
    } else if (category === 'absent' && drivers.length === 0 && pendingDrivers.length > 0) {
      setAbsentSubTab('pending');
    }
  }, [open, category, drivers.length, pendingDrivers.length]);

  const showPendingTabs = category === 'absent' && pendingDrivers.length > 0;
  const effectiveCategory: FleetStatusCategory =
    showPendingTabs && absentSubTab === 'pending' ? 'pending' : category;
  const visibleDrivers = showPendingTabs && absentSubTab === 'pending' ? pendingDrivers : drivers;

  const meta = getCategoryMeta(effectiveCategory, isAr);
  const HeaderIcon = meta.Icon;
  const canEditExcuse =
    Boolean(onMarkExcused) &&
    (effectiveCategory === 'absent' ||
      effectiveCategory === 'excused' ||
      effectiveCategory === 'pending');

  const handleOpenExcuseForm = (emp: AbsentDriverRow) => {
    if (activeExcuseEmpId === emp.employee_id) {
      setActiveExcuseEmpId(null);
      setExcuseNote('');
      return;
    }
    setActiveExcuseEmpId(emp.employee_id);
    setExcuseNote(emp.note ?? '');
  };

  const handleSubmitExcuse = async (employeeId: string) => {
    const trimmed = excuseNote.trim();
    if (!trimmed || !onMarkExcused) return;
    try {
      await onMarkExcused(employeeId, trimmed);
      setActiveExcuseEmpId(null);
      setExcuseNote('');
    } catch {
      // Error toast is handled by the caller
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='left'
        dir={dir}
        showCloseButton={false}
        className='flex h-[100dvh] w-full flex-col gap-0 p-0 sm:h-[calc(100dvh-1.5rem)] sm:max-w-md md:max-w-lg'
      >
        <SheetHeader className='flex-row items-center justify-between gap-3 space-y-0 px-5 py-4'>
          <div className='flex min-w-0 items-center gap-2.5'>
            <div
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-xl',
                meta.iconBoxClass
              )}
            >
              <HeaderIcon className='size-4' strokeWidth={2.2} />
            </div>
            <div className='min-w-0'>
              <SheetTitle className='text-[15px] font-extrabold text-foreground'>
                {meta.title}
              </SheetTitle>
              {attendanceDate ? (
                <p className='mt-0.5 font-mono text-[11px] font-semibold text-muted-foreground tabular-nums'>
                  {attendanceDate}
                </p>
              ) : null}
            </div>
          </div>

          <span className='inline-flex shrink-0 items-center gap-1 rounded-full border border-border/70 bg-muted/60 px-3 py-1 font-mono text-xs font-extrabold text-foreground tabular-nums'>
            {isLoadingAttendance ? fallbackCount : visibleDrivers.length}
          </span>
        </SheetHeader>

        {showPendingTabs ? (
          <div className='flex items-center gap-2 border-b border-border/60 bg-muted/20 px-5 py-2.5'>
            <button
              type='button'
              onClick={() => setAbsentSubTab('absent')}
              className={cn(
                'inline-flex min-h-9 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors',
                absentSubTab === 'absent'
                  ? 'bg-foreground text-background shadow-sm'
                  : 'bg-background text-muted-foreground hover:text-foreground'
              )}
            >
              <span>{isAr ? 'غياب' : 'Absent'}</span>
              <span className='font-mono tabular-nums'>({drivers.length})</span>
            </button>
            <button
              type='button'
              onClick={() => setAbsentSubTab('pending')}
              className={cn(
                'inline-flex min-h-9 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors',
                absentSubTab === 'pending'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-background text-muted-foreground hover:text-foreground'
              )}
            >
              <span>{isAr ? 'انتظار الوردية' : 'Pending Shift'}</span>
              <span className='font-mono tabular-nums'>({pendingDrivers.length})</span>
            </button>
          </div>
        ) : null}

        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4'>
          {isLoadingAttendance ? (
            <div className='grid gap-2'>
              {Array.from({ length: 4 }, (_, idx) => (
                <div
                  key={idx}
                  className='h-14 animate-pulse rounded-xl border border-border/50 bg-muted/40'
                />
              ))}
            </div>
          ) : visibleDrivers.length === 0 ? (
            <div className='flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/20 py-10 text-center'>
              <p className='text-sm font-bold text-foreground'>{meta.emptyText}</p>
            </div>
          ) : (
            <ul className='m-0 grid list-none gap-2.5 p-0'>
              {visibleDrivers.map((emp, idx) => {
                const isExpanded = activeExcuseEmpId === emp.employee_id;
                const isSaving = savingEmployeeId === emp.employee_id;
                const isUpdatingShift = updatingShiftEmployeeId === emp.employee_id;
                const currentShift = normalizeDriverShift(emp.shift);
                const isFlexible = Boolean(emp.is_flexible) || currentShift === 'flexible';
                const nextShift: DriverShift = currentShift === 'morning' ? 'evening' : 'morning';
                const startLabel = formatRiyadhTime(emp.start_time);
                const endLabel = formatRiyadhTime(emp.end_time);
                const lastStartLabel = formatRiyadhTime(emp.last_shift_start_at);
                const cutoffLabel = formatRiyadhTime(emp.cutoff_at);
                const ordersCount = Number(emp.orders_count ?? 0);

                let shiftCutoffHint = '';
                if (isFlexible) {
                  if (lastStartLabel && cutoffLabel) {
                    shiftCutoffHint = isAr
                      ? `آخر بدء ${lastStartLabel} · مهلة حتى ${cutoffLabel}`
                      : `Last start ${lastStartLabel} · Cutoff ${cutoffLabel}`;
                  } else if (cutoffLabel) {
                    shiftCutoffHint = isAr ? `المهلة حتى ${cutoffLabel}` : `Cutoff ${cutoffLabel}`;
                  } else if (lastStartLabel) {
                    shiftCutoffHint = isAr
                      ? `آخر بدء ${lastStartLabel}`
                      : `Last start ${lastStartLabel}`;
                  }
                } else if (effectiveCategory === 'pending' || effectiveCategory === 'absent') {
                  if (cutoffLabel) {
                    shiftCutoffHint = isAr ? `المهلة حتى ${cutoffLabel}` : `Cutoff ${cutoffLabel}`;
                  } else if (currentShift === 'morning') {
                    shiftCutoffHint = isAr ? 'المهلة حتى 2:00 م' : 'Cutoff 2:00 PM';
                  } else if (currentShift === 'evening') {
                    shiftCutoffHint = isAr ? 'المهلة حتى 8:00 م' : 'Cutoff 8:00 PM';
                  }
                }

                return (
                  <li
                    key={emp.employee_id}
                    className={cn(
                      'rounded-xl border px-3.5 py-2.5 transition-colors',
                      isExpanded
                        ? 'border-amber-500/50 bg-amber-50/40 dark:border-amber-500/40 dark:bg-amber-950/20'
                        : 'border-border/60 bg-muted/25'
                    )}
                  >
                    <div className='flex items-center justify-between gap-2.5'>
                      <div className='flex min-w-0 items-center gap-3'>
                        <span className='flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted font-mono text-xs font-extrabold text-muted-foreground tabular-nums'>
                          {idx + 1}
                        </span>
                        <div className='min-w-0'>
                          <p className='truncate text-[13.5px] font-bold text-foreground'>
                            {emp.employee_name}
                          </p>
                          <div className='mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-muted-foreground'>
                            {emp.branch_name ? <span>{emp.branch_name}</span> : null}
                            {emp.key_number ? (
                              <span className='font-mono tabular-nums'>#{emp.key_number}</span>
                            ) : null}
                            {isFlexible ? (
                              <span
                                title={
                                  isAr
                                    ? 'وردية مرنة تلقائية لمندوب كيتا'
                                    : 'Automatic flexible shift for Keeta driver'
                                }
                                className='inline-flex min-h-7 items-center gap-1 rounded-md border border-violet-300/70 bg-violet-50 px-2 py-0.5 text-[10.5px] font-bold text-violet-800 dark:border-violet-700/50 dark:bg-violet-950/40 dark:text-violet-200'
                              >
                                <Clock className='size-3' />
                                <span>{isAr ? 'مرن (كيتا)' : 'Flexible (Keeta)'}</span>
                              </span>
                            ) : onToggleShift ? (
                              <button
                                type='button'
                                disabled={isUpdatingShift}
                                onClick={() => void onToggleShift(emp.employee_id, nextShift)}
                                title={
                                  isAr
                                    ? 'اضغط لتبديل الوردية بين 6 ص – 6 م و 12 ظ – 12 ص'
                                    : 'Click to toggle shift between 6 AM – 6 PM and 12 PM – 12 AM'
                                }
                                className={cn(
                                  'inline-flex min-h-7 cursor-pointer touch-manipulation items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-bold transition-colors active:scale-[0.98] disabled:opacity-50',
                                  currentShift === 'morning'
                                    ? 'border-orange-300/70 bg-orange-50 text-orange-800 hover:bg-orange-100 dark:border-orange-700/50 dark:bg-orange-950/40 dark:text-orange-200'
                                    : 'border-indigo-300/70 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-700/50 dark:bg-indigo-950/40 dark:text-indigo-200'
                                )}
                              >
                                {isUpdatingShift ? (
                                  <Loader2 className='size-3 animate-spin' />
                                ) : (
                                  <Clock className='size-3' />
                                )}
                                <span>
                                  {currentShift === 'morning'
                                    ? isAr
                                      ? 'وردية 6 ص – 6 م'
                                      : '6 AM – 6 PM'
                                    : isAr
                                      ? 'وردية 12 ظ – 12 ص'
                                      : '12 PM – 12 AM'}
                                </span>
                              </button>
                            ) : null}
                            {shiftCutoffHint ? (
                              <span className='font-mono text-[10.5px] text-muted-foreground tabular-nums'>
                                {shiftCutoffHint}
                              </span>
                            ) : null}
                            {(category === 'working' || category === 'finished') && startLabel ? (
                              <span className='font-mono tabular-nums'>
                                {endLabel ? `${startLabel} – ${endLabel}` : startLabel}
                              </span>
                            ) : null}
                            {(category === 'working' || category === 'finished') &&
                            ordersCount > 0 ? (
                              <span className='font-mono text-foreground/80 tabular-nums'>
                                {ordersCount} {isAr ? 'طلب' : 'ord'}
                              </span>
                            ) : null}
                            {emp.note ? (
                              <span className='text-amber-700 dark:text-amber-300'>{emp.note}</span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {canEditExcuse ? (
                        <button
                          type='button'
                          disabled={isSaving}
                          onClick={() => handleOpenExcuseForm(emp)}
                          className={cn(
                            'inline-flex min-h-11 shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all active:scale-[0.98] disabled:opacity-50 md:min-h-9',
                            isExpanded
                              ? 'border-amber-500 bg-amber-500 text-white hover:bg-amber-600'
                              : 'border-amber-300/80 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/50'
                          )}
                        >
                          {category === 'excused' ? (
                            <>
                              <Pencil className='size-3.5 shrink-0' strokeWidth={2.2} />
                              <span>{isAr ? 'تعديل العذر' : 'Edit Excuse'}</span>
                            </>
                          ) : (
                            <>
                              <FileCheck2 className='size-3.5 shrink-0' strokeWidth={2.2} />
                              <span>{isAr ? 'غياب بعذر' : 'Excused'}</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold',
                            meta.badgeClass
                          )}
                        >
                          {meta.badgeText}
                        </span>
                      )}
                    </div>

                    {isExpanded && canEditExcuse ? (
                      <div className='mt-3 space-y-2.5 border-t border-amber-500/20 pt-3'>
                        <label
                          htmlFor={`excuse-note-${emp.employee_id}`}
                          className='block text-xs font-bold text-foreground'
                        >
                          {isAr ? 'اكتب سبب الغياب (العذر)' : 'Write absence excuse'}
                        </label>
                        <Textarea
                          id={`excuse-note-${emp.employee_id}`}
                          value={excuseNote}
                          onChange={(e) => setExcuseNote(e.target.value)}
                          placeholder={
                            isAr
                              ? 'مثال: ظرف عائلي، مراجعة مستشفى، إجازة طارئة...'
                              : 'e.g. Family emergency, hospital visit...'
                          }
                          rows={2}
                          autoFocus
                          disabled={isSaving}
                          className='resize-none bg-background text-base md:text-sm'
                        />
                        <div className='flex items-center gap-2'>
                          <button
                            type='button'
                            disabled={isSaving || !excuseNote.trim()}
                            onClick={() => handleSubmitExcuse(emp.employee_id)}
                            className='inline-flex min-h-11 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-[#FF8D4C] to-[#E15200] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 md:min-h-10'
                          >
                            {isSaving ? (
                              <Loader2 className='size-4 animate-spin' />
                            ) : (
                              <FileCheck2 className='size-4' />
                            )}
                            <span>{isAr ? 'حفظ الغياب بعذر' : 'Save Excused Absence'}</span>
                          </button>
                          <button
                            type='button'
                            disabled={isSaving}
                            onClick={() => {
                              setActiveExcuseEmpId(null);
                              setExcuseNote('');
                            }}
                            className='min-h-11 shrink-0 cursor-pointer touch-manipulation rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:bg-muted active:scale-[0.98] disabled:opacity-50 md:min-h-10'
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <SheetFooter className='flex-row items-center gap-2 px-5 py-3.5'>
          {category === 'absent' && onAutoAssignShifts ? (
            <button
              type='button'
              disabled={isAutoAssigningShifts}
              onClick={() => void onAutoAssignShifts()}
              className='inline-flex min-h-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-muted active:scale-[0.99] disabled:opacity-50'
            >
              {isAutoAssigningShifts ? (
                <Loader2 className='size-3.5 animate-spin' />
              ) : (
                <Clock className='size-3.5' />
              )}
              <span>{isAr ? 'توزيع الورديات' : 'Assign Shifts'}</span>
            </button>
          ) : null}
          <button
            type='button'
            onClick={() => onOpenChange(false)}
            className='min-h-11 flex-1 cursor-pointer touch-manipulation rounded-xl bg-muted px-4 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-muted/80 active:scale-[0.99]'
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
