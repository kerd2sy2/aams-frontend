'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowUpLeft,
  CheckCircle2,
  Fuel,
  Gauge,
  Package,
  Route,
  Users
} from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { dashboardApi } from '@/lib/aams/services';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { useLocale } from '@/components/layout/locale-provider';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import type { DashboardResponse } from '@/types/aams';
import { TopEmployeesCard } from '@/components/aams/top-employees-card';
import {
  CORBEL_STYLE,
  CorbelCount,
  CorbelDonut,
  CorbelGauge,
  CorbelLensBarChart
} from '@/components/ui/corbel-sales-dashboard';

export function DashboardView() {
  const router = useRouter();
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';
  const [chartRange, setChartRange] = useState<'7d' | '14d' | 'month'>('14d');

  const { data: stats, isLoading } = useOfflineQuery<DashboardResponse>({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardApi.getStats(),
    staleTime: 5 * 1000,
    refetchInterval: 10 * 1000,
    cacheKey: 'dashboard_stats'
  });

  const totalEmployees = Number(stats?.total_employees ?? 0);
  const todayEmployees = Number(stats?.today_employees ?? 0);
  const workingEmployees = Number(stats?.working_employees ?? 0);
  const finishedEmployees = Number(stats?.finished_employees ?? 0);
  const todayOrders = Number(stats?.today_orders ?? 0);
  const todayDistance = Number(stats?.today_distance ?? 0);
  const todayFuelCost = Number(stats?.today_fuel_cost ?? 0);

  const ordersChartData = useMemo(() => {
    const todayStr = getTodayRiyadh();
    const raw = (stats?.orders_chart ?? []).filter((item) => {
      const d = String(item.date || '');
      if (!d) return false;
      return d <= todayStr || Number(item.value || 0) > 0;
    });
    const sliced =
      chartRange === '7d' ? raw.slice(-7) : chartRange === '14d' ? raw.slice(-14) : raw;
    return sliced.map((item) => {
      const d = String(item.date || '');
      const dayOnly = d.split('-')[2] ? String(Number(d.split('-')[2])) : d;
      return {
        label: dayOnly,
        fullLabel: d.replace(/^\d{4}-/, ''),
        value: Number(item.value || 0)
      };
    });
  }, [stats?.orders_chart, chartRange]);

  const totalChartOrders = useMemo(
    () => ordersChartData.reduce((acc, cur) => acc + cur.value, 0),
    [ordersChartData]
  );

  const fleetAttendanceScore = useMemo(() => {
    if (totalEmployees > 0) {
      return Math.min(100, Math.round((todayEmployees / totalEmployees) * 100));
    }
    return todayEmployees > 0 ? 100 : 0;
  }, [totalEmployees, todayEmployees]);

  const absentOrNotStarted = Math.max(0, totalEmployees - todayEmployees);

  // 6 Clean Mobile-App Style KPI Cards: #212121 icons on soft tinted icon boxes, pure #FFFFFF/#141416 cards
  const kpiCards = [
    {
      key: 'working',
      label: isAr ? 'يعمل الآن في الميدان' : 'Working Now',
      value: workingEmployees,
      unit: isAr ? 'مندوب' : '',
      sub: isAr ? 'وردية نشطة حالياً' : 'Active shifts live',
      icon: Activity,
      iconBg: 'bg-[#dcfce7] dark:bg-emerald-500/20',
      live: true,
      route: '/dashboard/employees/working'
    },
    {
      key: 'today',
      label: isAr ? 'مناديب اليوم' : "Today's Delegates",
      value: todayEmployees,
      unit: isAr ? 'مندوب' : '',
      sub:
        totalEmployees > 0
          ? isAr
            ? `من أصل ${totalEmployees} مسجل`
            : `of ${totalEmployees} total`
          : isAr
            ? 'إجمالي الحضور اليوم'
            : 'Total today',
      icon: Users,
      iconBg: 'bg-[#ffe2ce] dark:bg-[#e15200]/25',
      route: '/dashboard/employees/today'
    },
    {
      key: 'finished',
      label: isAr ? 'أنهى الوردية' : 'Finished Shift',
      value: finishedEmployees,
      unit: isAr ? 'مندوب' : '',
      sub: isAr ? 'أتموا عمل اليوم' : 'Completed today',
      icon: CheckCircle2,
      iconBg: 'bg-[#e0f2fe] dark:bg-sky-500/20',
      route: '/dashboard/employees/finished'
    },
    {
      key: 'orders',
      label: isAr ? 'طلبات اليوم' : "Today's Orders",
      value: todayOrders,
      unit: isAr ? 'طلب' : '',
      sub: isAr ? 'إجمالي الطلبات المسجلة' : 'Recorded orders today',
      icon: Package,
      iconBg: 'bg-[#fef3c7] dark:bg-amber-500/20',
      route: '/dashboard/employee-orders'
    },
    {
      key: 'distance',
      label: isAr ? 'المسافة المقطوعة' : 'Distance Traveled',
      value: todayDistance,
      unit: isAr ? 'كم' : 'km',
      format: (n: number) => (n % 1 === 0 ? Math.round(n).toLocaleString('en-US') : n.toFixed(1)),
      sub: isAr ? 'مجموع كيلومترات الأسطول' : 'Fleet total distance',
      icon: Route,
      iconBg: 'bg-[#f3e8ff] dark:bg-purple-500/20',
      route: '/dashboard/reports'
    },
    {
      key: 'fuel',
      label: isAr ? 'تكلفة البنزين' : 'Fuel Cost',
      value: Math.round(todayFuelCost),
      unit: isAr ? 'ر.س' : 'SAR',
      sub: isAr ? 'مصروفات الوقود اليوم' : "Today's fuel spend",
      icon: Fuel,
      iconBg: 'bg-[#ffedd5] dark:bg-orange-500/20',
      route: '/dashboard/fuel-logs'
    }
  ];

  return (
    <PageContainer>
      <style>{CORBEL_STYLE}</style>
      <div className='flex flex-1 flex-col gap-5 pb-8' dir={dir}>
        {/* 1. Clean 6 KPI Cards Grid (Exact Mobile App #212121 Icons + Colored Icon Boxes) */}
        <section
          aria-label={isAr ? 'ملخص اليوم' : 'Daily summary'}
          className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3'
        >
          {kpiCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.button
                key={card.key}
                type='button'
                onClick={() => router.push(card.route)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: i * 0.04 }}
                className='group flex items-center justify-between gap-4 rounded-[20px] border border-border bg-card p-4 text-start shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] transition-all hover:-translate-y-0.5 hover:border-[#212121]/25 hover:shadow-[0_12px_26px_-14px_rgba(33,33,33,0.16)] dark:shadow-none dark:hover:border-white/20 cursor-pointer'
              >
                <div className='flex min-w-0 items-center gap-3.5'>
                  <div
                    className={`relative flex size-12 shrink-0 items-center justify-center rounded-2xl text-[#212121] dark:text-[#f5f5f5] ${card.iconBg}`}
                  >
                    <Icon className='size-5' strokeWidth={2.1} />
                    {card.live && workingEmployees > 0 && (
                      <span className='absolute -top-0.5 -end-0.5 flex size-3'>
                        <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75' />
                        <span className='relative inline-flex size-3 rounded-full bg-emerald-500 ring-2 ring-card' />
                      </span>
                    )}
                  </div>

                  <div className='min-w-0'>
                    <p className='truncate text-xs font-bold text-muted-foreground'>{card.label}</p>
                    <div className='mt-1 flex items-baseline gap-1.5'>
                      <span className='text-2xl font-black tracking-tight text-foreground'>
                        <CorbelCount value={card.value} format={card.format} duration={0.9} />
                      </span>
                      {card.unit ? (
                        <span className='text-xs font-bold text-muted-foreground'>{card.unit}</span>
                      ) : null}
                    </div>
                    <p className='mt-0.5 truncate text-[11px] font-semibold text-muted-foreground/80'>
                      {card.sub}
                    </p>
                  </div>
                </div>

                <ArrowUpLeft className='size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground' />
              </motion.button>
            );
          })}
        </section>

        {/* 2. Fleet Attendance Gauge (4 cols) + Clean Orders Bar Chart (8 cols) */}
        <div
          className='cb grid grid-cols-1 gap-4 xl:grid-cols-12'
          style={
            {
              '--cb-text': 'var(--foreground)',
              '--cb-muted': 'var(--muted-foreground)',
              '--cb-faint': 'var(--muted-foreground)',
              '--cb-surface': 'var(--card)',
              '--cb-well': 'var(--muted)',
              '--cb-line': 'var(--border)',
              '--cb-line-2': 'var(--border)',
              '--cb-primary': '#212121',
              '--cb-primary-2': '#ff8d4c',
              '--cb-primary-ink': '#e15200',
              '--cb-c1': '#e15200',
              '--cb-c2': '#ff8d4c',
              '--cb-c3': '#10b981',
              '--cb-c4': '#e15200',
              '--cb-pill': '#212121',
              '--cb-on-pill': '#ffffff',
              '--cb-hatch': 'rgba(33,33,33,0.14)',
              '--cb-hatch-bg': 'rgba(33,33,33,0.04)',
              '--cb-sea': '#212121',
              '--cb-sea-soft': '#ffe2ce'
            } as React.CSSProperties
          }
        >
          {/* Attendance Gauge Card */}
          <section className='flex flex-col justify-between rounded-[20px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none xl:col-span-4'>
            <div className='mb-3 flex items-center gap-2.5'>
              <div className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                <Gauge className='size-4' strokeWidth={2.2} />
              </div>
              <div>
                <h2 className='text-[15px] font-extrabold text-foreground'>
                  {isAr ? 'نسبة حضور الأسطول اليوم' : 'Fleet Attendance Today'}
                </h2>
                <p className='text-[11px] font-semibold text-muted-foreground'>
                  {isAr
                    ? `من إجمالي ${totalEmployees || todayEmployees} مندوب مسجل`
                    : `Out of ${totalEmployees || todayEmployees} delegates`}
                </p>
              </div>
            </div>

            <CorbelGauge
              score={fleetAttendanceScore}
              subtitle={
                isAr
                  ? `حضر ${todayEmployees} من أصل ${totalEmployees || todayEmployees}`
                  : `${todayEmployees} of ${totalEmployees || todayEmployees}`
              }
            />

            <div className='mt-4 flex items-center justify-between border-t border-border/80 pt-3.5 text-xs'>
              <span className='font-semibold text-muted-foreground'>
                {isAr
                  ? `لم يبدأ اليوم: ${absentOrNotStarted} مندوب`
                  : `Not started: ${absentOrNotStarted}`}
              </span>
              <button
                type='button'
                onClick={() => router.push('/dashboard/daily-report')}
                className='inline-flex items-center gap-1 rounded-full bg-gradient-to-l from-[#ff8d4c] to-[#e15200] px-3 py-1.5 text-[11.5px] font-bold text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer'
              >
                <span>{isAr ? 'التقرير اليومي' : 'Daily Report'}</span>
                <ArrowUpLeft className='size-3.5' />
              </button>
            </div>
          </section>

          {/* Clean Orders Chart Card */}
          <section className='rounded-[20px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none xl:col-span-8'>
            <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
              <div className='flex items-center gap-2.5'>
                <div className='flex size-9 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
                  <Package className='size-4' strokeWidth={2.2} />
                </div>
                <div>
                  <h2 className='text-[15px] font-extrabold text-foreground'>
                    {isAr ? 'منحنى الطلبات اليومية' : 'Orders Trend'}
                  </h2>
                  <p className='text-xs font-semibold text-muted-foreground'>
                    {isLoading
                      ? isAr
                        ? 'جاري التحديث...'
                        : 'Loading...'
                      : isAr
                        ? `إجمالي الفترة: ${totalChartOrders.toLocaleString('en-US')} طلب`
                        : `Period total: ${totalChartOrders.toLocaleString('en-US')}`}
                  </p>
                </div>
              </div>

              <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
                {(
                  [
                    { id: '7d', label: isAr ? '7 أيام' : '7D' },
                    { id: '14d', label: isAr ? '14 يوماً' : '14D' },
                    { id: 'month', label: isAr ? 'الشهر' : 'Month' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type='button'
                    onClick={() => setChartRange(opt.id)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                      chartRange === opt.id
                        ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <CorbelLensBarChart
              data={ordersChartData}
              unitLabel={isAr ? 'طلب' : 'orders'}
              avgLabel={isAr ? 'المتوسط' : 'Avg'}
            />
          </section>
        </div>

        {/* 3. Fleet Status Donut (5 cols) + Top 5 Delegates (7 cols) */}
        <div
          className='cb grid grid-cols-1 gap-4 xl:grid-cols-12'
          style={
            {
              '--cb-text': 'var(--foreground)',
              '--cb-muted': 'var(--muted-foreground)',
              '--cb-faint': 'var(--muted-foreground)',
              '--cb-well': 'var(--muted)',
              '--cb-c1': '#10b981',
              '--cb-c2': '#212121',
              '--cb-c3': '#e15200'
            } as React.CSSProperties
          }
        >
          <section className='rounded-[20px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none xl:col-span-5'>
            <div className='mb-4 flex items-center gap-2.5'>
              <div className='flex size-9 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                <Users className='size-4' strokeWidth={2.2} />
              </div>
              <div>
                <h2 className='text-[15px] font-extrabold text-foreground'>
                  {isAr ? 'توزيع الأسطول اليوم' : 'Fleet Status Today'}
                </h2>
                <p className='text-[11px] font-semibold text-muted-foreground'>
                  {isAr ? 'الحالة التشغيلية لكل مناديب الفرع' : 'Operational status breakdown'}
                </p>
              </div>
            </div>
            <CorbelDonut
              total={totalEmployees || todayEmployees}
              totalLabel={isAr ? 'إجمالي المناديب المسجلين' : 'Total registered delegates'}
              parts={[
                { label: isAr ? 'يعمل الآن في الميدان' : 'Working Now', value: workingEmployees },
                { label: isAr ? 'أنهى الوردية' : 'Finished Shift', value: finishedEmployees },
                { label: isAr ? 'لم يبدأ اليوم' : 'Not Started', value: absentOrNotStarted }
              ]}
            />
          </section>

          <div className='xl:col-span-7'>
            <TopEmployeesCard />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
