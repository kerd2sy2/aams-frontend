'use client';

import React, { type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * Reusable Corbel Page Kit for unifying all 50 active AAMS dashboard pages
 * with calm executive glass styling and surgical AAMS orange accents.
 */

export function CorbelPageHeader({
  title,
  subtitle,
  badge,
  actions,
  className
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={cn(
        'flex flex-col gap-3 rounded-[20px] border border-border/80 bg-card px-4 py-3.5 shadow-[0_6px_20px_-14px_rgba(33,33,33,0.12)] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 sm:py-4',
        className
      )}
    >
      <div className='min-w-0'>
        <div className='flex flex-wrap items-center gap-2'>
          <h1 className='text-lg font-extrabold tracking-tight text-foreground sm:text-2xl'>{title}</h1>
          {badge}
        </div>
        {subtitle ? (
          <p className='mt-0.5 text-xs font-medium text-muted-foreground'>{subtitle}</p>
        ) : null}
      </div>
      {actions ? (
        <div className='flex w-full flex-wrap items-center gap-2 sm:w-auto [&>button]:min-h-10 sm:[&>button]:min-h-9'>
          {actions}
        </div>
      ) : null}
    </motion.div>
  );
}

export interface CorbelStatItem {
  label: string;
  value: string | number;
  sub?: string;
  icon?: ReactNode;
  tone?: 'neutral' | 'orange' | 'emerald' | 'amber' | 'sky';
}

const TONE_RING: Record<NonNullable<CorbelStatItem['tone']>, string> = {
  neutral: 'bg-card/85 border-border/80',
  orange: 'bg-[#fff3ea]/90 border-[#ff8d4c]/35 dark:bg-[#e15200]/12 dark:border-[#ff8d4c]/25',
  emerald:
    'bg-emerald-50/85 border-emerald-200/80 dark:bg-emerald-500/10 dark:border-emerald-500/25',
  amber: 'bg-amber-50/85 border-amber-200/80 dark:bg-amber-500/10 dark:border-amber-500/25',
  sky: 'bg-sky-50/85 border-sky-200/80 dark:bg-sky-500/10 dark:border-sky-500/25'
};

export function CorbelStatStrip({
  items,
  className
}: {
  items: CorbelStatItem[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3.5 lg:grid-cols-4',
        items.length === 3 && 'lg:grid-cols-3',
        className
      )}
    >
      {items.map((item, i) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: i * 0.05 }}
          className={cn(
            'rounded-[22px] border p-4 shadow-[0_12px_28px_-22px_rgba(20,32,42,0.18)] backdrop-blur-md transition-transform hover:-translate-y-0.5',
            TONE_RING[item.tone || 'neutral']
          )}
        >
          <div className='flex items-center justify-between gap-2'>
            <span className='text-xs font-bold text-muted-foreground'>{item.label}</span>
            {item.icon ? <span className='text-muted-foreground'>{item.icon}</span> : null}
          </div>
          <div className='mt-2 text-2xl font-black tracking-tight'>
            {typeof item.value === 'number' ? item.value.toLocaleString('en-US') : item.value}
          </div>
          {item.sub ? (
            <p className='mt-1 truncate text-[11.5px] font-semibold text-muted-foreground'>
              {item.sub}
            </p>
          ) : null}
        </motion.div>
      ))}
    </div>
  );
}

export function CorbelFilterBar({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-2.5 rounded-[20px] border border-border/80 bg-card p-3 shadow-2xs',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CorbelDataCard({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_8px_24px_-16px_rgba(33,33,33,0.14)]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function ResponsiveTableContainer({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'w-full overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CorbelEmptyState({
  icon,
  title,
  description,
  action
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className='flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center'>
      {icon ? (
        <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground'>
          {icon}
        </div>
      ) : null}
      <h3 className='text-sm font-extrabold'>{title}</h3>
      {description ? (
        <p className='max-w-sm text-xs font-medium text-muted-foreground'>{description}</p>
      ) : null}
      {action ? <div className='mt-2'>{action}</div> : null}
    </div>
  );
}
