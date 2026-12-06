'use client';

import React, { type MutableRefObject } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ManualEntryRosterSkeleton } from '@/components/aams/dashboard-skeleton';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/aams';
import { Bike, Users } from 'lucide-react';
import type { RosterFilter, RosterItem, RosterSummary } from './manual-entry-helpers';

interface ManualEntryRosterProps {
  selectedEmployee: Employee | null;
  rosterFilter: RosterFilter;
  setRosterFilter: (filter: RosterFilter) => void;
  rosterSummary: RosterSummary;
  visibleRoster: RosterItem[];
  isLoadingCards: boolean;
  headerSearch: string;
  setHeaderSearch: (value: string) => void;
  lastFocusedEmployeeId: string | null;
  cardRefs: MutableRefObject<Record<string, HTMLButtonElement | null>>;
  onSelectEmployee: (emp: Employee) => void;
}

export function ManualEntryRoster({
  selectedEmployee,
  rosterFilter,
  setRosterFilter,
  rosterSummary,
  visibleRoster,
  isLoadingCards,
  headerSearch,
  setHeaderSearch,
  lastFocusedEmployeeId,
  cardRefs,
  onSelectEmployee
}: ManualEntryRosterProps) {
  return (
    <aside
      className={cn(
        'min-h-0 flex-col border-b border-border/70 bg-muted/15 lg:h-full lg:border-b-0 lg:border-e',
        selectedEmployee ? 'hidden lg:flex' : 'flex flex-1'
      )}
    >
      {/* Roster Filter Pills (Matches Workspace Header Height) */}
      <div className='flex h-[57px] shrink-0 items-center gap-1 border-b border-border/70 px-2.5'>
        {(
          [
            { id: 'all', label: 'الكل', count: rosterSummary.all },
            { id: 'missing', label: 'ناقص', count: rosterSummary.missing },
            { id: 'complete', label: 'مكتمل', count: rosterSummary.complete }
          ] as const
        ).map((tab) => {
          const isActive = rosterFilter === tab.id;
          return (
            <button
              key={tab.id}
              type='button'
              onClick={() => setRosterFilter(tab.id)}
              className={cn(
                'flex flex-1 cursor-pointer items-center justify-center gap-0.5 rounded-full px-1.5 py-1.5 text-[10px] font-bold whitespace-nowrap transition-all',
                isActive
                  ? tab.id === 'missing'
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'bg-foreground text-background shadow-xs'
                  : 'bg-background/80 text-muted-foreground hover:bg-background hover:text-foreground'
              )}
            >
              <span>{tab.label}</span>
              <span className='font-mono opacity-80'>({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* Roster Rows (Fills 100% height cleanly with no bottom blank gap) */}
      <div className='min-h-0 flex-1 divide-y divide-border/50 overflow-y-auto'>
        {isLoadingCards ? (
          <ManualEntryRosterSkeleton count={10} />
        ) : visibleRoster.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 px-4 py-14 text-center'>
            <Users className='size-7 text-muted-foreground/55' />
            <p className='text-xs font-bold text-muted-foreground'>
              لا يوجد مندوب مطابق للبحث أو الفلتر
            </p>
            {(headerSearch.trim() || rosterFilter !== 'all') && (
              <button
                type='button'
                onClick={() => {
                  setHeaderSearch('');
                  setRosterFilter('all');
                }}
                className='cursor-pointer text-xs font-bold text-[#e15200] hover:underline'
              >
                عرض جميع المناديب
              </button>
            )}
          </div>
        ) : (
          visibleRoster.map(({ emp, isWorking, missingDays, needsRedFrame }) => {
            const isSelected = String(selectedEmployee?.id) === String(emp.id);
            const isLastFocused = lastFocusedEmployeeId === String(emp.id);

            return (
              <button
                key={emp.id}
                ref={(el) => {
                  cardRefs.current[String(emp.id)] = el;
                }}
                type='button'
                onClick={() => onSelectEmployee(emp)}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-2.5 px-3.5 py-2.5 text-start transition-colors',
                  isSelected
                    ? 'border-s-4 border-s-[#e15200] bg-[#e15200]/[0.09]'
                    : needsRedFrame
                      ? 'bg-red-500/[0.04] hover:bg-red-500/[0.08]'
                      : 'hover:bg-muted/50',
                  !isSelected &&
                    isLastFocused &&
                    'bg-emerald-500/[0.06] ring-1 ring-inset ring-emerald-500/60'
                )}
              >
                <div className='flex min-w-0 flex-1 items-center gap-2.5'>
                  <Avatar className='size-9 shrink-0 border border-border/80'>
                    <AvatarImage src={emp.personal_image} alt={emp.name} />
                    <AvatarFallback className='bg-[#212121] text-[11px] font-bold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'>
                      {emp.name?.slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center gap-1.5'>
                      <p
                        className={cn(
                          'truncate text-[13px] font-extrabold',
                          isSelected ? 'text-[#e15200] dark:text-[#ff8d4c]' : 'text-foreground'
                        )}
                      >
                        {emp.name}
                      </p>
                    </div>
                    <div className='mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground'>
                      {emp.key_number && (
                        <span className='font-mono font-bold text-[#e15200] dark:text-[#ff8d4c]'>
                          #{emp.key_number}
                        </span>
                      )}
                      <span className='inline-flex items-center gap-1 truncate font-mono'>
                        {emp.motorcycle_number ? (
                          <>
                            <Bike className='size-3 shrink-0' />
                            {emp.motorcycle_number}
                          </>
                        ) : (
                          emp.national_id || '—'
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <div className='shrink-0'>
                  {isWorking ? (
                    <span className='inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300'>
                      يعمل
                    </span>
                  ) : missingDays > 0 ? (
                    <span className='inline-flex rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:text-red-300'>
                      ناقص {missingDays}
                    </span>
                  ) : (
                    <span className='inline-flex rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300'>
                      مكتمل
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
