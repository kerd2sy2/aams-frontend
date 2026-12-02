'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { ArrowUpLeft, Crown, Package, Trophy } from 'lucide-react';
import { reportApi } from '@/lib/aams/services';
import type { WorkSessionDetail } from '@/types/aams';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useLocale } from '@/components/layout/locale-provider';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';

type TimeRange = 'today' | 'week' | 'month' | 'all';

interface TopEmployee {
  employee_id: string;
  employee_name: string;
  personal_image?: string;
  total_orders: number;
  total_distance: number;
  sessions_count: number;
}

const RANK_STYLE = [
  'bg-amber-400/20 text-amber-700 dark:text-amber-300 ring-1 ring-amber-400/40',
  'bg-slate-400/20 text-slate-700 dark:text-slate-300 ring-1 ring-slate-400/40',
  'bg-orange-400/20 text-orange-700 dark:text-orange-300 ring-1 ring-orange-400/40'
];

export function TopEmployeesCard({ className }: { className?: string } = {}) {
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';
  const [range, setRange] = useState<TimeRange>('month');

  const queryParams = useMemo(() => {
    const todayStr = getTodayRiyadh();
    const [yearStr, monthStr, dayStr] = todayStr.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const dayNum = Number(dayStr);

    if (range === 'today') return { start_date: todayStr, end_date: todayStr, limit: 2000 };
    if (range === 'week') {
      const d = new Date(year, month - 1, dayNum);
      const diffToSaturday = (d.getDay() + 1) % 7;
      d.setDate(d.getDate() - diffToSaturday);
      const startStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return { start_date: startStr, end_date: todayStr, limit: 5000 };
    }
    if (range === 'month') {
      return { start_date: `${yearStr}-${monthStr}-01`, end_date: todayStr, limit: 5000 };
    }
    return { limit: 10000 };
  }, [range]);

  const { data, isLoading } = useQuery({
    queryKey: ['top-employees-report', queryParams],
    queryFn: () => reportApi.getReports(queryParams),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false
  });

  const topEmployees = useMemo(() => {
    if (!data?.data || !Array.isArray(data.data)) return [];
    const map = new Map<string, TopEmployee>();
    data.data.forEach((rep: WorkSessionDetail) => {
      const id = rep.employee_id;
      if (!id) return;
      const existing = map.get(id);
      const orders = Number(rep.orders_count || 0);
      const dist = Number(rep.distance || 0);
      if (existing) {
        existing.total_orders += orders;
        existing.total_distance += dist;
        existing.sessions_count += 1;
      } else {
        map.set(id, {
          employee_id: id,
          employee_name: rep.employee_name || (isAr ? 'مندوب' : 'Delegate'),
          personal_image: (rep as any).personal_image || (rep.employee as any)?.personal_image,
          total_orders: orders,
          total_distance: dist,
          sessions_count: 1
        });
      }
    });
    return Array.from(map.values())
      .filter((e) => e.total_orders > 0)
      .sort((a, b) => b.total_orders - a.total_orders)
      .slice(0, 5);
  }, [data, isAr]);

  const maxOrders = Math.max(topEmployees[0]?.total_orders ?? 1, 1);

  const rangeTabs: { id: TimeRange; label: string }[] = [
    { id: 'today', label: isAr ? 'اليوم' : 'Today' },
    { id: 'week', label: isAr ? 'الأسبوع' : 'Week' },
    { id: 'month', label: isAr ? 'الشهر' : 'Month' },
    { id: 'all', label: isAr ? 'الكل' : 'All' }
  ];

  return (
    <section
      dir={dir}
      className={cn('cb-pane flex h-full flex-col justify-between p-5', className)}
    >
      {/* Header + Segmented Pill Filter */}
      <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
        <div className='flex items-center gap-2.5'>
          <div className='flex size-9 items-center justify-center rounded-xl bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]'>
            <Trophy size={17} />
          </div>
          <div>
            <h2 className='text-[15px] font-extrabold'>
              {isAr ? 'أكثر 5 مناديب إنجازاً' : 'Top 5 Delegates'}
            </h2>
            <p className='cb-faint text-xs font-semibold'>
              {isAr ? 'الأعلى إنتاجية في توصيل الطلبات' : 'Highest delivery productivity'}
            </p>
          </div>
        </div>

        <div className='inline-flex items-center gap-0.5 rounded-full bg-[var(--cb-well)] p-1'>
          {rangeTabs.map((tab) => {
            const active = range === tab.id;
            return (
              <button
                key={tab.id}
                type='button'
                onClick={() => setRange(tab.id)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer',
                  active
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-xs'
                    : 'cb-muted hover:text-[var(--cb-text)]'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Leaderboard List */}
      <div className='flex flex-1 flex-col gap-2.5'>
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className='h-14 animate-pulse rounded-2xl bg-[var(--cb-well)]' />
          ))
        ) : topEmployees.length === 0 ? (
          <div className='cb-muted flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center text-xs font-semibold'>
            <Package size={24} className='opacity-40' />
            <span>{isAr ? 'لا توجد طلبات مسجلة في هذه الفترة' : 'No orders in this period'}</span>
          </div>
        ) : (
          topEmployees.map((emp, idx) => {
            const pct = Math.max(8, Math.round((emp.total_orders / maxOrders) * 100));
            const initials = emp.employee_name
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w.charAt(0))
              .join('');
            return (
              <Link
                key={emp.employee_id}
                href={`/dashboard/employees/${emp.employee_id}`}
                className='group flex items-center gap-3 rounded-2xl bg-[var(--cb-surface-2)] px-3.5 py-2.5 ring-1 ring-[var(--cb-line)] transition-all hover:bg-[var(--cb-glass-3)] hover:ring-[var(--cb-line-2)]'
              >
                {/* Rank Badge */}
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold',
                    idx < 3 ? RANK_STYLE[idx] : 'bg-[var(--cb-well)] cb-muted'
                  )}
                >
                  {idx === 0 ? <Crown size={14} /> : idx + 1}
                </span>

                {/* Avatar */}
                <Avatar className='size-9 shrink-0 ring-1 ring-[var(--cb-line)]'>
                  {emp.personal_image ? (
                    <AvatarImage src={emp.personal_image} alt={emp.employee_name} />
                  ) : null}
                  <AvatarFallback className='bg-[var(--cb-well)] text-xs font-bold'>
                    {initials || 'م'}
                  </AvatarFallback>
                </Avatar>

                {/* Name + Proportional Bar */}
                <div className='min-w-0 flex-1'>
                  <div className='flex items-center justify-between gap-2'>
                    <span className='truncate text-sm font-bold group-hover:text-[var(--cb-primary-ink)]'>
                      {emp.employee_name}
                    </span>
                    <span className='shrink-0 text-sm font-extrabold' dir='ltr'>
                      {emp.total_orders.toLocaleString('en-US')}{' '}
                      <span className='cb-faint text-[11px] font-semibold'>
                        {isAr ? 'طلب' : 'ord'}
                      </span>
                    </span>
                  </div>
                  <div className='mt-1.5 flex items-center gap-2'>
                    <div className='h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--cb-well)]'>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.7, delay: idx * 0.06 }}
                        className='h-full rounded-full'
                        style={{
                          background:
                            idx === 0 ? 'linear-gradient(90deg, #ff8d4c, #e15200)' : 'var(--cb-c1)'
                        }}
                      />
                    </div>
                    <span className='cb-faint shrink-0 text-[10.5px] font-semibold'>
                      {Math.round(emp.total_distance).toLocaleString('en-US')} {isAr ? 'كم' : 'km'}
                    </span>
                  </div>
                </div>

                <ArrowUpLeft
                  size={15}
                  className='cb-faint shrink-0 opacity-0 transition-opacity group-hover:opacity-100'
                />
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}
