'use client';

import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Calendar, RefreshCw } from 'lucide-react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { cn } from '@/lib/utils';
import type { Branch } from '@/types/aams';

interface CustodyLogsHeaderProps {
  isSuperAdmin: boolean;
  branches: Branch[];
  branchId: string | null;
  onBranchChange: (branchId: string | null) => void;
  todayStr: string;
  yesterdayStr: string;
  selectedDate: string;
  onDateChange: (date: string) => void;
  isFetching: boolean;
  onRefresh: () => void;
}

export function CustodyLogsHeader({
  isSuperAdmin,
  branches,
  branchId,
  onBranchChange,
  todayStr,
  yesterdayStr,
  selectedDate,
  onDateChange,
  isFetching,
  onRefresh
}: CustodyLogsHeaderProps) {
  const dateShortcutValue =
    todayStr && selectedDate === todayStr
      ? 'today'
      : yesterdayStr && selectedDate === yesterdayStr
        ? 'yesterday'
        : selectedDate === ''
          ? 'all'
          : 'custom';

  return (
    <div className='flex flex-wrap items-center justify-between gap-3'>
      <div className='flex flex-wrap items-center gap-3'>
        <DashboardLink
          href='/dashboard/custody'
          title='العودة للعهدة'
          className='flex size-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted'
        >
          <ArrowRight className='size-4' />
        </DashboardLink>
        <div>
          <h1 className='text-lg font-black tracking-tight text-foreground'>سجل حركات العهد</h1>
          <p className='text-xs font-medium text-muted-foreground'>
            متابعة الإضافات والمصاريف ومراجعة صور الفواتير
          </p>
        </div>

        {isSuperAdmin && branches.length > 0 && (
          <div className='ms-1 inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
            <button
              type='button'
              onClick={() => onBranchChange(null)}
              className={cn(
                'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                !branchId
                  ? 'text-white dark:text-[#141416]'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {!branchId && (
                <motion.span
                  layoutId='logs-branch-pill'
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                />
              )}
              <span className='relative z-10'>كل الفروع</span>
            </button>
            {branches.map((b) => {
              const active = branchId === b.id;
              return (
                <button
                  key={b.id}
                  type='button'
                  onClick={() => onBranchChange(b.id)}
                  className={cn(
                    'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                    active
                      ? 'text-white dark:text-[#141416]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId='logs-branch-pill'
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                    />
                  )}
                  <span className='relative z-10'>{b.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Date Controls + Refresh */}
      <div className='flex flex-wrap items-center gap-2'>
        <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
          {(
            [
              { id: 'today', label: 'اليوم', val: todayStr },
              { id: 'yesterday', label: 'أمس', val: yesterdayStr },
              { id: 'all', label: 'الكل', val: '' }
            ] as const
          ).map((opt) => {
            const active = dateShortcutValue === opt.id;
            return (
              <button
                key={opt.id}
                type='button'
                onClick={() => onDateChange(opt.val)}
                className={cn(
                  'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                  active
                    ? 'text-white dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {active && (
                  <motion.span
                    layoutId='logs-date-pill'
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                  />
                )}
                <span className='relative z-10'>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className='relative flex items-center'>
          <Calendar className='pointer-events-none absolute start-3 size-3.5 text-muted-foreground' />
          <input
            type='date'
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className='h-9 rounded-full border border-border bg-card ps-8 pe-3 font-mono text-xs font-bold text-foreground outline-none focus:border-foreground/40'
          />
        </div>

        <button
          type='button'
          onClick={onRefresh}
          disabled={isFetching}
          title='تحديث السجل'
          className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:opacity-60'
        >
          <RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} />
        </button>
      </div>
    </div>
  );
}
