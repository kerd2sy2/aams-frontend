'use client';

import React, { type KeyboardEvent, type MutableRefObject } from 'react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ManualIdentifierTrigger } from '@/components/aams/manual-identifier-picker';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { Employee, WorkSessionDetail } from '@/types/aams';
import { ArrowLeft, ClipboardList, Plus, RefreshCw, Save, Trash2, UserX } from 'lucide-react';
import {
  formatAppLabel,
  formatArabicDayName,
  makeIdentifierValue,
  type EntryRow,
  type GridColKey,
  type IdentifierOption,
  type RosterItem,
  type RosterSummary
} from './manual-entry-helpers';

interface ManualEntryTableProps {
  selectedEmployee: Employee | null;
  selectedMonth: string;
  rosterSummary: RosterSummary;
  visibleRoster: RosterItem[];
  rows: EntryRow[];
  activeCol: GridColKey;
  setActiveCol: (col: GridColKey) => void;
  cellRefs: MutableRefObject<Record<GridColKey, Array<HTMLInputElement | null>>>;
  sessionsByDate: Map<string, WorkSessionDetail[]>;
  absentDaysMap: Record<string, string>;
  workingSet: Set<string>;
  todayStr: string;
  selectedDefaultApp: { application_id: string; application_type: string };
  identifierLookup: {
    byVal: Map<string, IdentifierOption>;
    byCode: Map<string, IdentifierOption>;
  };
  formTotals: { orders: number; km: number; fuel: number };
  isLoadingHistory: boolean;
  isSaving: boolean;
  onSelectEmployee: (emp: Employee) => void;
  onRefetchHistory: () => void;
  onAddNextDayRow: () => void;
  onAddWeekDays: () => void;
  onSave: () => void;
  onDateChange: (rowId: string, newDate: string) => void;
  onRowChange: (rowId: string, field: keyof EntryRow, value: string) => void;
  onCellKeyDown: (e: KeyboardEvent<HTMLInputElement>, colKey: GridColKey, rowIdx: number) => void;
  onOpenPicker: (row: EntryRow) => void;
  onOpenAbsenceModal: (employee: Employee, date: string) => void;
  onRemoveRow: (rowId: string) => void;
}

