'use client';

import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { AttendanceInfo } from '@/types/aams';
import { isKeetaDriver, normalizeDriverShift } from '@/lib/aams/riyadh-time';
import { ActivityBadge } from './ActivityBadge';
import { formatRiyadhTime, getStatusMeta } from './utils';

function getShiftBadgeAndHint(emp: AttendanceInfo): {
  label: string;
  badgeClass: string;
  hint: string;
} | null {
  const isFlexible =
    Boolean(emp.is_flexible) ||
    emp.shift === 'flexible' ||
    isKeetaDriver(emp.application_type, emp.assigned_apps);

  if (!isFlexible && !emp.shift) return null;

  const shift = normalizeDriverShift(isFlexible ? 'flexible' : emp.shift);
  const lastStartLabel = formatRiyadhTime(emp.last_shift_start_at);
  const cutoffLabel = formatRiyadhTime(emp.cutoff_at);

  let hint = '';
  if (isFlexible) {
    if (lastStartLabel && cutoffLabel) {
      hint = `آخر بدء ${lastStartLabel} · مهلة حتى ${cutoffLabel}`;
    } else if (cutoffLabel) {
      hint = `المهلة حتى ${cutoffLabel}`;
    } else if (lastStartLabel) {
      hint = `آخر بدء ${lastStartLabel}`;
    }
  } else if (emp.status !== 'present') {
    if (cutoffLabel) {
      hint = `المهلة حتى ${cutoffLabel}`;
    } else if (shift === 'morning') {
      hint = 'المهلة حتى 2:00 م';
    } else if (shift === 'evening') {
      hint = 'المهلة حتى 8:00 م';
    }
  }

  if (shift === 'flexible') {
    return {
      label: 'مرن (كيتا)',
      badgeClass:
        'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300',
      hint
    };
  }
  if (shift === 'evening') {
    return {
      label: 'وردية 12 ظ – 12 ص',
      badgeClass:
        'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300',
      hint
    };
  }
  return {
    label: 'وردية 6 ص – 6 م',
    badgeClass:
      'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300',
    hint
  };
}

interface AttendanceDriversListProps {
  drivers: AttendanceInfo[];
  togglingId: string | null;
  onQuickToggle: (emp: AttendanceInfo) => void;
  onOpenReasonSheet: (emp: AttendanceInfo) => void;
}

