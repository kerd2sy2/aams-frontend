'use client';

import { motion } from 'motion/react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { CorbelCount } from '@/components/aams/corbel/corbel-sales-dashboard';
import type { CustodyReceiptItem } from '@/components/aams/custody-receipt-gallery';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { Branch, CustodyDay } from '@/types/aams';
import { Calendar, History, Image as ImageIcon, Plus, Receipt, Wallet } from 'lucide-react';
import { money } from './custody-constants';

interface CustodyHeroCardProps {
  todayStr: string;
  isSuperAdmin: boolean;
  branches: Branch[];
  branchId: string | null;
  onSelectBranch: (id: string) => void;
  isLoading: boolean;
  days: CustodyDay[];
  todayDay: CustodyDay | null;
  activeDay: CustodyDay | null;
  carriedBalance: number;
  spentPct: number;
  onSelectDay: (date: string) => void;
  onOpenDaySheet: () => void;
  onOpenExtraSheet: () => void;
  onOpenExpenseSheet: () => void;
  onOpenLedgerImage: (item: CustodyReceiptItem) => void;
}

export function CustodyHeroCard({
  todayStr,
  isSuperAdmin,
  branches,
  branchId,
  onSelectBranch,
  isLoading,
  days,
  todayDay,
  activeDay,
  carriedBalance,
  spentPct,
  onSelectDay,
  onOpenDaySheet,
  onOpenExtraSheet,
  onOpenExpenseSheet,
  onOpenLedgerImage
}: CustodyHeroCardProps) {
  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={cn(CARD_SURFACE, 'overflow-hidden border-0')}
      >
        <div className='relative overflow-hidden bg-gradient-to-br from-[#ff7a29] via-[#e15200] to-[#b53d00] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-6 sm:pb-7'>
          <div
            className='pointer-events-none absolute inset-0 opacity-[0.1]'
            style={{
              backgroundImage:
                'radial-gradient(circle at 15% 20%, #ffffff 1px, transparent 1px), radial-gradient(circle at 85% 75%, #ffffff 1px, transparent 1px)',
              backgroundSize: '28px 28px'
            }}
          />

          <div className='relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-wrap items-center gap-2.5'>
              <div className='flex size-9 items-center justify-center rounded-xl bg-white/15'>
                <Wallet className='size-4 text-white' strokeWidth={2.2} />
              </div>
              <h1 className='text-base font-black text-white sm:text-lg'>العهد المالية</h1>

              {isSuperAdmin && branches.length > 0 && (
                <div className='inline-flex items-center gap-0.5 rounded-full bg-black/15 p-1'>
                  {branches.map((b) => {
                    const active = branchId === b.id;
                    return (
                      <button
                        key={b.id}
                        type='button'
                        onClick={() => onSelectBranch(b.id)}
                        className={cn(
                          'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                          active ? 'text-[#c94700]' : 'text-white/85 hover:text-white'
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId='custody-branch-pill'
                            transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                            className='absolute inset-0 rounded-full bg-white'
                          />
                        )}
                        <span className='relative z-10'>{b.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              {activeDay?.ledger_image_url && (
                <button
                  type='button'
                  onClick={() =>
                    onOpenLedgerImage({
                      id: `ledger-${activeDay.id}`,
                      src: activeDay.ledger_image_url!,
                      title: `صورة دفتر العهدة — ${activeDay.date}`,
                      amount: Number(activeDay.closing_balance || 0),
                      isPositive: true,
                      categoryLabel: 'دفتر العهدة'
                    })
                  }
                  className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/25'
                >
                  <ImageIcon className='size-3.5' />
                  <span>صورة الدفتر</span>
                </button>
              )}

              <DashboardLink
                href='/dashboard/custody/logs'
                className='inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/25'
              >
                <History className='size-3.5' />
                <span>سجل الحركة</span>
              </DashboardLink>

              {!todayDay ? (
                <button
                  type='button'
                  onClick={onOpenDaySheet}
                  className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#c94700] transition-colors hover:bg-white/90'
                >
                  <Plus className='size-3.5' />
                  <span>فتح عهدة اليوم</span>
                </button>
              ) : (
                <>
                  <button
                    type='button'
                    onClick={onOpenExtraSheet}
                    className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/25'
                  >
                    <Plus className='size-3.5' />
                    <span>عهدة إضافية</span>
                  </button>
                  <button
                    type='button'
                    onClick={onOpenExpenseSheet}
                    className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#c94700] transition-colors hover:bg-white/90'
                  >
                    <Receipt className='size-3.5' />
                    <span>إضافة مصروف</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className='relative z-10 grid grid-cols-2 gap-4 sm:grid-cols-4'>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className='h-14 animate-pulse rounded-2xl bg-white/15' />
              ))}
            </div>
          ) : activeDay ? (
            <div className='relative z-10 flex flex-col gap-5'>
              <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
                <div>
                  <span className='block text-xs font-semibold text-white/80'>
                    الرصيد المتبقي ({activeDay.date === todayStr ? 'اليوم' : activeDay.date})
                  </span>
                  <div className='mt-1 flex items-baseline gap-2'>
                    <span className='font-mono text-3xl font-black tracking-tight tabular-nums text-white sm:text-4xl'>
                      <CorbelCount value={Math.round(activeDay.closing_balance)} duration={0.55} />
                    </span>
                    <span className='text-sm font-bold text-white/80'>ر.س</span>
                  </div>
                </div>

                <div className='w-full max-w-xs space-y-1.5'>
                  <div className='flex items-center justify-between text-[11px] font-bold text-white/85'>
                    <span>نسبة الصرف من المتاح</span>
                    <span className='font-mono'>{spentPct}%</span>
                  </div>
                  <div className='h-2 w-full overflow-hidden rounded-full bg-black/20'>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${spentPct}%` }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      className='h-full rounded-full bg-white'
                    />
                  </div>
                </div>
              </div>

              <div className='grid grid-cols-3 gap-3 border-t border-white/20 pt-4'>
                <div>
                  <span className='block text-[11px] font-semibold text-white/75'>باقي أمس</span>
                  <span className='font-mono text-base font-extrabold tabular-nums text-white sm:text-lg'>
                    {money(activeDay.opening_balance)}{' '}
                    <span className='font-sans text-[11px] font-medium text-white/75'>ر.س</span>
                  </span>
                </div>
                <div>
                  <span className='block text-[11px] font-semibold text-white/75'>عهدة اليوم</span>
                  <span className='font-mono text-base font-extrabold tabular-nums text-white sm:text-lg'>
                    +{money(activeDay.added_amount)}{' '}
                    <span className='font-sans text-[11px] font-medium text-white/75'>ر.س</span>
                  </span>
                </div>
                <div>
                  <span className='block text-[11px] font-semibold text-white/75'>
                    إجمالي المصاريف
                  </span>
                  <span className='font-mono text-base font-extrabold tabular-nums text-white sm:text-lg'>
                    -{money(activeDay.total_expenses)}{' '}
                    <span className='font-sans text-[11px] font-medium text-white/75'>ر.س</span>
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className='relative z-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-black/15 p-4'>
              <div>
                <p className='text-sm font-extrabold text-white'>لم يتم فتح عهدة اليوم بعد</p>
                <p className='mt-0.5 text-xs text-white/80'>
                  {todayStr} · الباقي المرحّل من أمس:{' '}
                  <strong className='font-mono'>{money(carriedBalance)} ر.س</strong>
                </p>
              </div>
              <button
                type='button'
                onClick={onOpenDaySheet}
                className='inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-white px-5 text-xs font-extrabold text-[#c94700] hover:bg-white/90'
              >
                <Plus className='size-4' />
                <span>فتح عهدة اليوم</span>
              </button>
            </div>
          )}
        </div>
      </motion.section>

      {days.length > 0 && (
        <div className='flex items-center gap-2 overflow-x-auto pb-1'>
          <Calendar className='size-4 shrink-0 text-muted-foreground' />
          <div className='inline-flex items-center gap-1 rounded-full bg-muted p-1'>
            {days.slice(0, 12).map((d) => {
              const active = activeDay?.id === d.id;
              const label = d.date === todayStr ? `اليوم (${d.date.slice(5)})` : d.date.slice(5);
              return (
                <button
                  key={d.id}
                  type='button'
                  onClick={() => onSelectDay(d.date)}
                  className={cn(
                    'relative min-h-8 shrink-0 cursor-pointer rounded-full px-3.5 py-1 font-mono text-xs font-bold transition-colors',
                    active
                      ? 'text-white dark:text-[#141416]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId='custody-day-pill'
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                    />
                  )}
                  <span className='relative z-10'>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
