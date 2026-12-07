'use client';

import React from 'react';
import PageContainer from '@/components/layout/page-container';
import { useLocale } from '@/components/layout/locale-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Building2, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useManualEntry } from '@/components/aams/work/manual-entry/use-manual-entry';
import { ManualEntryRoster } from '@/components/aams/work/manual-entry/manual-entry-roster';
import { ManualEntryTable } from '@/components/aams/work/manual-entry/manual-entry-table';
import { ManualEntryDialogs } from '@/components/aams/work/manual-entry/manual-entry-dialogs';

export default function ManualOrdersEntryPage() {
  const { dir } = useLocale();
  const state = useManualEntry();

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-3' dir={dir}>
        {/* Single-Row Clean Page Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>
              الإدخال اليدوي للطلبات
            </h1>
            <Badge
              variant='secondary'
              className='rounded-full px-2.5 py-0.5 font-mono text-xs font-bold'
            >
              {state.rosterSummary.all} مندوب
            </Badge>
            {state.rosterSummary.missing > 0 && (
              <Badge className='rounded-full bg-red-500/12 px-2.5 py-0.5 text-xs font-bold text-red-700 hover:bg-red-500/12 dark:text-red-300'>
                {state.rosterSummary.missing} ناقص أيام
              </Badge>
            )}
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            {state.availableBranches.length > 1 && (
              <div className='flex flex-wrap items-center gap-1 rounded-xl border border-border bg-card p-1'>
                {state.availableBranches.map((branch) => {
                  const active = state.activeBranchId === branch.id;
                  return (
                    <button
                      key={branch.id}
                      type='button'
                      onClick={() => state.handleSelectBranch(branch.id)}
                      className={cn(
                        'flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-extrabold transition-all',
                        active
                          ? 'bg-[#e15200] text-white shadow-xs'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      <Building2 className='size-3.5 shrink-0' />
                      <span>{branch.name}</span>
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 font-mono text-[10px] font-black',
                          active ? 'bg-white/20 text-white' : 'bg-muted text-foreground'
                        )}
                      >
                        {branch.count}
                      </span>
                      {branch.missing > 0 && (
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0.5 font-mono text-[10px] font-black',
                            active
                              ? 'bg-red-900/40 text-white'
                              : 'bg-red-500/15 text-red-700 dark:text-red-300'
                          )}
                          title={`${branch.missing} ناقص أيام`}
                        >
                          {branch.missing}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className='flex items-center gap-1.5 rounded-xl border border-input bg-card px-2.5'>
              <Calendar className='size-4 text-muted-foreground' />
              <Input
                type='month'
                value={state.selectedMonth}
                onChange={(e) => {
                  if (e.target.value) state.setSelectedMonth(e.target.value);
                }}
                className='h-10 w-[148px] border-0 bg-transparent px-1 font-mono text-base font-bold shadow-none focus-visible:ring-0 md:text-sm'
              />
            </div>

            {state.selectedEmployee && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => {
                  if (state.selectedEmployee?.id) {
                    state.setLastFocusedEmployeeId(String(state.selectedEmployee.id));
                  }
                  state.setSelectedEmployee(null);
                }}
                className='min-h-10 gap-1.5 rounded-full px-4 font-bold lg:hidden'
              >
                <span>قائمة المناديب</span>
                <ArrowLeft className='size-3.5 ltr:rotate-180' />
              </Button>
            )}
          </div>
        </div>

        {/* Unified Master-Detail Split Ledger Card */}
        <div className='flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] border border-border bg-card shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none lg:grid lg:h-[calc(100vh-154px)] lg:max-h-[calc(100vh-154px)] lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[270px_minmax(0,1fr)]'>
          <ManualEntryRoster
            selectedEmployee={state.selectedEmployee}
            rosterFilter={state.rosterFilter}
            setRosterFilter={state.setRosterFilter}
            rosterSummary={state.rosterSummary}
            visibleRoster={state.visibleRoster}
            isLoadingCards={state.isLoadingCards}
            headerSearch={state.headerSearch}
            setHeaderSearch={state.setHeaderSearch}
            lastFocusedEmployeeId={state.lastFocusedEmployeeId}
            cardRefs={state.cardRefs}
            onSelectEmployee={state.handleSelectEmployee}
          />

          <ManualEntryTable
            selectedEmployee={state.selectedEmployee}
            selectedMonth={state.selectedMonth}
            rosterSummary={state.rosterSummary}
            visibleRoster={state.visibleRoster}
            rows={state.rows}
            activeCol={state.activeCol}
            setActiveCol={state.setActiveCol}
            cellRefs={state.cellRefs}
            sessionsByDate={state.sessionsByDate}
            absentDaysMap={state.absentDaysMap}
            workingSet={state.workingSet}
            todayStr={state.todayStr}
            selectedDefaultApp={state.selectedDefaultApp}
            identifierLookup={state.identifierLookup}
            formTotals={state.formTotals}
            isLoadingHistory={state.isLoadingHistory}
            isSaving={state.saveMutation.isPending}
            onSelectEmployee={state.handleSelectEmployee}
            onRefetchHistory={() => void state.refetchEmployeeHistory()}
            onAddNextDayRow={state.handleAddNextDayRow}
            onAddWeekDays={state.handleAddWeekDays}
            onSave={() => state.saveMutation.mutate()}
            onDateChange={state.handleDateChange}
            onRowChange={state.handleRowChange}
            onCellKeyDown={state.handleCellKeyDown}
            onOpenPicker={state.setPickerRow}
            onOpenAbsenceModal={state.openAbsenceModal}
            onRemoveRow={state.handleRemoveRow}
          />
        </div>
      </div>

      <ManualEntryDialogs
        dir={dir}
        absenceTarget={state.absenceTarget}
        onCloseAbsence={() => state.setAbsenceTarget(null)}
        absenceReason={state.absenceReason}
        setAbsenceReason={state.setAbsenceReason}
        customAbsenceReason={state.customAbsenceReason}
        setCustomAbsenceReason={state.setCustomAbsenceReason}
        isSubmittingAbsence={state.absenceMutation.isPending}
        onSubmitAbsence={() => state.absenceMutation.mutate()}
        pickerRow={state.pickerRow}
        onClosePicker={() => state.setPickerRow(null)}
        identifierOptions={state.identifierOptions}
        selectedDefaultApp={state.selectedDefaultApp}
        selectedEmployee={state.selectedEmployee}
        onSelectIdentifier={state.handleRowIdentifierChange}
      />
    </PageContainer>
  );
}
