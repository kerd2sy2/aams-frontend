'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  fetchIdentifiersMonthlyTarget,
  type IdentifierMonthlyTargetItem,
  type MonthlyTargetSummary
} from '@/lib/aams/api/identifiers-monthly-target';
import { IdentifierTargetCard } from '@/components/aams/identifiers-target/IdentifierTargetCard';
import { IdentifierTargetDrawer } from '@/components/aams/identifiers-target/IdentifierTargetDrawer';
import {
  CheckCircle2,
  Flame,
  RefreshCw,
  Target,
  TrendingUp,
  Users,
  AlertTriangle
} from 'lucide-react';

type QuickFilter = 'ALL' | 'NEEDS_DOUBLE' | 'ON_TRACK' | 'ACHIEVED' | 'AT_RISK' | 'MULTI';

function getCurrentRiyadhMonth(): string {
  const nowRiyadh = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const y = nowRiyadh.getUTCFullYear();
  const m = String(nowRiyadh.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export default function IdentifiersTargetPage() {
  const [searchQuery] = usePageSearch('ابحث باسم المعرّف، الكود، المندوب، أو التطبيق...');

  const [month, setMonth] = useState<string>(getCurrentRiyadhMonth);
  const [targetValue, setTargetValue] = useState<string>('460');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('ALL');

  const [summary, setSummary] = useState<MonthlyTargetSummary | null>(null);
  const [items, setItems] = useState<IdentifierMonthlyTargetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedItem, setSelectedItem] = useState<IdentifierMonthlyTargetItem | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const parsedTarget = Math.max(50, parseInt(targetValue, 10) || 460);
      try {
        const res = await fetchIdentifiersMonthlyTarget({
          month,
          target: parsedTarget
        });
        setSummary(res.summary);
        setItems(Array.isArray(res.identifiers) ? res.identifiers : []);
      } catch {
        toast.error('تعذر تحميل تقرير تارجت المعرّفات');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [month, targetValue]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (quickFilter === 'MULTI' && !item.has_multiple_drivers) return false;
      if (quickFilter !== 'ALL' && quickFilter !== 'MULTI' && item.status !== quickFilter) {
        return false;
      }
      const q = searchQuery.trim();
      if (!q) return true;
      const driverNames = item.drivers.map((d) => d.name).join(' ');
      return smartMatch(q, [item.name, item.code, item.app_name, item.branch, driverNames]);
    });
  }, [items, quickFilter, searchQuery]);

  const filterTabs: { key: QuickFilter; label: string; count: number }[] = [
    { key: 'ALL', label: 'الكل', count: summary?.total_identifiers ?? 0 },
    { key: 'NEEDS_DOUBLE', label: 'نزّل 2 مناديب الآن', count: summary?.needs_double_count ?? 0 },
    { key: 'ON_TRACK', label: 'ماشي تمام', count: summary?.on_track_count ?? 0 },
    { key: 'ACHIEVED', label: 'حقق التارجت', count: summary?.achieved_count ?? 0 },
    { key: 'AT_RISK', label: 'صعب يلحق', count: summary?.at_risk_count ?? 0 },
    { key: 'MULTI', label: 'عليه 2+ مناديب', count: summary?.multi_driver_count ?? 0 }
  ];

  return (
    <PageContainer>
      <div className='flex flex-col gap-5 pb-10' dir='rtl'>
        {/* Top Controls Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='flex items-center gap-2 text-xl font-extrabold text-foreground sm:text-2xl'>
              <Target className='h-6 w-6 text-primary' />
              متابعة تارجت المعرّفات ({summary?.target ?? 460})
            </h1>
            <p className='mt-0.5 text-xs text-muted-foreground'>
              تجميع شهري تلقائي لكل المناديب على نفس اليوزر + ترشيح ذكي لمين يطلع مع مين
              {summary
                ? ` • مر ${summary.elapsed_days} يوم وباقي ${summary.remaining_days} يوم في الشهر`
                : ''}
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Input
              type='month'
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className='h-11 w-40 text-base sm:text-sm'
            />
            <div className='flex items-center gap-1.5 rounded-xl border bg-card px-3 py-1.5'>
              <span className='text-xs font-semibold text-muted-foreground'>التارجت:</span>
              <Input
                type='number'
                min={50}
                max={2000}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className='h-8 w-20 border-0 bg-transparent p-0 text-center text-base font-bold focus-visible:ring-0 sm:text-sm'
              />
            </div>
            <Button
              variant='outline'
              size='default'
              className='h-11 gap-2'
              disabled={refreshing}
              onClick={() => void loadData(true)}
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              تحديث
            </Button>
          </div>
        </div>

        {/* 4 Summary KPIs */}
        <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
          <button
            type='button'
            onClick={() => setQuickFilter('NEEDS_DOUBLE')}
            className='flex flex-col gap-1 rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4 text-right transition hover:border-orange-500'
          >
            <span className='flex items-center gap-1.5 text-xs font-bold text-orange-700 dark:text-orange-300'>
              <Flame className='h-4 w-4' />
              تحتاج 2 مناديب الآن
            </span>
            <span className='text-3xl font-black text-orange-600 dark:text-orange-400'>
              {summary?.needs_double_count ?? 0}
            </span>
            <span className='text-[11px] text-muted-foreground'>اضغط لعرضهم مع الترشيحات</span>
          </button>

          <button
            type='button'
            onClick={() => setQuickFilter('ACHIEVED')}
            className='flex flex-col gap-1 rounded-2xl border bg-card p-4 text-right transition hover:border-emerald-500/50'
          >
            <span className='flex items-center gap-1.5 text-xs font-semibold text-muted-foreground'>
              <CheckCircle2 className='h-4 w-4 text-emerald-500' />
              حققت الـ {summary?.target ?? 460}
            </span>
            <span className='text-3xl font-black text-emerald-600 dark:text-emerald-400'>
              {summary?.achieved_count ?? 0}
            </span>
            <span className='text-[11px] text-muted-foreground'>مناديبها جاهزين لدعم غيرها</span>
          </button>

          <button
            type='button'
            onClick={() => setQuickFilter('ON_TRACK')}
            className='flex flex-col gap-1 rounded-2xl border bg-card p-4 text-right transition hover:border-sky-500/50'
          >
            <span className='flex items-center gap-1.5 text-xs font-semibold text-muted-foreground'>
              <TrendingUp className='h-4 w-4 text-sky-500' />
              ماشية تمام بمندوب
            </span>
            <span className='text-3xl font-black text-foreground'>
              {summary?.on_track_count ?? 0}
            </span>
            <span className='text-[11px] text-muted-foreground'>
              متأخر: {summary?.at_risk_count ?? 0} حساب
            </span>
          </button>

          <button
            type='button'
            onClick={() => setQuickFilter('MULTI')}
            className='flex flex-col gap-1 rounded-2xl border bg-card p-4 text-right transition hover:border-violet-500/50'
          >
            <span className='flex items-center gap-1.5 text-xs font-semibold text-muted-foreground'>
              <Users className='h-4 w-4 text-violet-500' />
              إجمالي طلبات الشهر
            </span>
            <span className='text-3xl font-black text-foreground'>
              {(summary?.total_orders ?? 0).toLocaleString('en-US')}
            </span>
            <span className='text-[11px] text-muted-foreground'>
              {summary?.multi_driver_count ?? 0} يوزر شغال عليه 2+ مناديب
            </span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className='flex flex-wrap items-center gap-2'>
          {filterTabs.map((tab) => {
            const active = quickFilter === tab.key;
            return (
              <button
                key={tab.key}
                type='button'
                onClick={() => setQuickFilter(tab.key)}
                className={cn(
                  'inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[11px]',
                    active ? 'bg-white/20 text-white' : 'bg-muted text-foreground'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Cards Grid */}
        {loading ? (
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className='h-44 animate-pulse rounded-2xl border bg-muted/40' />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-card p-12 text-center'>
            <AlertTriangle className='h-8 w-8 text-muted-foreground' />
            <p className='text-sm font-bold text-foreground'>لا توجد معرّفات مطابقة للفلتر الحالي</p>
            <p className='text-xs text-muted-foreground'>جرّب تغيير الشهر أو اختيار تبويب "الكل"</p>
          </div>
        ) : (
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
            {filteredItems.map((item) => (
              <IdentifierTargetCard
                key={item.identifier_id}
                item={item}
                onSelect={setSelectedItem}
              />
            ))}
          </div>
        )}
      </div>

      <IdentifierTargetDrawer
        item={selectedItem}
        remainingDays={summary?.remaining_days ?? 0}
        onClose={() => setSelectedItem(null)}
      />
    </PageContainer>
  );
}
