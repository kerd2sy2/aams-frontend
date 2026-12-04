'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Fuel, Gauge, Package, Route, Users } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { dashboardApi, reportApi } from '@/lib/aams/services';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { useLocale } from '@/components/layout/locale-provider';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import type { DashboardResponse, WorkSessionDetail } from '@/types/aams';
import { TopEmployeesCard } from '@/components/aams/top-employees-card';
import {
  DailyPerformanceChartSkeleton,
  DashboardSkeleton
} from '@/components/aams/dashboard-skeleton';
import {
  CORBEL_STYLE,
  CorbelCount,
  CorbelDonut,
  CorbelGauge,
  CorbelLensBarChart
} from '@/components/ui/corbel-sales-dashboard';

export function DashboardView() {
  const { locale, dir } = useLocale();
  const isAr = locale !== 'en';
  const [chartRange, setChartRange] = useState<'week' | 'twoWeeks' | 'month' | 'prevMonth'>('month');
  const [focusedSeries, setFocusedSeries] = useState<'all' | 'orders' | 'distance' | 'fuel'>('all');
  const [statHoverIdx, setStatHoverIdx] = useState<number | null>(null);

  const { data: stats, isLoading } = useOfflineQuery<DashboardResponse>({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardApi.getStats(),
    staleTime: 5 * 1000,
    refetchInterval: 10 * 1000,
    cacheKey: 'dashboard_stats'
  });

  // Compute previous month boundaries once
  const prevMonthMeta = useMemo(() => {
    const todayStr = getTodayRiyadh();
    const [yStr, mStr] = todayStr.split('-');
    const prevDate = new Date(Number(yStr), Number(mStr) - 2, 1);
    const pYear = prevDate.getFullYear();
    const pMonth = prevDate.getMonth() + 1;
    const pMonthStr = String(pMonth).padStart(2, '0');
    const pDays = new Date(pYear, pMonth, 0).getDate();
    return {
      yearStr: String(pYear),
      monthStr: pMonthStr,
      daysInMonth: pDays,
      startDate: `${pYear}-${pMonthStr}-01`,
      endDate: `${pYear}-${pMonthStr}-${String(pDays).padStart(2, '0')}`
    };
  }, []);

  // Only fetch previous month's sessions when the user selects "الشهر الماضي"
  const { data: prevMonthRes, isLoading: isLoadingPrevMonth } = useQuery({
    queryKey: ['dashboard-prev-month-chart', prevMonthMeta.startDate, prevMonthMeta.endDate],
    queryFn: () =>
      reportApi.getReports({
        start_date: prevMonthMeta.startDate,
        end_date: prevMonthMeta.endDate,
        limit: 10000
      }),
    enabled: chartRange === 'prevMonth',
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  });

  const totalEmployees = Number(stats?.total_employees ?? 0);
  const todayEmployees = Number(stats?.today_employees ?? 0);
  const workingEmployees = Number(stats?.working_employees ?? 0);
  const finishedEmployees = Number(stats?.finished_employees ?? 0);
  const sickEmployees = Number(stats?.sick_employees ?? 0);

  // Current calendar month days (1..28/29/30/31) with Orders + Distance + Fuel combined per day
  const { chartData, weekRangeLabel } = useMemo(() => {
    const todayStr = getTodayRiyadh();
    const [yearStr, monthStr, dayStr] = todayStr.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const dayNum = Number(dayStr);
    const daysInMonth = new Date(year, month, 0).getDate();

    const ordersByDate = new Map<string, number>();
    const distanceByDate = new Map<string, number>();
    const fuelByDate = new Map<string, number>();

    (stats?.orders_chart ?? []).forEach((item) => {
      if (item.date) ordersByDate.set(String(item.date), Math.round(Number(item.value || 0)));
    });
    (stats?.distance_chart ?? []).forEach((item) => {
      if (item.date) distanceByDate.set(String(item.date), Math.round(Number(item.value || 0)));
    });
    (stats?.fuel_cost_chart ?? []).forEach((item) => {
      if (item.date) fuelByDate.set(String(item.date), Math.round(Number(item.value || 0)));
    });

    const fullMonth = Array.from({ length: daysInMonth }, (_, idx) => {
      const day = idx + 1;
      const dateStr = `${yearStr}-${monthStr}-${String(day).padStart(2, '0')}`;
      return {
        label: String(day),
        fullLabel: `${monthStr}-${String(day).padStart(2, '0')}`,
        value: ordersByDate.get(dateStr) ?? 0,
        distance: distanceByDate.get(dateStr) ?? 0,
        fuel: fuelByDate.get(dateStr) ?? 0
      };
    });

    const weekIndex = Math.floor((dayNum - 1) / 7);
    const weekStart = weekIndex * 7 + 1;
    const weekEnd = Math.min(weekStart + 6, daysInMonth);
    const twoWeekStart = dayNum <= 14 ? 1 : 15;
    const twoWeekEnd = dayNum <= 14 ? Math.min(14, daysInMonth) : daysInMonth;

    if (chartRange === 'prevMonth') {
      const pOrders = new Map<string, number>();
      const pDist = new Map<string, number>();
      const pFuel = new Map<string, number>();
      const sessions: WorkSessionDetail[] = Array.isArray(prevMonthRes?.data)
        ? prevMonthRes.data
        : [];
      sessions.forEach((s) => {
        if (!s.is_reviewed || !s.start_time) return;
        const dKey = String(s.start_time).slice(0, 10);
        pOrders.set(dKey, (pOrders.get(dKey) ?? 0) + Number(s.orders_count || 0));
        pDist.set(dKey, (pDist.get(dKey) ?? 0) + Number(s.distance || 0));
        pFuel.set(dKey, (pFuel.get(dKey) ?? 0) + Number(s.fuel_cost || 0));
      });

      const prevFullMonth = Array.from({ length: prevMonthMeta.daysInMonth }, (_, idx) => {
        const day = idx + 1;
        const dateStr = `${prevMonthMeta.yearStr}-${prevMonthMeta.monthStr}-${String(day).padStart(2, '0')}`;
        return {
          label: String(day),
          fullLabel: `${prevMonthMeta.monthStr}-${String(day).padStart(2, '0')}`,
          value: Math.round(pOrders.get(dateStr) ?? 0),
          distance: Math.round(pDist.get(dateStr) ?? 0),
          fuel: Math.round(pFuel.get(dateStr) ?? 0)
        };
      });

      return {
        chartData: prevFullMonth,
        weekRangeLabel: `${weekStart}–${weekEnd}`
      };
    }

    const sliced =
      chartRange === 'week'
        ? fullMonth.slice(weekStart - 1, weekEnd)
        : chartRange === 'twoWeeks'
          ? fullMonth.slice(twoWeekStart - 1, twoWeekEnd)
          : fullMonth;

    return {
      chartData: sliced,
      weekRangeLabel: `${weekStart}–${weekEnd}`
    };
  }, [
    stats?.orders_chart,
    stats?.distance_chart,
    stats?.fuel_cost_chart,
    chartRange,
    prevMonthRes,
    prevMonthMeta
  ]);

  const chartStats = useMemo(() => {
    const getVal = (d: (typeof chartData)[number]) =>
      focusedSeries === 'distance'
        ? d.distance
        : focusedSeries === 'fuel'
          ? d.fuel
          : d.value;

    const unit =
      focusedSeries === 'distance'
        ? isAr
          ? 'كم'
          : 'km'
        : focusedSeries === 'fuel'
          ? isAr
            ? 'ر.س'
            : 'SAR'
          : isAr
            ? 'طلب'
            : 'ord';

    const activeEntries = chartData
      .map((d, idx) => ({ val: getVal(d), idx }))
      .filter((d) => d.val > 0);

    if (activeEntries.length === 0) {
      return {
        unit,
        maxVal: 0,
        maxIdx: null as number | null,
        avgVal: 0,
        avgIdx: null as number | null,
        minVal: 0,
        minIdx: null as number | null
      };
    }
    let maxEntry = activeEntries[0];
    let minEntry = activeEntries[0];
    let sum = 0;
    for (const d of activeEntries) {
      sum += d.val;
      if (d.val > maxEntry.val) maxEntry = d;
      if (d.val < minEntry.val) minEntry = d;
    }
    const avgVal = Math.round(sum / activeEntries.length);
    let avgEntry = activeEntries[0];
    let bestDiff = Math.abs(activeEntries[0].val - avgVal);
    for (const d of activeEntries) {
      const diff = Math.abs(d.val - avgVal);
      if (diff < bestDiff) {
        bestDiff = diff;
        avgEntry = d;
      }
    }
    return {
      unit,
      maxVal: maxEntry.val,
      maxIdx: maxEntry.idx,
      avgVal,
      avgIdx: avgEntry.idx,
      minVal: minEntry.val,
      minIdx: minEntry.idx
    };
  }, [chartData, focusedSeries, isAr]);

  const seriesVisual = useMemo(() => {
    if (focusedSeries === 'distance') {
      return {
        Icon: Route,
        iconBg: 'bg-[#f3e8ff] text-[#7c3aed] dark:bg-purple-500/25 dark:text-purple-300',
        lineColor: '#7c3aed'
      };
    }
    if (focusedSeries === 'fuel') {
      return {
        Icon: Fuel,
        iconBg: 'bg-[#fef3c7] text-[#d97706] dark:bg-amber-500/25 dark:text-amber-300',
        lineColor: '#d97706'
      };
    }
    if (focusedSeries === 'orders') {
      return {
        Icon: Package,
        iconBg: 'bg-[#ffe2ce] text-[#e15200] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]',
        lineColor: '#e15200'
      };
    }
    return {
      Icon: Package,
      iconBg: 'bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]',
      lineColor: '#e15200'
    };
  }, [focusedSeries]);

  const SeriesIcon = seriesVisual.Icon;

  const fleetAttendanceScore = useMemo(() => {
    if (totalEmployees > 0) {
      return Math.min(100, Math.round((todayEmployees / totalEmployees) * 100));
    }
    return todayEmployees > 0 ? 100 : 0;
  }, [totalEmployees, todayEmployees]);

  const absentOrNotStarted = Math.max(0, totalEmployees - todayEmployees - sickEmployees);

  if (isLoading && !stats) {
    return (
      <PageContainer>
        <DashboardSkeleton />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <style>{CORBEL_STYLE}</style>
      <div className='flex flex-1 flex-col gap-6 pb-0' dir={dir}>
        {/* Page 1: Fills viewport below sticky header and ends flush with sidebar bottom */}
        <div className='flex flex-col gap-4 md:min-h-[calc(100svh-6.125rem)]'>
          {/* Top Pair: Fleet Attendance Gauge + Fleet Status Donut */}
          <div
            className='cb grid flex-1 grid-cols-1 gap-4 md:grid-cols-2'
            style={
              {
                '--cb-text': 'var(--foreground)',
                '--cb-muted': 'var(--muted-foreground)',
                '--cb-faint': 'var(--muted-foreground)',
                '--cb-surface': 'var(--card)',
                '--cb-well': 'var(--muted)',
                '--cb-primary': 'var(--foreground)',
                '--cb-primary-2': '#ff8d4c',
                '--cb-c1': '#10b981',
                '--cb-c2': 'var(--foreground)',
                '--cb-c3': '#f59e0b',
                '--cb-c4': '#e15200'
              } as React.CSSProperties
            }
          >
            {/* Attendance Gauge Card */}
            <section className='flex h-full flex-col justify-between rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='mb-3 flex items-center gap-2.5'>
                <div className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                  <Gauge className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>
                  {isAr ? 'نسبة حضور الأسطول اليوم' : 'Fleet Attendance Today'}
                </h2>
              </div>

              <div className='flex flex-1 items-center justify-center py-2'>
                <div className='w-full'>
                  <CorbelGauge
                    score={fleetAttendanceScore}
                    subtitle={isAr ? 'نسبة الحضور' : 'Attendance'}
                    headlineValue={todayEmployees}
                    headlineLabel={
                      isAr
                        ? `حضر اليوم من أصل ${totalEmployees || todayEmployees}`
                        : `Attended of ${totalEmployees || todayEmployees}`
                    }
                    details={[
                      {
                        label: isAr ? 'حضر اليوم' : 'Attended Today',
                        value: todayEmployees,
                        color: 'var(--cb-c1)'
                      },
                      {
                        label: isAr ? 'إجمالي الأسطول' : 'Total Fleet',
                        value: totalEmployees || todayEmployees,
                        color: 'var(--cb-c2)'
                      },
                      ...(sickEmployees > 0
                        ? [
                            {
                              label: isAr ? 'منهم مرضى' : 'Sick Leave',
                              value: sickEmployees,
                              color: 'var(--cb-c3)'
                            }
                          ]
                        : [])
                    ]}
                  />
                </div>
              </div>
            </section>

            {/* Fleet Status Donut Card */}
            <section className='flex h-full flex-col justify-between rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='mb-3 flex items-center gap-2.5'>
                <div className='flex size-9 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                  <Users className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>
                  {isAr ? 'توزيع الأسطول اليوم' : 'Fleet Status Today'}
                </h2>
              </div>
              <div className='flex flex-1 items-center justify-center py-2'>
                <div className='w-full'>
                  <CorbelDonut
                    total={totalEmployees || todayEmployees}
                    totalLabel={isAr ? 'إجمالي المناديب' : 'Total delegates'}
                    parts={[
                      { label: isAr ? 'يعمل الآن' : 'Working Now', value: workingEmployees },
                      { label: isAr ? 'أنهى الوردية' : 'Finished Shift', value: finishedEmployees },
                      { label: isAr ? 'مرضى' : 'Sick', value: sickEmployees },
                      { label: isAr ? 'لم يبدأ اليوم' : 'Not Started', value: absentOrNotStarted }
                    ]}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Top 5 Performers Card Completing Screen 1 */}
          <TopEmployeesCard />
        </div>

        {/* Page 2: Exact viewport fit ending flush with floating sidebar bottom */}
        <section
          className='cb flex scroll-mt-[84px] flex-col justify-between rounded-[22px] border border-border bg-card p-4 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none sm:p-5 md:h-[calc(100svh-6.125rem)]'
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
              '--cb-primary-ink': seriesVisual.lineColor,
              '--cb-c4': seriesVisual.lineColor,
              '--cb-pill': '#212121',
              '--cb-on-pill': '#ffffff',
              '--cb-sea': '#212121',
              '--cb-sea-soft': '#ffe2ce'
            } as React.CSSProperties
          }
        >
          <div className='mb-3 flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-wrap items-center gap-x-4 gap-y-1.5'>
              <div className='flex items-center gap-2.5'>
                <div
                  className={`flex size-9 items-center justify-center overflow-hidden rounded-xl transition-colors duration-200 ${seriesVisual.iconBg}`}
                >
                  <AnimatePresence mode='wait' initial={false}>
                    <motion.span
                      key={focusedSeries}
                      initial={{ scale: 0.72, opacity: 0, rotate: -12 }}
                      animate={{ scale: 1, opacity: 1, rotate: 0 }}
                      exit={{ scale: 0.72, opacity: 0, rotate: 12 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className='flex items-center justify-center'
                    >
                      <SeriesIcon className='size-4' strokeWidth={2.2} />
                    </motion.span>
                  </AnimatePresence>
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>
                  {isAr ? 'مؤشر الأداء اليومي' : 'Daily Performance'}
                </h2>
              </div>

              {/* Interactive Inline High / Avg / Low Line — Hover/Tap highlights that day on the chart */}
              <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted-foreground'>
                <button
                  type='button'
                  onMouseEnter={() => setStatHoverIdx(chartStats.maxIdx)}
                  onMouseLeave={() => setStatHoverIdx(null)}
                  onClick={() =>
                    setStatHoverIdx((prev) =>
                      prev === chartStats.maxIdx ? null : chartStats.maxIdx
                    )
                  }
                  className='cursor-pointer rounded-md px-1 py-0.5 transition-colors hover:bg-muted/70'
                >
                  {isAr ? 'الأعلى' : 'High'}{' '}
                  <strong className='font-mono font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400'>
                    <CorbelCount value={chartStats.maxVal} duration={0.45} />
                  </strong>{' '}
                  <span className='text-[10.5px] opacity-75'>{chartStats.unit}</span>
                </button>
                <span className='text-border'>|</span>
                <button
                  type='button'
                  onMouseEnter={() => setStatHoverIdx(chartStats.avgIdx)}
                  onMouseLeave={() => setStatHoverIdx(null)}
                  onClick={() =>
                    setStatHoverIdx((prev) =>
                      prev === chartStats.avgIdx ? null : chartStats.avgIdx
                    )
                  }
                  className='cursor-pointer rounded-md px-1 py-0.5 transition-colors hover:bg-muted/70'
                >
                  {isAr ? 'المتوسط' : 'Avg'}{' '}
                  <strong className='font-mono font-extrabold tabular-nums text-[#e15200] dark:text-[#ff8d4c]'>
                    <CorbelCount value={chartStats.avgVal} duration={0.45} />
                  </strong>{' '}
                  <span className='text-[10.5px] opacity-75'>{chartStats.unit}</span>
                </button>
                <span className='text-border'>|</span>
                <button
                  type='button'
                  onMouseEnter={() => setStatHoverIdx(chartStats.minIdx)}
                  onMouseLeave={() => setStatHoverIdx(null)}
                  onClick={() =>
                    setStatHoverIdx((prev) =>
                      prev === chartStats.minIdx ? null : chartStats.minIdx
                    )
                  }
                  className='cursor-pointer rounded-md px-1 py-0.5 transition-colors hover:bg-muted/70'
                >
                  {isAr ? 'الأدنى' : 'Low'}{' '}
                  <strong className='font-mono font-extrabold tabular-nums text-foreground'>
                    <CorbelCount value={chartStats.minVal} duration={0.45} />
                  </strong>{' '}
                  <span className='text-[10.5px] opacity-75'>{chartStats.unit}</span>
                </button>
              </div>
            </div>

            <div className='inline-flex flex-wrap items-center gap-0.5 rounded-full bg-muted p-1'>
              {(
                [
                  {
                    id: 'week',
                    label: isAr ? `الأسبوع (${weekRangeLabel})` : `Week (${weekRangeLabel})`
                  },
                  { id: 'twoWeeks', label: isAr ? '14 يوماً' : '14D' },
                  { id: 'month', label: isAr ? 'الشهر الحالي' : 'This Month' },
                  { id: 'prevMonth', label: isAr ? 'الشهر الماضي' : 'Last Month' }
                ] as const
              ).map((opt) => {
                const active = chartRange === opt.id;
                return (
                  <button
                    key={opt.id}
                    type='button'
                    onClick={() => setChartRange(opt.id)}
                    className={`relative min-h-8 cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-colors active:scale-95 ${
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId='daily-perf-range-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                      />
                    )}
                    <span className='relative z-10'>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isLoading || (chartRange === 'prevMonth' && isLoadingPrevMonth) ? (
            <DailyPerformanceChartSkeleton />
          ) : (
            <CorbelLensBarChart
              data={chartData}
              unitLabel={isAr ? 'طلب' : 'orders'}
              distanceUnit={isAr ? 'كم' : 'km'}
              fuelUnit={isAr ? 'ر.س' : 'SAR'}
              avgLabel={isAr ? 'المتوسط' : 'Avg'}
              externalActiveIndex={statHoverIdx}
              focusedSeries={focusedSeries}
              onFocusedSeriesChange={(s) => {
                setFocusedSeries(s);
                setStatHoverIdx(null);
              }}
            />
          )}
        </section>
      </div>
    </PageContainer>
  );
}
