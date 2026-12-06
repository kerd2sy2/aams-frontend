'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Gauge, Users } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { attendanceApi, dashboardApi, reportApi } from '@/lib/aams/services';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { useLocale } from '@/components/layout/locale-provider';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import type { DashboardResponse, WorkSessionDetail } from '@/types/aams';
import { TopEmployeesCard } from '@/components/aams/top-employees-card';
import { DashboardSkeleton } from '@/components/aams/dashboard-skeleton';
import {
  CORBEL_STYLE,
  CorbelDonut,
  CorbelGauge
} from '@/components/aams/corbel/corbel-sales-dashboard';
import { DashboardAbsentDialog } from '@/components/aams/dashboard-absent-dialog';
import {
  DashboardDailyPerformanceSection,
  type DashboardChartRange,
  type DashboardFocusedSeries
} from '@/components/aams/dashboard-daily-performance-section';

export function DashboardView() {
  const { locale, dir } = useLocale();
  const isAr = locale !== 'en';
  const [chartRange, setChartRange] = useState<DashboardChartRange>('month');
  const [focusedSeries, setFocusedSeries] = useState<DashboardFocusedSeries>('all');
  const [statHoverIdx, setStatHoverIdx] = useState<number | null>(null);
  const [absentDialogOpen, setAbsentDialogOpen] = useState(false);

  const { data: attendanceRes, isLoading: isLoadingAttendance } = useQuery({
    queryKey: ['dashboard-today-attendance'],
    queryFn: () => attendanceApi.getAttendance(''),
    enabled: absentDialogOpen,
    staleTime: 30_000,
    refetchOnWindowFocus: false
  });

  const absentDrivers = useMemo(() => {
    const list = attendanceRes?.data ?? [];
    return list.filter((row) => {
      const st = String(row.status || '').toLowerCase();
      const note = String(row.note || '');
      const isSick =
        st.startsWith('sick') ||
        (st !== 'present' && (note.includes('مريض') || note.includes('مرض')));
      return st !== 'present' && !isSick;
    });
  }, [attendanceRes]);

  const { data: stats, isLoading } = useOfflineQuery<DashboardResponse>({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardApi.getStats(),
    staleTime: 20_000,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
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
      focusedSeries === 'distance' ? d.distance : focusedSeries === 'fuel' ? d.fuel : d.value;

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
            <section className='flex h-full flex-col justify-between gap-4 rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='flex items-center justify-between gap-2.5'>
                <div className='flex items-center gap-2.5'>
                  <div className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                    <Gauge className='size-4' strokeWidth={2.2} />
                  </div>
                  <h2 className='text-[15px] font-extrabold text-foreground'>
                    {isAr ? 'نسبة حضور الأسطول اليوم' : 'Fleet Attendance Today'}
                  </h2>
                </div>
              </div>

              <div className='flex flex-1 items-center justify-center py-1'>
                <CorbelGauge
                  score={fleetAttendanceScore}
                  subtitle={isAr ? 'معدل الحضور اليومي' : 'Daily attendance rate'}
                />
              </div>
            </section>

            {/* Fleet Status Donut Card */}
            <section className='flex h-full flex-col justify-between gap-4 rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='flex flex-wrap items-center justify-between gap-2.5'>
                <div className='flex items-center gap-2.5'>
                  <div className='flex size-9 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                    <Users className='size-4' strokeWidth={2.2} />
                  </div>
                  <h2 className='text-[15px] font-extrabold text-foreground'>
                    {isAr ? 'توزيع الأسطول اليوم' : 'Fleet Distribution Today'}
                  </h2>
                </div>

                <span className='inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/60 px-3 py-1 text-xs font-bold text-muted-foreground tabular-nums'>
                  <span>{isAr ? 'الإجمالي' : 'Total'}</span>
                  <strong className='font-mono text-[13px] font-extrabold text-foreground'>
                    {(totalEmployees || todayEmployees).toLocaleString('en-US')}
                  </strong>
                </span>
              </div>

              <div className='flex flex-1 items-center justify-center py-1'>
                <div className='w-full'>
                  <CorbelDonut
                    total={totalEmployees || todayEmployees}
                    totalLabel={isAr ? 'إجمالي المناديب' : 'Total delegates'}
                    hideTotalHeader
                    parts={[
                      {
                        label: isAr ? 'يعمل الآن' : 'Working Now',
                        value: workingEmployees,
                        color: '#10b981'
                      },
                      {
                        label: isAr ? 'أنهى الوردية' : 'Finished Shift',
                        value: finishedEmployees,
                        color: '#0ea5e9'
                      },
                      {
                        label: isAr ? 'الغياب بعذر' : 'Excused Absence',
                        value: sickEmployees,
                        color: '#f59e0b'
                      },
                      {
                        label: isAr ? 'غياب' : 'Absent',
                        value: absentOrNotStarted,
                        color: '#94a3b8',
                        onClick: () => setAbsentDialogOpen(true)
                      }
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
        <DashboardDailyPerformanceSection
          isAr={isAr}
          chartRange={chartRange}
          onChartRangeChange={setChartRange}
          weekRangeLabel={weekRangeLabel}
          focusedSeries={focusedSeries}
          onFocusedSeriesChange={setFocusedSeries}
          statHoverIdx={statHoverIdx}
          onStatHoverIdxChange={setStatHoverIdx}
          chartData={chartData}
          chartStats={chartStats}
          isLoadingChart={isLoading || (chartRange === 'prevMonth' && isLoadingPrevMonth)}
        />
      </div>

      <DashboardAbsentDialog
        open={absentDialogOpen}
        onOpenChange={setAbsentDialogOpen}
        dir={dir}
        isAr={isAr}
        attendanceDate={attendanceRes?.date}
        isLoadingAttendance={isLoadingAttendance}
        absentOrNotStarted={absentOrNotStarted}
        absentDrivers={absentDrivers}
      />
    </PageContainer>
  );
}
