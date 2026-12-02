'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { motion } from 'motion/react';
import { ArrowUpLeft, Check, Download, FileBarChart2, Sparkles } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { dashboardApi } from '@/lib/aams/services';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { useLocale } from '@/components/layout/locale-provider';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import type { DashboardResponse } from '@/types/aams';
import { TopEmployeesCard } from '@/components/aams/top-employees-card';
import {
  CorbelDonut,
  CorbelEqualiser,
  CorbelGauge,
  CorbelKpiTile,
  CorbelLensBarChart,
  CorbelMiniBars,
  CorbelMiniRing,
  CorbelOdometer,
  CorbelPalettePicker,
  CorbelShell,
  CorbelSpark,
  type CorbelPalette
} from '@/components/ui/corbel-sales-dashboard';

const PALETTE_STORAGE_KEY = 'aams_corbel_palette';

export function DashboardView() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const { t, locale, dir } = useLocale();
  const isAr = locale === 'ar';

  const [palette, setPalette] = useState<CorbelPalette>('aams');
  const [chartRange, setChartRange] = useState<'7d' | '14d' | 'month'>('14d');
  const [exported, setExported] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PALETTE_STORAGE_KEY) as CorbelPalette | null;
      if (saved && ['aams', 'pastel', 'ocean', 'sage', 'mono'].includes(saved)) {
        setPalette(saved);
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  const handlePaletteChange = (next: CorbelPalette) => {
    setPalette(next);
    try {
      window.localStorage.setItem(PALETTE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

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

  const fuelEqualiserValues = useMemo(() => {
    const raw = (stats?.fuel_cost_chart ?? []).slice(-8).map((d) => Number(d.value || 0));
    if (raw.length === 0) return [0.45, 0.62, 0.54, 0.78, 0.66, 0.85, 0.72, 0.94];
    const mx = Math.max(...raw, 1);
    return raw.map((v) => Math.max(0.18, v / mx));
  }, [stats?.fuel_cost_chart]);

  const totalChartOrders = useMemo(
    () => ordersChartData.reduce((acc, cur) => acc + cur.value, 0),
    [ordersChartData]
  );

  // Real fleet attendance percentage: today_employees / total_employees
  const completionRatio = todayEmployees > 0 ? Math.min(1, finishedEmployees / todayEmployees) : 0;
  const fleetAttendanceScore = useMemo(() => {
    if (totalEmployees > 0) {
      return Math.min(100, Math.round((todayEmployees / totalEmployees) * 100));
    }
    return todayEmployees > 0 ? 100 : 0;
  }, [totalEmployees, todayEmployees]);

  const absentOrNotStarted = Math.max(0, totalEmployees - todayEmployees);

  const handleExportCsv = () => {
    const rows: (string | number)[][] = [
      ['AAMS Logistics', isAr ? 'ملخص التشغيل اليومي' : 'Daily Operations Summary'],
      [],
      [isAr ? 'المؤشر' : 'Metric', isAr ? 'القيمة' : 'Value'],
      [isAr ? 'مناديب اليوم' : "Today's Employees", todayEmployees],
      [isAr ? 'يعمل الآن في الميدان' : 'Working Now', workingEmployees],
      [isAr ? 'أنهى الوردية' : 'Finished Shift', finishedEmployees],
      [isAr ? 'إجمالي الطلبات اليوم' : "Today's Orders", todayOrders],
      [isAr ? 'المسافة المقطوعة (كم)' : 'Distance (km)', todayDistance],
      [isAr ? 'تكلفة البنزين (ر.س)' : 'Fuel Cost (SAR)', Math.round(todayFuelCost)],
      [],
      [isAr ? 'اليوم' : 'Label', isAr ? 'الطلبات' : 'Orders'],
      ...ordersChartData.map((d) => [d.label, d.value])
    ];
    const csv =
      '\uFEFF' +
      rows
        .map((r) =>
          r
            .map((c) =>
              /[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c)
            )
            .join(',')
        )
        .join('\n');
    try {
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `aams-dashboard-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // ignore
    }
    setExported(true);
    window.setTimeout(() => setExported(false), 1800);
  };

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4 pb-8' dir={dir}>
        <CorbelShell
          palette={palette}
          theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
          dir={dir}
        >
          <div className='flex flex-col gap-5'>
            {/* 1. Corbel Top Header + Live Working Odometer + Palette Switcher */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className='flex flex-wrap items-center justify-between gap-3'
            >
              <div className='flex flex-wrap items-center gap-3'>
                <div>
                  <h1 className='text-2xl font-black tracking-tight sm:text-3xl'>
                    {t('Welcome back 👋')}
                  </h1>
                  <p className='cb-muted mt-0.5 text-xs font-semibold'>
                    {isAr
                      ? 'متابعة حية لأسطول التوصيل والورديات والطلبات اليومية'
                      : 'Live overview of fleet shifts, orders, and field performance'}
                  </p>
                </div>

                {/* Live Working Now Odometer Pill */}
                <button
                  type='button'
                  onClick={() => router.push('/dashboard/employees/working')}
                  className='inline-flex h-9 items-center gap-2 rounded-full bg-[var(--cb-mint)] px-3.5 text-xs font-extrabold text-[#14202a] shadow-xs transition-transform hover:scale-[1.02] cursor-pointer'
                >
                  <span
                    className='cb-ping relative h-2 w-2 rounded-full bg-emerald-700'
                    aria-hidden='true'
                  />
                  <CorbelOdometer value={workingEmployees} />
                  <span>{isAr ? 'مندوب يعمل الآن' : 'working live'}</span>
                </button>
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                <CorbelPalettePicker value={palette} onChange={handlePaletteChange} />
                <button
                  type='button'
                  onClick={() => router.push('/dashboard/daily-report')}
                  className='cb-btn'
                >
                  <FileBarChart2 size={15} aria-hidden='true' />
                  <span>{isAr ? 'التقرير اليومي' : 'Daily Report'}</span>
                </button>
                <button type='button' onClick={handleExportCsv} className='cb-btn cb-btn-ink'>
                  {exported ? <Check size={15} /> : <Download size={15} />}
                  <span>{isAr ? 'تصدير CSV' : 'Export'}</span>
                </button>
              </div>
            </motion.div>

            {/* 2. Four Colored Corbel KPI Tiles (100% Live AAMS Data) */}
            <section
              aria-label={isAr ? 'مؤشرات اليوم' : 'Key metrics'}
              className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'
            >
              <CorbelKpiTile
                i={0}
                tone='sky'
                label={isAr ? 'مناديب اليوم' : "Today's Employees"}
                tip={
                  isAr
                    ? 'إجمالي المناديب المسجلين في ورديات اليوم'
                    : 'Total delegates active or finished today'
                }
                value={todayEmployees}
                subText={
                  isAr
                    ? `${workingEmployees} يعمل الآن • ${finishedEmployees} أنهى`
                    : `${workingEmployees} working • ${finishedEmployees} finished`
                }
                moreLabel={isAr ? 'عرض مناديب اليوم' : 'View today'}
                onMore={() => router.push('/dashboard/employees/today')}
              >
                <CorbelMiniBars values={[finishedEmployees, workingEmployees, todayEmployees]} />
              </CorbelKpiTile>

              <CorbelKpiTile
                i={1}
                tone='mint'
                label={isAr ? 'طلبات اليوم' : "Today's Orders"}
                tip={
                  isAr ? 'إجمالي الطلبات المسجلة والمعتمدة اليوم' : 'Total orders completed today'
                }
                value={todayOrders}
                subText={
                  isAr
                    ? `إجمالي الفترة: ${totalChartOrders.toLocaleString('en-US')} طلب`
                    : `Period total: ${totalChartOrders.toLocaleString('en-US')}`
                }
                moreLabel={isAr ? 'مراجعة الطلبات' : 'View orders'}
                onMore={() => router.push('/dashboard/employee-orders')}
              >
                <CorbelSpark values={ordersChartData.map((d) => d.value)} />
              </CorbelKpiTile>

              <CorbelKpiTile
                i={2}
                tone='lemon'
                label={isAr ? 'المسافة المقطوعة' : 'Distance Traveled'}
                tip={
                  isAr ? 'مجموع الكيلومترات المقطوعة بواسطة الأسطول اليوم' : 'Total km covered today'
                }
                value={todayDistance}
                format={(n) =>
                  `${n % 1 === 0 ? Math.round(n) : n.toFixed(1)} ${isAr ? 'كم' : 'km'}`
                }
                subText={
                  isAr
                    ? `نسبة إغلاق الورديات: ${Math.round(completionRatio * 100)}%`
                    : `Shift closure: ${Math.round(completionRatio * 100)}%`
                }
                moreLabel={isAr ? 'المناديب المنتهون' : 'Finished shifts'}
                onMore={() => router.push('/dashboard/employees/finished')}
              >
                <CorbelMiniRing share={completionRatio} />
              </CorbelKpiTile>

              <CorbelKpiTile
                i={3}
                tone='coral'
                label={isAr ? 'تكلفة البنزين' : 'Fuel Cost Total'}
                tip={
                  isAr
                    ? 'إجمالي مصروفات الوقود الميدانية اليوم بالريال السعودي'
                    : 'Total fuel cost in SAR'
                }
                value={Math.round(todayFuelCost)}
                format={(n) => `${Math.round(n).toLocaleString('en-US')} ${isAr ? 'ر.س' : 'SAR'}`}
                subText={isAr ? 'تحديث تلقائي كل 10 ثوانٍ' : 'Auto-refreshes every 10s'}
                moreLabel={isAr ? 'سجلات الوقود' : 'Fuel logs'}
                onMore={() => router.push('/dashboard/fuel-logs')}
              >
                <CorbelEqualiser values={fuelEqualiserValues} />
              </CorbelKpiTile>
            </section>

            {/* 3. Ocean Performance Gauge (4 cols) + Interactive Gliding Lens Orders Chart (8 cols) */}
            <div className='grid grid-cols-1 gap-4 xl:grid-cols-12'>
              <motion.section
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.14 }}
                className='cb-ocean flex flex-col justify-between p-5 xl:col-span-4'
              >
                <div className='mb-3 flex items-center justify-between'>
                  <h2 className='flex items-center gap-2 text-[15px] font-extrabold'>
                    <Sparkles size={16} aria-hidden='true' />
                    <span>{isAr ? 'نسبة حضور الأسطول اليوم' : 'Fleet Attendance Today'}</span>
                  </h2>
                </div>

                <CorbelGauge
                  score={fleetAttendanceScore}
                  subtitle={
                    isAr
                      ? `حضر ${todayEmployees} من أصل ${totalEmployees || todayEmployees} مندوب`
                      : `${todayEmployees} of ${totalEmployees || todayEmployees} delegates`
                  }
                />

                <div className='mt-4 space-y-1'>
                  <h3 className='text-sm font-bold'>
                    {workingEmployees > 0
                      ? isAr
                        ? `${workingEmployees} مندوب في الميدان حالياً`
                        : `${workingEmployees} delegates active in field`
                      : isAr
                        ? 'لا يوجد مناديب في وردية نشطة الآن'
                        : 'No active shifts right now'}
                  </h3>
                  <p className='cb-muted text-xs leading-relaxed'>
                    {isAr
                      ? `أنهى ${finishedEmployees} مندوب ورديته • ولم يبدأ ${absentOrNotStarted} من إجمالي الأسطول المسجل.`
                      : `${finishedEmployees} finished • ${absentOrNotStarted} not started today.`}
                  </p>
                </div>

                <button
                  type='button'
                  onClick={() => router.push('/dashboard/daily-report')}
                  className='mt-4 inline-flex items-center gap-1.5 self-start text-xs font-extrabold underline decoration-white/40 underline-offset-4 hover:decoration-white cursor-pointer'
                >
                  <span>{isAr ? 'فتح التقرير اليومي التفصيلي' : 'Open daily report'}</span>
                  <ArrowUpLeft size={14} />
                </button>
              </motion.section>

              <motion.section
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.2 }}
                className='cb-pane p-5 xl:col-span-8'
              >
                <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
                  <div>
                    <h2 className='text-[15px] font-extrabold'>
                      {isAr ? 'منحنى الطلبات اليومية' : 'Orders Trend'}
                    </h2>
                    <p className='cb-faint text-xs font-semibold'>
                      {isLoading
                        ? isAr
                          ? 'جاري تحديث البيانات...'
                          : 'Loading...'
                        : isAr
                          ? `إجمالي الفترة المعروضة: ${totalChartOrders.toLocaleString('en-US')} طلب`
                          : `Total displayed: ${totalChartOrders.toLocaleString('en-US')} orders`}
                    </p>
                  </div>
                  <div className='flex flex-wrap items-center gap-2'>
                    <div className='inline-flex items-center gap-0.5 rounded-full bg-[var(--cb-well)] p-1'>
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
                          className={`rounded-full px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                            chartRange === opt.id
                              ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                              : 'cb-muted hover:text-[var(--cb-text)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type='button'
                      onClick={() => router.push('/dashboard/reports')}
                      className='cb-btn h-8 px-3 text-xs'
                    >
                      <span>{isAr ? 'التقارير الكاملة' : 'Full Reports'}</span>
                      <ArrowUpLeft size={13} />
                    </button>
                  </div>
                </div>

                <CorbelLensBarChart
                  data={ordersChartData}
                  unitLabel={isAr ? 'طلب' : 'orders'}
                  avgLabel={isAr ? 'المتوسط' : 'Avg'}
                />
              </motion.section>
            </div>

            {/* 4. Interactive Fleet Status Donut (5 cols) + Top Employees Card (7 cols) */}
            <div className='grid grid-cols-1 gap-4 xl:grid-cols-12'>
              <motion.section
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.26 }}
                className='cb-pane p-5 xl:col-span-5'
              >
                <h2 className='mb-4 text-[15px] font-extrabold'>
                  {isAr ? 'توزيع الأسطول اليوم' : 'Fleet Status Today'}
                </h2>
                <CorbelDonut
                  total={totalEmployees || todayEmployees}
                  totalLabel={
                    isAr ? 'إجمالي المناديب المسجلين بالأسطول' : 'Total registered fleet delegates'
                  }
                  parts={[
                    {
                      label: isAr ? 'يعمل الآن في الميدان' : 'Working Now',
                      value: workingEmployees
                    },
                    { label: isAr ? 'أنهى الوردية' : 'Finished Shift', value: finishedEmployees },
                    { label: isAr ? 'لم يبدأ اليوم' : 'Not Started', value: absentOrNotStarted }
                  ]}
                />
              </motion.section>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.32 }}
                className='xl:col-span-7'
              >
                <TopEmployeesCard />
              </motion.div>
            </div>
          </div>
        </CorbelShell>
      </div>
    </PageContainer>
  );
}
