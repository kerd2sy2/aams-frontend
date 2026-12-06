'use client';

import { cn } from '@/lib/utils';
import type { Branch } from '@/types/aams';
import type { DepartmentFilter, WorkStatusFilter } from './employee-list-helpers';

interface EmployeeListFiltersProps {
  branchesList: Branch[];
  branchCounts: Record<string, number>;
  unavailableCount: number;
  selectedBranch: string;
  selectedDept: DepartmentFilter;
  statusFilter: WorkStatusFilter;
  onResetAll: () => void;
  onSelectBranch: (branchId: string) => void;
  onToggleStatus: (status: WorkStatusFilter) => void;
}

export function EmployeeListFilters({
  branchesList,
  branchCounts,
  unavailableCount,
  selectedBranch,
  selectedDept,
  statusFilter,
  onResetAll,
  onSelectBranch,
  onToggleStatus
}: EmployeeListFiltersProps) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-2'>
      <div className='flex flex-wrap items-center gap-1.5'>
        <button
          type='button'
          onClick={onResetAll}
          className={cn(
            'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
            selectedBranch === 'ALL' && statusFilter === 'ALL' && selectedDept === 'ALL'
              ? 'bg-foreground text-background'
              : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          <span>الكل</span>
          <span className='tabular-nums opacity-75'>{branchCounts['ALL'] || 0}</span>
        </button>

        {branchesList.map((b) => {
          const active = selectedBranch === b.id && statusFilter === 'ALL';
          return (
            <button
              key={b.id}
              type='button'
              onClick={() => onSelectBranch(active ? 'ALL' : b.id)}
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                active
                  ? 'bg-foreground text-background'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <span>{b.name}</span>
              <span className='tabular-nums opacity-75'>{branchCounts[b.id] || 0}</span>
            </button>
          );
        })}

        {unavailableCount > 0 && (
          <button
            type='button'
            onClick={() => onToggleStatus('UNAVAILABLE')}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
              statusFilter === 'UNAVAILABLE'
                ? 'bg-amber-600 text-white'
                : 'bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300'
            )}
          >
            <span>مريض / مشكلة أوراق</span>
            <span className='tabular-nums'>{unavailableCount}</span>
          </button>
        )}

        <button
          type='button'
          onClick={() => onToggleStatus('ABSCONDED_RESIGNED')}
          className={cn(
            'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
            statusFilter === 'ABSCONDED_RESIGNED'
              ? 'bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900'
              : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          <span>هروب / استقالة</span>
        </button>
      </div>
    </div>
  );
}