export function AttendanceDriversList({
  drivers,
  togglingId,
  onQuickToggle,
  onOpenReasonSheet
}: AttendanceDriversListProps) {
  if (drivers.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 text-center'>
        <Icons.user className='text-muted-foreground/40 mb-2 size-8' />
        <p className='text-muted-foreground text-sm font-medium'>لا يوجد مناديب مطابقون للفلتر</p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <div className='hidden overflow-hidden rounded-xl border border-border/70 bg-card md:block'>
        <div className='overflow-x-auto'>
          <table className='w-full text-right text-sm'>
            <thead>
              <tr className='border-b border-border/70 bg-muted/40 text-xs font-semibold text-muted-foreground'>
                <th className='px-4 py-3'>المندوب</th>
                <th className='px-4 py-3'>النشاط اليومي</th>
                <th className='px-4 py-3'>الحالة</th>
                <th className='px-4 py-3 text-left'>إجراء</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-border/50'>
              {drivers.map((emp) => {
                const statusMeta = getStatusMeta(emp.status);
                const isPending = emp.status === 'pending_shift';
                const shiftInfo = getShiftBadgeAndHint(emp);
                const isBusy = togglingId === emp.employee_id;

                return (
                  <tr key={emp.employee_id} className='transition-colors hover:bg-muted/30'>
                    <td className='px-4 py-3'>
                      <div className='flex items-center gap-3'>
                        <div
                          className={cn(
                            'tabular-nums flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold',
                            statusMeta.isPresent
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : isPending
                                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                          )}
                          title={emp.key_number ? `مفتاح ${emp.key_number}` : undefined}
                        >
                          {emp.key_number ? emp.key_number : emp.employee_name.charAt(0)}
                        </div>
                        <div className='min-w-0'>
                          <p className='truncate font-semibold text-foreground'>
                            {emp.employee_name}
                          </p>
                          <div className='mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground'>
                            <span className='tabular-nums'>{emp.national_id}</span>
                            {emp.branch_name ? <span>· {emp.branch_name}</span> : null}
                            {shiftInfo ? (
                              <span
                                className={cn(
                                  'inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold',
                                  shiftInfo.badgeClass
                                )}
                              >
                                {shiftInfo.label}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className='px-4 py-3'>
                      <ActivityBadge emp={emp} />
                    </td>

                    <td className='px-4 py-3'>
                      <div className='flex flex-col items-start gap-1'>
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                            statusMeta.className
                          )}
                        >
                          {statusMeta.label}
                        </span>
                        {shiftInfo?.hint ? (
                          <span className='font-mono text-[11px] text-muted-foreground tabular-nums'>
                            {shiftInfo.hint}
                          </span>
                        ) : null}
                        {emp.is_manual_status && emp.has_work_session && !statusMeta.isPresent ? (
                          <span className='text-[11px] font-medium text-rose-600 dark:text-rose-400'>
                            تم تسجيل غياب يدوياً
                          </span>
                        ) : null}
                        {emp.note ? (
                          <span className='text-muted-foreground max-w-[220px] truncate text-[11px]'>
                            {emp.note}
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className='px-4 py-3'>
                      <div className='flex items-center justify-end gap-2'>
                        <Button
                          type='button'
                          variant='outline'
                          size='sm'
                          className='h-9 px-3 text-xs'
                          onClick={() => onOpenReasonSheet(emp)}
                          disabled={isBusy}
                        >
                          <Icons.edit className='me-1.5 size-3.5' />
                          تعديل
                        </Button>
                        <Button
                          type='button'
                          size='sm'
                          disabled={isBusy}
                          onClick={() => onQuickToggle(emp)}
                          className={cn(
                            'h-9 min-w-[92px] text-xs font-semibold',
                            statusMeta.isPresent
                              ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70'
                              : 'border border-emerald-200 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-800'
                          )}
                        >
                          {isBusy ? (
                            <Icons.spinner className='size-3.5 animate-spin' />
                          ) : statusMeta.isPresent ? (
                            <>
                              <Icons.close className='me-1 size-3.5' />
                              تسجيل غياب
                            </>
                          ) : (
                            <>
                              <Icons.check className='me-1 size-3.5' />
                              تحضير
                            </>
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className='space-y-2.5 md:hidden'>
        {drivers.map((emp) => {
          const statusMeta = getStatusMeta(emp.status);
          const isPending = emp.status === 'pending_shift';
          const shiftInfo = getShiftBadgeAndHint(emp);
          const isBusy = togglingId === emp.employee_id;

          return (
            <div key={emp.employee_id} className='rounded-xl border border-border/70 bg-card p-3.5'>
              <div className='flex items-start justify-between gap-2'>
                <div className='flex min-w-0 items-center gap-2.5'>
                  <div
                    className={cn(
                      'tabular-nums flex size-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold',
                      statusMeta.isPresent
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                        : isPending
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                    )}
                  >
                    {emp.key_number ? emp.key_number : emp.employee_name.charAt(0)}
                  </div>
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-semibold'>{emp.employee_name}</p>
                    <p className='text-muted-foreground truncate text-xs'>
                      <span className='tabular-nums'>{emp.national_id}</span>
                      {emp.branch_name ? ` · ${emp.branch_name}` : ''}
                    </p>
                  </div>
                </div>

                <span
                  className={cn(
                    'shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                    statusMeta.className
                  )}
                >
                  {statusMeta.label}
                </span>
              </div>

              <div className='mt-2.5 flex flex-wrap items-center gap-2'>
                <ActivityBadge emp={emp} />
                {shiftInfo ? (
                  <span
                    className={cn(
                      'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold',
                      shiftInfo.badgeClass
                    )}
                  >
                    {shiftInfo.label}
                  </span>
                ) : null}
                {shiftInfo?.hint ? (
                  <span className='font-mono text-[11px] text-muted-foreground tabular-nums'>
                    {shiftInfo.hint}
                  </span>
                ) : null}
                {emp.is_manual_status && emp.has_work_session && !statusMeta.isPresent ? (
                  <span className='text-[11px] font-medium text-rose-600 dark:text-rose-400'>
                    تم تسجيل غياب يدوياً
                  </span>
                ) : null}
              </div>

              {emp.note ? (
                <p className='text-muted-foreground mt-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-xs'>
                  {emp.note}
                </p>
              ) : null}

              <div className='mt-3 grid grid-cols-2 gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  className='min-h-11 text-xs font-semibold'
                  onClick={() => onOpenReasonSheet(emp)}
                  disabled={isBusy}
                >
                  <Icons.edit className='me-1.5 size-3.5' />
                  سبب / تعديل
                </Button>
                <Button
                  type='button'
                  disabled={isBusy}
                  onClick={() => onQuickToggle(emp)}
                  className={cn(
                    'min-h-11 text-xs font-semibold',
                    statusMeta.isPresent
                      ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  )}
                >
                  {isBusy ? (
                    <Icons.spinner className='size-4 animate-spin' />
                  ) : statusMeta.isPresent ? (
                    'تسجيل غياب'
                  ) : (
                    'تحضير'
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