export function ManualEntryTable({
  selectedEmployee,
  selectedMonth,
  rosterSummary,
  visibleRoster,
  rows,
  activeCol,
  setActiveCol,
  cellRefs,
  sessionsByDate,
  absentDaysMap,
  workingSet,
  todayStr,
  selectedDefaultApp,
  identifierLookup,
  formTotals,
  isLoadingHistory,
  isSaving,
  onSelectEmployee,
  onRefetchHistory,
  onAddNextDayRow,
  onAddWeekDays,
  onSave,
  onDateChange,
  onRowChange,
  onCellKeyDown,
  onOpenPicker,
  onOpenAbsenceModal,
  onRemoveRow
}: ManualEntryTableProps) {
  return (
    <section
      className={cn(
        'min-h-0 min-w-0 flex-1 flex-col bg-card',
        !selectedEmployee ? 'hidden lg:flex' : 'flex'
      )}
    >
      {!selectedEmployee ? (
        <div className='flex flex-1 flex-col items-center justify-center p-6 text-center lg:p-10'>
          <div className='flex w-full max-w-lg flex-col items-center gap-5'>
            <div className='flex size-14 items-center justify-center rounded-2xl bg-[#e15200]/12 text-[#e15200] dark:text-[#ff8d4c]'>
              <ClipboardList className='size-7' />
            </div>

            <div className='space-y-1.5'>
              <h2 className='text-lg font-black text-foreground'>
                اختر مندوباً من القائمة لفتح دفتر الإدخال السريع
              </h2>
              <p className='text-xs font-semibold text-muted-foreground'>
                جميع المناديب والأيام غير المسجلة لشهر{' '}
                <span className='font-mono font-bold text-foreground'>{selectedMonth}</span> تظهر
                مباشرة في القائمة الجانبية
              </p>
            </div>

            <div className='grid w-full grid-cols-3 gap-2.5'>
              <div className='rounded-2xl border border-border/80 bg-muted/25 p-3'>
                <p className='text-[11px] font-bold text-muted-foreground'>إجمالي المناديب</p>
                <p className='mt-1 font-mono text-2xl font-black text-foreground'>
                  {rosterSummary.all}
                </p>
              </div>
              <div className='rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3'>
                <p className='text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                  مكتمل / يعمل
                </p>
                <p className='mt-1 font-mono text-2xl font-black text-emerald-700 dark:text-emerald-300'>
                  {rosterSummary.complete}
                </p>
              </div>
              <div className='rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-3'>
                <p className='text-[11px] font-bold text-red-700 dark:text-red-300'>ناقص أيام</p>
                <p className='mt-1 font-mono text-2xl font-black text-red-700 dark:text-red-300'>
                  {rosterSummary.missing}
                </p>
              </div>
            </div>

            {(rosterSummary.firstMissingEmployee || visibleRoster[0]?.emp) && (
              <Button
                type='button'
                onClick={() =>
                  onSelectEmployee(rosterSummary.firstMissingEmployee || visibleRoster[0].emp)
                }
                className='h-11 gap-2 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-6 text-sm font-extrabold text-white shadow-sm hover:opacity-95'
              >
                <span>
                  {rosterSummary.firstMissingEmployee
                    ? `فتح أول مندوب ناقص: ${rosterSummary.firstMissingEmployee.name}`
                    : `فتح أول مندوب: ${visibleRoster[0].emp.name}`}
                </span>
                <ArrowLeft className='size-4 ltr:rotate-180' />
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className='flex min-h-0 flex-1 flex-col'>
          {/* Clean Minimal Header: Delegate Avatar + Name + Action Buttons */}
          <div className='flex min-h-[57px] shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-border/70 bg-muted/20 px-4 py-2'>
            <div className='flex min-w-0 items-center gap-2.5'>
              <Avatar className='size-9 shrink-0 border border-border'>
                <AvatarImage src={selectedEmployee.personal_image} alt={selectedEmployee.name} />
                <AvatarFallback className='bg-[#212121] text-xs font-bold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'>
                  {selectedEmployee.name?.slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <h2 className='truncate text-sm font-black text-foreground'>
                {selectedEmployee.name}
              </h2>
            </div>

            <div className='flex shrink-0 flex-wrap items-center gap-1.5'>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                onClick={onRefetchHistory}
                className='size-9 rounded-[10px]'
                aria-label='تحديث'
              >
                <RefreshCw className={cn('size-4', isLoadingHistory && 'animate-spin')} />
              </Button>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={onAddNextDayRow}
                className='h-9 gap-1 rounded-[10px] px-3 text-xs font-bold'
              >
                <Plus className='size-3.5' />
                <span>+ يوم</span>
              </Button>
              <Button
                type='button'
                variant='secondary'
                size='sm'
                onClick={onAddWeekDays}
                className='h-9 rounded-[10px] px-3 text-xs font-bold'
              >
                +7 أيام
              </Button>
              <LoadingButton
                type='button'
                loading={isSaving}
                loadingLabel='جاري الحفظ...'
                onClick={onSave}
                className='h-9 gap-1.5 rounded-[10px] bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-4 text-xs font-extrabold text-white hover:opacity-95'
              >
                <Save className='size-3.5' />
                <span>حفظ واعتماد</span>
              </LoadingButton>
            </div>
          </div>

          {/* Clean Proportional Excel-Grade Entry Table Inside the Big Card */}
          <div className='min-h-0 flex-1 overflow-auto overscroll-contain'>
            <Table className='w-full min-w-[740px] table-fixed'>
              <TableHeader className='sticky top-0 z-10 bg-muted/90 backdrop-blur-xs'>
                <TableRow className='hover:bg-transparent'>
                  <TableHead className='w-[40px] px-1 text-center font-mono text-[11px]'>
                    #
                  </TableHead>
                  <TableHead className='w-[144px] px-1.5 text-[11px] font-bold'>
                    التاريخ / اليوم
                  </TableHead>
                  <TableHead
                    className={cn(
                      'w-[15%] px-1.5 text-center text-[11px] font-extrabold whitespace-nowrap transition-colors',
                      activeCol === 'orders_count' &&
                        'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    )}
                  >
                    1. الطلبات ↓
                  </TableHead>
                  <TableHead
                    className={cn(
                      'w-[15%] px-1.5 text-center text-[11px] font-extrabold whitespace-nowrap transition-colors',
                      activeCol === 'distance' && 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    )}
                  >
                    2. المسافة ↓
                  </TableHead>
                  <TableHead
                    className={cn(
                      'w-[15%] px-1.5 text-center text-[11px] font-extrabold whitespace-nowrap transition-colors',
                      activeCol === 'fuel_cost' &&
                        'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    )}
                  >
                    3. البنزين ↓
                  </TableHead>
                  <TableHead className='w-[215px] px-2 text-[11px] font-bold'>
                    المعرف والتطبيق
                  </TableHead>
                  <TableHead className='w-[100px] px-1.5 text-center text-[11px] font-bold'>
                    إجراء
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, idx) => {
                  const existingForDay = sessionsByDate.get(row.date);
                  const hasExisting = Boolean(existingForDay && existingForDay.length > 0);
                  const rowAbsentReason = absentDaysMap[`${selectedEmployee.id}:${row.date}`] || '';
                  const isAllZero =
                    !hasExisting &&
                    (!row.orders_count || Number(row.orders_count) === 0) &&
                    (!row.distance || Number(row.distance) === 0) &&
                    (!row.fuel_cost || Number(row.fuel_cost) === 0);
                  const isEmpWorkingToday =
                    row.date === todayStr &&
                    (workingSet.has(String(selectedEmployee.id)) ||
                      Boolean(selectedEmployee.is_working || selectedEmployee.is_shift_active));
                  const isRowRed = isAllZero && !rowAbsentReason && !isEmpWorkingToday;

                  const currentVal = makeIdentifierValue(row.application_type, row.application_id);
                  const defaultVal = makeIdentifierValue(
                    selectedDefaultApp.application_type,
                    selectedDefaultApp.application_id
                  );
                  const isDifferentFromDefault =
                    Boolean(row.application_id || row.application_type) &&
                    currentVal !== defaultVal;
                  const matchedOpt =
                    identifierLookup.byVal.get(currentVal) ||
                    (row.application_id
                      ? identifierLookup.byCode.get(row.application_id)
                      : undefined);

                  return (
                    <TableRow
                      key={row.id}
                      className={cn(
                        'transition-colors',
                        isRowRed
                          ? 'bg-red-500/[0.06] ring-1 ring-inset ring-red-500/40'
                          : rowAbsentReason
                            ? 'bg-amber-500/[0.06]'
                            : hasExisting && 'bg-emerald-500/[0.04]'
                      )}
                    >
                      <TableCell className='px-1 py-2 text-center font-mono text-xs font-bold text-muted-foreground'>
                        {idx + 1}
                      </TableCell>

                      <TableCell className='px-1.5 py-2'>
                        <div className='flex w-full flex-col gap-1'>
                          <Input
                            type='date'
                            value={row.date}
                            onChange={(e) => onDateChange(row.id, e.target.value)}
                            className='h-8 w-full rounded-[8px] px-1.5 font-mono text-[11px] font-bold'
                          />
                          <div className='flex items-center justify-between gap-1 px-0.5'>
                            <span className='truncate text-[10px] font-bold text-muted-foreground'>
                              {formatArabicDayName(row.date)}
                            </span>
                            {rowAbsentReason ? (
                              <span className='shrink-0 rounded-[4px] bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300'>
                                غائب
                              </span>
                            ) : hasExisting ? (
                              <span className='shrink-0 rounded-[4px] bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300'>
                                مسجل
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </TableCell>

                      {/* 1. Orders Column */}
                      <TableCell
                        className={cn(
                          'px-1.5 py-2',
                          activeCol === 'orders_count' && 'bg-emerald-500/[0.04]'
                        )}
                      >
                        <Input
                          ref={(el) => {
                            cellRefs.current.orders_count[idx] = el;
                          }}
                          type='text'
                          inputMode='numeric'
                          placeholder='0'
                          value={row.orders_count}
                          onFocus={() => setActiveCol('orders_count')}
                          onKeyDown={(e) => onCellKeyDown(e, 'orders_count', idx)}
                          onChange={(e) => onRowChange(row.id, 'orders_count', e.target.value)}
                          className='h-9 rounded-[8px] px-2 text-center font-mono text-sm font-extrabold focus-visible:ring-emerald-500 md:text-xs'
                        />
                      </TableCell>

                      {/* 2. Distance Column */}
                      <TableCell
                        className={cn(
                          'px-1.5 py-2',
                          activeCol === 'distance' && 'bg-sky-500/[0.04]'
                        )}
                      >
                        <Input
                          ref={(el) => {
                            cellRefs.current.distance[idx] = el;
                          }}
                          type='text'
                          inputMode='decimal'
                          placeholder='0'
                          value={row.distance}
                          onFocus={() => setActiveCol('distance')}
                          onKeyDown={(e) => onCellKeyDown(e, 'distance', idx)}
                          onChange={(e) => onRowChange(row.id, 'distance', e.target.value)}
                          className='h-9 rounded-[8px] px-2 text-center font-mono text-sm font-bold focus-visible:ring-sky-500 md:text-xs'
                        />
                      </TableCell>

                      {/* 3. Fuel Column */}
                      <TableCell
                        className={cn(
                          'px-1.5 py-2',
                          activeCol === 'fuel_cost' && 'bg-amber-500/[0.04]'
                        )}
                      >
                        <Input
                          ref={(el) => {
                            cellRefs.current.fuel_cost[idx] = el;
                          }}
                          type='text'
                          inputMode='decimal'
                          placeholder='0'
                          value={row.fuel_cost}
                          onFocus={() => setActiveCol('fuel_cost')}
                          onKeyDown={(e) => onCellKeyDown(e, 'fuel_cost', idx)}
                          onChange={(e) => onRowChange(row.id, 'fuel_cost', e.target.value)}
                          className='h-9 rounded-[8px] px-2 text-center font-mono text-sm font-bold focus-visible:ring-amber-500 md:text-xs'
                        />
                      </TableCell>

                      {/* 4. Identifier & App Column */}
                      <TableCell className='px-2 py-2'>
                        {rowAbsentReason && !hasExisting ? (
                          <div className='flex h-9 w-full items-center justify-center rounded-[10px] border border-dashed border-border/70 bg-muted/30 px-2.5 text-xs font-bold text-muted-foreground'>
                            لا يوجد
                          </div>
                        ) : (
                          <ManualIdentifierTrigger
                            rowAppType={row.application_type}
                            rowAppId={row.application_id}
                            matchedOption={matchedOpt}
                            appLabel={formatAppLabel(row.application_type)}
                            isDifferentFromDefault={isDifferentFromDefault}
                            onClick={() => onOpenPicker(row)}
                          />
                        )}
                      </TableCell>

                      <TableCell className='px-1.5 py-2 text-center'>
                        <div className='inline-flex items-center justify-center gap-1'>
                          <Button
                            type='button'
                            size='sm'
                            variant='outline'
                            onClick={() => onOpenAbsenceModal(selectedEmployee, row.date)}
                            className={cn(
                              'h-8 gap-1 rounded-[8px] px-2 text-[11px] font-bold',
                              rowAbsentReason
                                ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                : 'border-red-500/40 text-red-600 hover:bg-red-500/10 dark:text-red-400'
                            )}
                          >
                            <UserX className='size-3' />
                            <span>{rowAbsentReason ? 'غائب' : 'غياب'}</span>
                          </Button>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            disabled={rows.length <= 1}
                            onClick={() => onRemoveRow(row.id)}
                            className='size-8 rounded-[8px] text-destructive hover:bg-destructive/10 hover:text-destructive'
                            aria-label='حذف السطر'
                          >
                            <Trash2 className='size-3.5' />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              <TableFooter>
                <TableRow className='bg-muted/50 font-extrabold'>
                  <TableCell colSpan={2} className='px-2 py-2.5 text-xs'>
                    الإجمالي ({rows.length} أيام)
                  </TableCell>
                  <TableCell className='px-1.5 py-2.5 text-center font-mono text-xs text-emerald-600 dark:text-emerald-400'>
                    {formTotals.orders}
                  </TableCell>
                  <TableCell className='px-1.5 py-2.5 text-center font-mono text-xs text-sky-600 dark:text-sky-400'>
                    {formTotals.km.toFixed(1)} كم
                  </TableCell>
                  <TableCell className='px-1.5 py-2.5 text-center font-mono text-xs text-amber-600 dark:text-amber-400'>
                    {formTotals.fuel.toFixed(1)} ر.س
                  </TableCell>
                  <TableCell colSpan={2} className='px-2 py-2.5'></TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </div>
      )}
    </section>
  );
}
