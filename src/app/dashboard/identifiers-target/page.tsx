'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { getAppMeta, type AppCategory } from '@/components/aams/identifiers/identifier-types';
import {
  fetchIdentifiersMonthlyTarget,
  type IdentifierMonthlyTargetItem,
  type MonthlyTargetSummary
} from '@/lib/aams/api/identifiers-monthly-target';
import { IdentifierTargetCard } from '@/components/aams/identifiers-target/IdentifierTargetCard';
import { IdentifierTargetList } from '@/components/aams/identifiers-target/IdentifierTargetList';
import { IdentifierTargetDrawer } from '@/components/aams/identifiers-target/IdentifierTargetDrawer';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  LayoutGrid,
  List,
  RefreshCw,
  Target,
  Users
} from 'lucide-react';

type QuickFilter = 'ALL' | 'NEEDS_DOUBLE' | 'ACHIEVED' | 'AT_RISK' | 'MULTI';
type ViewMode = 'cards' | 'list';

function getCurrentRiyadhMonth(): string {
  const nowRiyadh = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const y = nowRiyadh.getUTCFullYear();
  const m = String(nowRiyadh.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export default function IdentifiersTargetPage() {
  const [searchQuery] = usePageSearch('ابحث باسم المعرّف، الكود، أو المندوب...');

  const [month, setMonth] = useState<string>(getCurrentRiyadhMonth);
  const [selectedWeek, setSelectedWeek] = useState<number>(0); // 0 = full month, 1..4 = week
  const [targetValue, setTargetValue] = useState<string>('460');
  const [workingDaysValue, setWorkingDaysValue] = useState<string>('26');
  const [platformTab, setPlatformTab] = useState<AppCategory>('NINJA');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('ALL');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');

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
      const parsedDays = Math.min(31, Math.max(1, parseInt(workingDaysValue, 10) || 26));
      try {
        const res = await fetchIdentifiersMonthlyTarget({
          month,
          week: selectedWeek,
          target: parsedTarget,
          workingDays: parsedDays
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
    [month, selectedWeek, targetValue, workingDaysValue]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // Platform counts
  const platformCounts = useMemo(() => {
    let ninja = 0;
    let keeta = 0;
    let hunger = 0;
    let toyou = 0;
    let other = 0;

    for (const item of items) {
      const m = getAppMeta(item.app_name);
      if (m.key === 'NINJA') ninja++;
      else if (m.key === 'KEETA') keeta++;
      else if (m.key === 'HUNGER') hunger++;
      else if (m.key === 'TOYOU') toyou++;
      else other++;
    }
    return { all: items.length, ninja, keeta, hunger, toyou, other };
  }, [items]);

  // Items scoped to currently selected platform
  const platformItems = useMemo(() => {
    if (platformTab === 'ALL') return items;
    return items.filter((item) => {
      const m = getAppMeta(item.app_name);
      if (platformTab === 'OTHER') {
        return !['NINJA', 'KEETA', 'HUNGER', 'TOYOU'].includes(m.key);
      }
      return m.key === platformTab;
    });
  }, [items, platformTab]);

  // Dynamic KPIs for the active platform
  const platformStats = useMemo(() => {
    let achieved = 0;
    let onTrack = 0;
    let needsDouble = 0;
    let atRisk = 0;
    let multi = 0;
    let totalOrders = 0;

    for (const item of platformItems) {
      totalOrders += item.total_orders;
      if (item.has_multiple_drivers) multi++;
      if (item.status === 'ACHIEVED') achieved++;
      else if (item.status === 'ON_TRACK') onTrack++;
      else if (item.status === 'NEEDS_DOUBLE') needsDouble++;
      else atRisk++;
    }

    return {
      total: platformItems.length,
      achieved,
      onTrack,
      needsDouble,
      atRisk,
      multi,
      totalOrders
    };
  }, [platformItems]);

  // Final filtered items (Platform + Status + Search), sorted descending by total_orders
  const filteredItems = useMemo(() => {
    return platformItems
      .filter((item) => {
        if (quickFilter === 'MULTI' && !item.has_multiple_drivers) return false;
        if (quickFilter !== 'ALL' && quickFilter !== 'MULTI' && item.status !== quickFilter) {
          return false;
        }
        const q = searchQuery.trim();
        if (!q) return true;
        const driverNames = item.drivers.map((d) => d.name).join(' ');
        return smartMatch(q, [
          item.name,
          item.code,
          item.app_name,
          item.branch,
          item.primary_driver_name || '',
          driverNames
        ]);
      })
      .sort((a, b) => {
        if (b.total_orders !== a.total_orders) return b.total_orders - a.total_orders;
        return (a.name || '').localeCompare(b.name || '', 'ar');
      });
  }, [platformItems, quickFilter, searchQuery]);

  const platformTabs: Array<{ key: AppCategory; label: string; count: number; logo: string }> = [
    { key: 'NINJA', label: 'نينجا', count: platformCounts.ninja, logo: '/ninja.png' },
    { key: 'KEETA', label: 'كيتا', count: platformCounts.keeta, logo: '/keeta.png' },
    { key: 'HUNGER', label: 'هنجر', count: platformCounts.hunger, logo: '/hungerstation.png' },
    ...(platformCounts.toyou > 0
      ? [{ key: 'TOYOU' as const, label: 'تو يو', count: platformCounts.toyou, logo: '/toyou.png' }]
      : []),
    ...(platformCounts.other > 0
      ? [{ key: 'OTHER' as const, label: 'أخرى', count: platformCounts.other, logo: '' }]
      : []),
    { key: 'ALL', label: 'الكل', count: platformCounts.all, logo: '' }
  ];

  const statusTabs: { key: QuickFilter; label: string; count: number }[] = [
    { key: 'ALL', label: 'الكل', count: platformStats.total },
    { key: 'ACHIEVED', label: 'حقق التارجت', count: platformStats.achieved },
    { key: 'NEEDS_DOUBLE', label: 'محتاج دعم (2 مناديب)', count: platformStats.needsDouble },
    { key: 'AT_RISK', label: 'محتاج دعم عاجل', count: platformStats.atRisk },
    { key: 'MULTI', label: 'عليه 2+ مناديب', count: platformStats.multi }
  ];

  return (
    <PageContainer>
      <div className='flex flex-col gap-4 pb-10' dir='rtl'>
        {/* Top Controls Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='flex items-center gap-2 text-xl font-black tracking-tight text-foreground sm:text-2xl'>
              <Target className='h-6 w-6 text-[#e15200]' />
              تارجت المعرّفات ({summary?.target ?? 460} / {summary?.working_days ?? 26} يوم)
            </h1>
            <p className='mt-0.5 text-xs text-muted-foreground'>
              إجمالي طلبات كل يوزر في الشهر + حقق كام وفاضل كام + ترشيح مين يطلع مع مين
              {summary
                ? ` • مر ${summary.elapsed_days} يوم عمل وباقي ${summary.remaining_days} يوم عمل (المعدل ${summary.single_cap} طلب/يوم)`
                : ''}
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Input
              type='month'
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className='h-10 w-38 rounded-xl text-base sm:text-xs'
            />
            <div className='flex h-10 items-center gap-1.5 rounded-xl border bg-card px-3'>
              <span className='text-xs font-bold text-muted-foreground'>التارجت:</span>
              <Input
                type='number'
                min={50}
                max={2000}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className='h-7 w-16 border-0 bg-transparent p-0 text-center text-base font-black focus-visible:ring-0 sm:text-sm'
              />
            </div>
            <div className='flex h-10 items-center gap-1.5 rounded-xl border bg-card px-3'>
              <span className='text-xs font-bold text-muted-foreground'>الأيام:</span>
              <Input
                type='number'
                min={1}
                max={31}
                value={workingDaysValue}
                onChange={(e) => setWorkingDaysValue(e.target.value)}
                className='h-7 w-12 border-0 bg-transparent p-0 text-center text-base font-black focus-visible:ring-0 sm:text-sm'
              />
            </div>
            <Button
              variant='outline'
              size='icon'
              className='size-10 rounded-xl'
              disabled={refreshing}
              onClick={() => void loadData(true)}
              aria-label='تحديث'
            >
              <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
            </Button>
          </div>
        </div>

        {/* Dedicated Platform Tabs (Ninja Default, Keeta, Hunger) + View Mode Toggle */}
        <div className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-2'>
          <div className='flex flex-wrap items-center gap-1.5'>
            {platformTabs.map((tab) => {
              const active = platformTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type='button'
                  onClick={() => {
                    setPlatformTab(tab.key);
                    setQuickFilter('ALL');
                  }}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all active:scale-[0.98]',
                    active
                      ? 'bg-[#e15200] text-white shadow-sm'
                      : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                  )}
                >
                  {tab.logo && (
                    <img
                      src={tab.logo}
                      alt={tab.label}
                      className='size-5 rounded-md bg-white object-contain p-0.5'
                    />
                  )}
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 font-mono text-[11px] font-black',
                      active ? 'bg-white/20 text-white' : 'bg-muted text-foreground'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Cards / List View Toggle */}
          <div className='flex items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-1'>
            <button
              type='button'
              onClick={() => setViewMode('cards')}
              className={cn(
                'flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all',
                viewMode === 'cards'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <LayoutGrid className='size-3.5' />
              <span>كروت</span>
            </button>
            <button
              type='button'
              onClick={() => setViewMode('list')}
              className={cn(
                'flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all',
                viewMode === 'list'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <List className='size-3.5' />
              <span>قائمة</span>
            </button>
          </div>
        </div>

        {/* 4-Week Breakdown Bar (Full Month + Week 1..4) */}
        <div className='flex flex-wrap items-center gap-2 rounded-2xl border border-border/70 bg-card/80 p-2'>
          {[
            {
              w: 0,
              label: `الشهر كامل`,
              sub: `التارجت ${summary?.monthly_target ?? (parseInt(targetValue, 10) || 460)}`
            },
            {
              w: 1,
              label: 'الأسبوع 1',
              sub: `1–7 • تارجت ${summary?.weekly_target ?? Math.floor((parseInt(targetValue, 10) || 460) / 4)}`
            },
            {
              w: 2,
              label: 'الأسبوع 2',
              sub: `8–14 • تارجت ${summary?.weekly_target ?? Math.floor((parseInt(targetValue, 10) || 460) / 4)}`
            },
            {
              w: 3,
              label: 'الأسبوع 3',
              sub: `15–21 • تارجت ${summary?.weekly_target ?? Math.floor((parseInt(targetValue, 10) || 460) / 4)}`
            },
            {
              w: 4,
              label: 'الأسبوع 4',
              sub: `22–نهاية • تارجت ${summary?.weekly_target ?? Math.floor((parseInt(targetValue, 10) || 460) / 4)}`
            }
          ].map((wk) => {
            const active = selectedWeek === wk.w;
            const isNow = wk.w > 0 && summary?.current_week === wk.w;
            return (
              <button
                key={wk.w}
                type='button'
                onClick={() => setSelectedWeek(wk.w)}
                className={cn(
                  'flex flex-1 min-w-[125px] cursor-pointer flex-col items-start rounded-xl border px-3 py-2 text-right transition-all',
                  active
                    ? 'border-[#e15200] bg-[#e15200]/10 text-foreground shadow-xs'
                    : 'border-transparent bg-muted/35 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                )}
              >
                <div className='flex w-full items-center justify-between gap-1.5'>
                  <span className={cn('text-xs font-extrabold', active && 'text-[#e15200]')}>
                    {wk.label}
                  </span>
                  {isNow && (
                    <span className='rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300'>
                      الحالي
                    </span>
                  )}
                </div>
                <span className='mt-0.5 text-[10px] font-semibold opacity-80'>{wk.sub}</span>
              </button>
            );
          })}
        </div>

        {/* 4 Platform-Scoped Summary KPIs */}
        <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
          <button
            type='button'
            onClick={() => setQuickFilter('NEEDS_DOUBLE')}
            className='flex cursor-pointer flex-col gap-1 rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4 text-right transition hover:border-orange-500'
          >
            <span className='flex items-center gap-1.5 text-xs font-bold text-orange-700 dark:text-orange-300'>
              <Flame className='h-4 w-4' />
              تحتاج 2 مناديب الآن
            </span>
            <span className='text-3xl font-black text-orange-600 dark:text-orange-400'>
              {platformStats.needsDouble}
            </span>
            <span className='text-[11px] text-muted-foreground'>اضغط لعرضهم مع الترشيحات</span>
          </button>

          <button
            type='button'
            onClick={() => setQuickFilter('ACHIEVED')}
            className='flex cursor-pointer flex-col gap-1 rounded-2xl border bg-card p-4 text-right transition hover:border-emerald-500/50'
          >
            <span className='flex items-center gap-1.5 text-xs font-semibold text-muted-foreground'>
              <CheckCircle2 className='h-4 w-4 text-emerald-500' />
              حققت الـ {summary?.target ?? 460}
            </span>
            <span className='text-3xl font-black text-emerald-600 dark:text-emerald-400'>
              {platformStats.achieved}
            </span>
            <span className='text-[11px] text-muted-foreground'>مناديبها جاهزين لدعم غيرها</span>
          </button>

          <button
            type='button'
            onClick={() => setQuickFilter('AT_RISK')}
            className='flex cursor-pointer flex-col gap-1 rounded-2xl border bg-card p-4 text-right transition hover:border-rose-500/50'
          >
            <span className='flex items-center gap-1.5 text-xs font-semibold text-muted-foreground'>
              <AlertTriangle className='h-4 w-4 text-rose-500' />
              محتاج دعم عاجل
            </span>
            <span className='text-3xl font-black text-rose-600 dark:text-rose-400'>
              {platformStats.atRisk}
            </span>
            <span className='text-[11px] text-muted-foreground'>اضغط لعرض الحسابات المتأخرة</span>
          </button>

          <button
            type='button'
            onClick={() => setQuickFilter('MULTI')}
            className='flex cursor-pointer flex-col gap-1 rounded-2xl border bg-card p-4 text-right transition hover:border-violet-500/50'
          >
            <span className='flex items-center gap-1.5 text-xs font-semibold text-muted-foreground'>
              <Users className='h-4 w-4 text-violet-500' />
              إجمالي طلبات المنصة
            </span>
            <span className='text-3xl font-black text-foreground'>
              {platformStats.totalOrders.toLocaleString('en-US')}
            </span>
            <span className='text-[11px] text-muted-foreground'>
              {platformStats.multi} يوزر شغال عليه 2+ مناديب
            </span>
          </button>
        </div>

        {/* Status Filter Pills */}
        <div className='flex flex-wrap items-center gap-2'>
          {statusTabs.map((tab) => {
            const active = quickFilter === tab.key;
            return (
              <button
                key={tab.key}
                type='button'
                onClick={() => setQuickFilter(tab.key)}
                className={cn(
                  'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition',
                  active
                    ? 'border-[#e15200] bg-[#e15200] text-white'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 font-mono text-[11px]',
                    active ? 'bg-white/20 text-white' : 'bg-muted text-foreground'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Cards Grid OR List View */}
        {loading ? (
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3'>
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className='h-56 animate-pulse rounded-2xl border bg-muted/40' />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-card p-12 text-center'>
            <AlertTriangle className='h-8 w-8 text-muted-foreground' />
            <p className='text-sm font-bold text-foreground'>لا توجد معرّفات مطابقة للفلتر الحالي</p>
            <p className='text-xs text-muted-foreground'>
              جرّب اختيار منصة أخرى أو الضغط على تبويب "الكل"
            </p>
          </div>
        ) : viewMode === 'cards' ? (
          <div className='grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3'>
            {filteredItems.map((item) => (
              <IdentifierTargetCard
                key={item.identifier_id}
                item={item}
                onSelect={setSelectedItem}
              />
            ))}
          </div>
        ) : (
          <IdentifierTargetList items={filteredItems} onSelect={setSelectedItem} />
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
