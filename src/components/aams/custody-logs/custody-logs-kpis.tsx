'use client';

import React from 'react';
import { motion } from 'motion/react';
import { Image as ImageIcon, Receipt, Wallet } from 'lucide-react';
import { CorbelCount } from '@/components/aams/corbel/corbel-sales-dashboard';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';

interface CustodyLogsKpisProps {
  totalAddedCustody: number;
  netExpenses: number;
  totalRecords: number;
  receiptsCount: number;
}

export function CustodyLogsKpis({
  totalAddedCustody,
  netExpenses,
  totalRecords,
  receiptsCount
}: CustodyLogsKpisProps) {
  return (
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={cn(CARD_SURFACE, 'flex items-center justify-between p-5')}
      >
        <div>
          <span className='block text-xs font-bold text-muted-foreground'>العهدة المضافة</span>
          <div className='mt-1.5 flex items-baseline gap-1.5'>
            <span className='font-mono text-2xl font-black tabular-nums text-emerald-600 dark:text-emerald-400'>
              +<CorbelCount value={Math.round(totalAddedCustody)} duration={0.45} />
            </span>
            <span className='text-xs font-bold text-muted-foreground'>ر.س</span>
          </div>
        </div>
        <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
          <Wallet className='size-4' strokeWidth={2.2} />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
        className={cn(CARD_SURFACE, 'flex items-center justify-between p-5')}
      >
        <div>
          <span className='block text-xs font-bold text-muted-foreground'>صافي المصاريف</span>
          <div className='mt-1.5 flex items-baseline gap-1.5'>
            <span className='font-mono text-2xl font-black tabular-nums text-foreground'>
              <CorbelCount value={Math.round(netExpenses)} duration={0.45} />
            </span>
            <span className='text-xs font-bold text-muted-foreground'>ر.س</span>
          </div>
        </div>
        <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
          <Receipt className='size-4' strokeWidth={2.2} />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className={cn(CARD_SURFACE, 'flex items-center justify-between p-5')}
      >
        <div>
          <span className='block text-xs font-bold text-muted-foreground'>الحركات والفواتير</span>
          <div className='mt-1.5 flex items-baseline gap-2'>
            <span className='font-mono text-2xl font-black tabular-nums text-foreground'>
              <CorbelCount value={totalRecords} duration={0.45} />
            </span>
            <span className='text-xs font-bold text-muted-foreground'>
              إجمالي · {receiptsCount} فاتورة بالصفحة
            </span>
          </div>
        </div>
        <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
          <ImageIcon className='size-4' strokeWidth={2.2} />
        </div>
      </motion.div>
    </div>
  );
}
