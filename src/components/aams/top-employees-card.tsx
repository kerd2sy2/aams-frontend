'use client';

import React, { useMemo, useState } from 'react';
import { DashboardLink, setEmployeeOrdersIntent } from '@/components/aams/dashboard-link';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { Crown, Package, Route, Trophy } from 'lucide-react';
import { employeeApi, reportApi } from '@/lib/aams/services';
import type { Employee, WorkSessionDetail } from '@/types/aams';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CorbelCount } from '@/components/aams/corbel/corbel-sales-dashboard';
import { TopEmployeesCardsSkeleton } from '@/components/aams/dashboard-skeleton';
import { useLocale } from '@/components/layout/locale-provider';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';

type TimeRange = 'today' | 'week' | 'month' | 'prevMonth';

interface TopEmployee {
  employee_id: string;
  employee_name: string;
  personal_image?: string;
  total_orders: number;
  total_distance: number;
}

function shortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return parts.join(' ');
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

export function TopEmployeesCard({ className }: { className?: string } = {}) {
  const { locale, dir } = useLocale();
  const isAr = locale !== 'en';
  const [range, setRange] = useState<TimeRange>('month');

  const queryParams = useMemo(() => {
    const todayStr = getTodayRiyadh();
    const [yearStr, monthStr, dayStr] = todayStr.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const dayNum = Number(dayStr);
    const daysInMonth = new Date(year, month, 0).getDate();

    if (range === 'today') return { start_date: todayStr, end_date: todayStr, limit: 2000 };
    if (range === 'week') {
      // Calendar-month week blocks: 1-7, 8-14, 15-21, 22-28, 29-30/31 (never previous month)
      const weekIndex = Math.floor((dayNum - 1) / 7);
      const startDay = weekIndex * 7 + 1;
      const endDay = Math.min(startDay + 6, daysInMonth);
      return {
        start_date: `${yearStr}-${monthStr}-${String(startDay).padStart(2, '0')}`,
        end_date: `${yearStr}-${monthStr}-${String(endDay).padStart(2, '0')}`,
        limit: 5000
      };
    }
    if (range === 'prevMonth') {
      const prevDate = new Date(year, month - 2, 1);
      const pYear = prevDate.getFullYear();
      const pMonth = prevDate.getMonth() + 1;
      const pMonthStr = String(pMonth).padStart(2, '0');
      const pDays = new Date(pYear, pMonth, 0).getDate();
      return {
        start_date: `${pYear}-${pMonthStr}-01`,
        end_date: `${pYear}-${pMonthStr}-${String(pDays).padStart(2, '0')}`,
        limit: 5000
      };
    }
    return {
      start_date: `${yearStr}-${monthStr}-01`,
      end_date: `${yearStr}-${monthStr}-${String(daysInMonth).padStart(2, '0')}`,
      limit: 5000
    };
  }, [range]);

  const { data, isLoading } = useQuery({
    queryKey: ['top-employees-report', queryParams],
    queryFn: () => reportApi.getReports(queryParams),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false
  });

  // Fetch employees once to resolve real delegate personal_image avatars
  const { data: employeesRes } = useQuery({
    queryKey: ['employees-avatar-map'],
    queryFn: () => employeeApi.getAll({ page: 1, limit: 500 }),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  });

  const employeeImageMap = useMemo(() => {
    const map = new Map<string, string>();
    const list: Employee[] = Array.isArray(employeesRes?.data) ? employeesRes.data : [];
    list.forEach((emp) => {
      if (emp.id && emp.personal_image) {
        map.set(emp.id, emp.personal_image);
      }
    });
    return map;
  }, [employeesRes]);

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
      } else {
        map.set(id, {
          employee_id: id,
          employee_name: rep.employee_name || (isAr ? 'مندوب' : 'Delegate'),
          personal_image:
            employeeImageMap.get(id) ||
            (rep as any).personal_image ||
            (rep.employee as any)?.personal_image,
          total_orders: orders,
          total_distance: dist
        });
      }
    });
    return Array.from(map.values())
      .filter((e) => e.total_orders > 0)
      .sort((a, b) => b.total_orders - a.total_orders)
      .slice(0, 5);
  }, [data, isAr, employeeImageMap]);

  const maxOrders = Math.max(topEmployees[0]?.total_orders ?? 1, 1);

  const rangeTabs: { id: TimeRange; label: string }[] = [
    { id: 'today', label: isAr ? 'اليوم' : 'Today' },
    { id: 'week', label: isAr ? 'الأسبوع' : 'Week' },
    { id: 'month', label: isAr ? 'الشهر' : 'Month' },
    { id: 'prevMonth', label: isAr ? 'الشهر الماضي' : 'Last Month' }
  ];

  return (
    <section
      dir={dir}
      className={cn(
        'rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none',
        className
      )}
    >
      {/* Clean Header */}
      <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
        <div className='flex items-center gap-2.5'>
          <div className='flex size-9 items-center justify-center rounded-xl bg-[#fef3c7] text-[#212121] dark:bg-amber-500/20 dark:text-[#f5f5f5]'>
            <Trophy size={17} strokeWidth={2.2} />
          </div>
          <h2 className='text-[15px] font-extrabold text-foreground'>
            {isAr ? 'الأعلى إنجازاً' : 'Top Performers'}
          </h2>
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
                  'relative min-h-8 cursor-pointer rounded-full px-3.5 py-1 text-xs font-bold transition-colors active:scale-95',
                  active
                    ? 'text-white dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {active && (
                  <motion.span
                    layoutId='top-employees-range-pill'
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                  />
                )}
                <span className='relative z-10'>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5-Column Clean Animated Podium Cards */}
      {isLoading ? (
        <TopEmployeesCardsSkeleton />
      ) : topEmployees.length === 0 ? (
        <div className='flex min-h-[188px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/70 bg-muted/20 text-center text-xs font-semibold text-muted-foreground'>
          <Package size={26} className='opacity-40' />
          <span>{isAr ? 'لا توجد طلبات مسجلة في هذه الفترة' : 'No orders in this period'}</span>
        </div>
      ) : (
        <div className='grid min-h-[188px] grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5'>
          {topEmployees.map((emp, idx) => {
            const isFirst = idx === 0;
            const pct = Math.max(12, Math.round((emp.total_orders / maxOrders) * 100));
            const initials = emp.employee_name
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w.charAt(0))
              .join('');

            return (
              <motion.div
                key={emp.employee_id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
              >
                <DashboardLink
                  href='/dashboard/employee-orders'
                  onClick={() =>
                    setEmployeeOrdersIntent({
                      employeeId: emp.employee_id,
                      search: emp.employee_name
                    })
                  }
                  className={cn(
                    'group relative flex h-full flex-col justify-between gap-3 overflow-hidden rounded-2xl border p-4 transition-colors',
                    isFirst
                      ? 'border-[#ff8d4c]/50 bg-[#fff8f3] dark:border-[#ff8d4c]/30 dark:bg-[#e15200]/10'
                      : 'border-border/80 bg-muted/35 hover:bg-muted/60'
                  )}
                >
                  {/* Rank + Avatar */}
                  <div className='flex items-center justify-between gap-2'>
                    <Avatar className='size-11 shrink-0 ring-2 ring-background'>
                      {emp.personal_image ? (
                        <AvatarImage src={emp.personal_image} alt={emp.employee_name} />
                      ) : null}
                      <AvatarFallback className='bg-[#212121] text-xs font-extrabold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'>
                        {initials || 'م'}
                      </AvatarFallback>
                    </Avatar>

                    <span
                      style={
                        isFirst
                          ? {
                              backgroundImage: 'linear-gradient(135deg, #ff8d4c 0%, #e15200 100%)'
                            }
                          : undefined
                      }
                      className={cn(
                        'flex size-7 items-center justify-center rounded-full text-xs font-black',
                        isFirst
                          ? 'text-white shadow-xs'
                          : 'bg-background text-muted-foreground ring-1 ring-border'
                      )}
                    >
                      {isFirst ? <Crown size={14} /> : `#${idx + 1}`}
                    </span>
                  </div>

                  {/* Name & Orders Count */}
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-extrabold text-foreground'>
                      {shortName(emp.employee_name)}
                    </p>
                    <div className='mt-1 flex items-baseline gap-1'>
                      <span className='font-mono text-2xl font-black tracking-tight text-foreground'>
                        <CorbelCount value={emp.total_orders} duration={0.8} />
                      </span>
                      <span className='text-[11px] font-bold text-muted-foreground'>
                        {isAr ? 'طلب' : 'ord'}
                      </span>
                    </div>
                  </div>

                  {/* Animated Progress + KM */}
                  <div className='space-y-1.5'>
                    <div className='h-1.5 w-full overflow-hidden rounded-full bg-background/80'>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{
                          duration: 0.75,
                          delay: 0.1 + idx * 0.06,
                          ease: [0.22, 1, 0.36, 1]
                        }}
                        className='h-full rounded-full'
                        style={{
                          background: isFirst
                            ? 'linear-gradient(90deg, #ff8d4c, #e15200)'
                            : 'var(--foreground)'
                        }}
                      />
                    </div>
                    <div className='flex items-center gap-1 text-[11px] font-semibold text-muted-foreground'>
                      <Route className='size-3' />
                      <span className='font-mono tabular-nums'>
                        {Math.round(emp.total_distance).toLocaleString('en-US')}
                      </span>
                      <span>{isAr ? 'كم' : 'km'}</span>
                    </div>
                  </div>
                </DashboardLink>
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
}
