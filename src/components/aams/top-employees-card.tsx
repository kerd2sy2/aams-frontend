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
      className={cn(
        'flex h-full flex-col justify-between rounded-[20px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none',
        className
      )}
    >
      {/* Header + Segmented Pill Filter */}
      <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
        <div className='flex items-center gap-2.5'>
          <div className='flex size-9 items-center justify-center rounded-xl bg-[#fef3c7] text-[#212121] dark:bg-amber-500/20 dark:text-[#f5f5f5]'>
            <Trophy size={17} strokeWidth={2.2} />
          </div>
          <div>
            <h2 className='text-[15px] font-extrabold text-foreground'>
              {isAr ? 'أكثر 5 مناديب إنجازاً' : 'Top 5 Delegates'}
            </h2>
            <p className='text-[11px] font-semibold text-muted-foreground'>
              {isAr ? 'الأعلى إنتاجية في توصيل الطلبات' : 'Highest delivery productivity'}
            </p>
          </div>
        </div>

        <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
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
                    ? 'bg-[#212121] text-white shadow-xs dark:bg-[#f5f5f5] dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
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
          <div className='flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center text-xs font-semibold text-muted-foreground'>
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
                className='group flex items-center gap-3 rounded-2xl border border-border/70 bg-muted/40 px-3.5 py-2.5 transition-all hover:border-[#212121]/20 hover:bg-muted/80 dark:hover:border-white/20'
              >
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold',
                    idx < 3 ? RANK_STYLE[idx] : 'bg-muted text-muted-foreground'
                  )}
                >
                  {idx === 0 ? <Crown size={14} /> : idx + 1}
                </span>

                <Avatar className='size-9 shrink-0 ring-1 ring-border'>
                  {emp.personal_image ? (
                    <AvatarImage src={emp.personal_image} alt={emp.employee_name} />
                  ) : null}
                  <AvatarFallback className='bg-muted text-xs font-bold text-foreground'>
                    {initials || 'م'}
                  </AvatarFallback>
                </Avatar>

                <div className='min-w-0 flex-1'>
                  <div className='flex items-center justify-between gap-2'>
                    <span className='truncate text-sm font-bold text-foreground'>
                      {emp.employee_name}
                    </span>
                    <span className='shrink-0 text-sm font-extrabold text-foreground' dir='ltr'>
                      {emp.total_orders.toLocaleString('en-US')}{' '}
                      <span className='text-[11px] font-semibold text-muted-foreground'>
                        {isAr ? 'طلب' : 'ord'}
                      </span>
                    </span>
                  </div>
                  <div className='mt-1.5 flex items-center gap-2'>
                    <div className='h-1.5 flex-1 overflow-hidden rounded-full bg-muted'>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.7, delay: idx * 0.06 }}
                        className='h-full rounded-full'
                        style={{
                          background:
                            idx === 0 ? 'linear-gradient(90deg, #ff8d4c, #e15200)' : '#212121'
                        }}
                      />
                    </div>
                    <span className='shrink-0 text-[10.5px] font-semibold text-muted-foreground'>
                      {Math.round(emp.total_distance).toLocaleString('en-US')} {isAr ? 'كم' : 'km'}
                    </span>
                  </div>
                </div>

                <ArrowUpLeft
                  size={15}
                  className='shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100'
                />
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}
