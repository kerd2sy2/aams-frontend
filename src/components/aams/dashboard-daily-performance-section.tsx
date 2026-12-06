'use client';

import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Fuel, Package, Route } from 'lucide-react';
import { DailyPerformanceChartSkeleton } from '@/components/aams/dashboard-skeleton';
import { CorbelCount, CorbelLensBarChart } from '@/components/aams/corbel/corbel-sales-dashboard';

export type DashboardChartRange = 'week' | 'twoWeeks' | 'month' | 'prevMonth';
export type DashboardFocusedSeries = 'all' | 'orders' | 'distance' | 'fuel';

export interface DashboardChartPoint {
  label: string;
  fullLabel: string;
  value: number;
  distance: number;
  fuel: number;
}

export interface DashboardChartStats {
  unit: string;
  maxVal: number;
  maxIdx: number | null;
  avgVal: number;
  avgIdx: number | null;
  minVal: number;
  minIdx: number | null;
}

interface DashboardDailyPerformanceSectionProps {
  isAr: boolean;
  chartRange: DashboardChartRange;
  onChartRangeChange: (range: DashboardChartRange) => void;
  weekRangeLabel: string;
  focusedSeries: DashboardFocusedSeries;
  onFocusedSeriesChange: (series: DashboardFocusedSeries) => void;
  statHoverIdx: number | null;
  onStatHoverIdxChange: (idx: number | null) => void;
  chartData: DashboardChartPoint[];
  chartStats: DashboardChartStats;
  isLoadingChart: boolean;
}

export function DashboardDailyPerformanceSection({
  isAr,
  chartRange,
  onChartRangeChange,
  weekRangeLabel,
  focusedSeries,
  onFocusedSeriesChange,
  statHoverIdx,
  onStatHoverIdxChange,
  chartData,
  chartStats,
  isLoadingChart
}: DashboardDailyPerformanceSectionProps) {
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

  return (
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
              onMouseEnter={() => onStatHoverIdxChange(chartStats.maxIdx)}
              onMouseLeave={() => onStatHoverIdxChange(null)}
              onClick={() =>
                onStatHoverIdxChange(statHoverIdx === chartStats.maxIdx ? null : chartStats.maxIdx)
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
              onMouseEnter={() => onStatHoverIdxChange(chartStats.avgIdx)}
              onMouseLeave={() => onStatHoverIdxChange(null)}
              onClick={() =>
                onStatHoverIdxChange(statHoverIdx === chartStats.avgIdx ? null : chartStats.avgIdx)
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
              onMouseEnter={() => onStatHoverIdxChange(chartStats.minIdx)}
              onMouseLeave={() => onStatHoverIdxChange(null)}
              onClick={() =>
                onStatHoverIdxChange(statHoverIdx === chartStats.minIdx ? null : chartStats.minIdx)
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
                onClick={() => onChartRangeChange(opt.id)}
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

      {isLoadingChart ? (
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
            onFocusedSeriesChange(s);
            onStatHoverIdxChange(null);
          }}
        />
      )}
    </section>
  );
}
