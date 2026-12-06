'use client';

import React from 'react';
import { Building2, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Branch } from '@/types/aams';

interface BranchesSectionProps {
  branches: Branch[];
  branchesLoading: boolean;
  canManageSettings: boolean;
  onAddBranch: () => void;
  onEditBranch: (branch: Branch) => void;
  onDeleteBranch: (branch: Branch) => void;
}

export function BranchesSection({
  branches,
  branchesLoading,
  canManageSettings,
  onAddBranch,
  onEditBranch,
  onDeleteBranch
}: BranchesSectionProps) {
  return (
    <div className='flex flex-1 flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)]'>
      <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4'>
        <div className='flex items-center gap-2.5'>
          <div className='flex size-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'>
            <Building2 className='size-4' />
          </div>
          <div>
            <div className='flex items-center gap-2'>
              <h2 className='text-sm font-extrabold text-foreground'>إدارة الأفرع</h2>
              <Badge variant='secondary' className='font-mono text-[11px] font-bold'>
                {branches.length}
              </Badge>
            </div>
            <p className='text-[11px] text-muted-foreground'>
              إجمالي الكوادر في كل فرع (مناديب، مشرفين، ميكانيكية، عمال نظافة — بدون الهروب)
            </p>
          </div>
        </div>

        <Button
          type='button'
          size='sm'
          onClick={onAddBranch}
          disabled={!canManageSettings}
          className='h-9 gap-1.5 rounded-xl bg-[#212121] px-3.5 text-xs font-bold text-white hover:bg-[#e15200] dark:bg-muted dark:text-foreground dark:hover:bg-[#e15200] dark:hover:text-white'
        >
          <Plus className='size-3.5' />
          إضافة فرع جديد
        </Button>
      </div>

      <div className='p-5'>
        {branchesLoading ? (
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className='h-20 animate-pulse rounded-xl bg-muted' />
            ))}
          </div>
        ) : branches.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 py-10 text-center'>
            <Building2 className='size-9 text-muted-foreground/35' />
            <p className='text-sm font-bold text-foreground'>لا توجد أفرع مسجلة</p>
            <Button
              size='sm'
              variant='outline'
              onClick={onAddBranch}
              disabled={!canManageSettings}
              className='mt-1 h-8 gap-1 rounded-xl text-xs font-bold'
            >
              <Plus className='size-3.5' />
              إضافة أول فرع
            </Button>
          </div>
        ) : (
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            {branches.map((branch, idx) => (
              <div
                key={branch.id}
                className='flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 p-4 transition-all hover:border-[#e15200]/40 hover:bg-muted/35'
              >
                <div className='flex min-w-0 items-center gap-3'>
                  <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-card font-mono text-sm font-black text-foreground shadow-xs ring-1 ring-border/70'>
                    {idx + 1}
                  </span>
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-extrabold text-foreground'>{branch.name}</p>
                    <div className='mt-1 inline-flex items-center gap-1.5 rounded-full bg-card px-2 py-0.5 text-[11px] font-bold text-muted-foreground ring-1 ring-border/60'>
                      <Users className='size-3 text-[#e15200]' />
                      <span className='font-mono text-foreground'>
                        {branch.employee_count ?? 0}
                      </span>
                      <span>موظف</span>
                    </div>
                  </div>
                </div>

                <div className='flex shrink-0 items-center gap-1'>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    onClick={() => onEditBranch(branch)}
                    disabled={!canManageSettings}
                    className='size-8 rounded-lg text-muted-foreground hover:bg-card hover:text-foreground'
                    title='تعديل اسم الفرع'
                  >
                    <Pencil className='size-3.5' />
                  </Button>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    onClick={() => onDeleteBranch(branch)}
                    disabled={!canManageSettings}
                    className='size-8 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                    title='حذف الفرع'
                  >
                    <Trash2 className='size-3.5' />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
