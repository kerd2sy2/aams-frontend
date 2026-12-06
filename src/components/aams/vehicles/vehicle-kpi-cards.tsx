'use client';

import { motion } from 'motion/react';
import { Bike, CheckCircle2, Droplet, Gauge } from 'lucide-react';
import { CorbelCount } from '@/components/aams/corbel/corbel-sales-dashboard';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { StatusFilter, VehicleKpiStats } from './types';

interface VehicleKpiCardsProps {
  kpiStats: VehicleKpiStats;
  statusFilter: StatusFilter;
  onSelectStatus: (status: StatusFilter) => void;
}

export function VehicleKpiCards({ kpiStats, statusFilter, onSelectStatus }: VehicleKpiCardsProps) {
  return (
    <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
      <motion.button
        type='button'
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={() => onSelectStatus('all')}
        className={cn(
          CARD_SURFACE,
          'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25',
          statusFilter === 'all' && 'border-foreground/35'
        )}
      >
        <div>
          <span className='block text-xs font-bold text-muted-foreground'>إجمالي الأسطول</span>
          <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-foreground'>
            <CorbelCount value={kpiStats.total} duration={0.4} />
          </span>
        </div>
        <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
          <Bike className='size-4' strokeWidth={2.2} />
        </div>
      </motion.button>

      <motion.button
        type='button'
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
        onClick={() => onSelectStatus('IN_USE')}
        className={cn(
          CARD_SURFACE,
          'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25',
          statusFilter === 'IN_USE' && 'border-sky-500/60'
        )}
      >
        <div>
          <span className='block text-xs font-bold text-muted-foreground'>في الميدان</span>
          <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-sky-600 dark:text-sky-400'>
            <CorbelCount value={kpiStats.inField} duration={0.4} />
          </span>
        </div>
        <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
          <Gauge className='size-4' strokeWidth={2.2} />
        </div>
      </motion.button>

      <motion.button
        type='button'
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        onClick={() => onSelectStatus('AVAILABLE')}
        className={cn(
          CARD_SURFACE,
          'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25',
          statusFilter === 'AVAILABLE' && 'border-emerald-500/60'
        )}
      >
        <div>
          <span className='block text-xs font-bold text-muted-foreground'>متاح للاستخدام</span>
          <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-emerald-600 dark:text-emerald-400'>
            <CorbelCount value={kpiStats.available} duration={0.4} />
          </span>
        </div>
        <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
          <CheckCircle2 className='size-4' strokeWidth={2.2} />
        </div>
      </motion.button>

      <motion.button
        type='button'
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        onClick={() => onSelectStatus('NEEDS_OIL')}
        className={cn(
          CARD_SURFACE,
          'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25',
          statusFilter === 'NEEDS_OIL' && 'border-rose-500/60'
        )}
      >
        <div>
          <span className='block text-xs font-bold text-muted-foreground'>يحتاج غيار زيت</span>
          <span
            className={cn(
              'mt-1 block font-mono text-2xl font-black tabular-nums',
              kpiStats.needsOil > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'
            )}
          >
            <CorbelCount value={kpiStats.needsOil} duration={0.4} />
          </span>
        </div>
        <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe4e6] text-[#212121] dark:bg-rose-500/20 dark:text-[#f5f5f5]'>
          <Droplet className='size-4' strokeWidth={2.2} />
        </div>
      </motion.button>
    </div>
  );
}
