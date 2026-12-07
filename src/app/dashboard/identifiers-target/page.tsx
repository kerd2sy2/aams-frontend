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
import { AlertTriangle, LayoutGrid, List, RefreshCw, Target } from 'lucide-react';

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
  const [viewMode, setViewMode] = useState<ViewMode>('list');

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

  // Items scoped to currently selected platform + search, sorted descending by total_orders
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim();
    return items
      .filter((item) => {
        if (platformTab !== 'ALL') {
          const m = getAppMeta(item.app_name);
          if (platformTab === 'OTHER') {
            if (['NINJA', 'KEETA', 'HUNGER', 'TOYOU'].includes(m.key)) return false;
          } else if (m.key !== platformTab) {
            return false;
          }
        }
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
        if (Boolean(a.is_blocked) !== Boolean(b.is_blocked)) {
          return a.is_blocked ? 1 : -1;
        }
        if (b.total_orders !== a.total_orders) return b.total_orders - a.total_orders;
        return (a.name || '').localeCompare(b.name || '', 'ar');
      });
  }, [items, platformTab, searchQuery]);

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

  const weekTabs = [
    { w: 0, label: 'الشهر كامل' },
    { w: 1, label: 'الأسبوع 1' },
    { w: 2, label: 'الأسبوع 2' },
    { w: 3, label: 'الأسبوع 3' },
    { w: 4, label: 'الأسبوع 4' }
  ];

  return (
    <PageContainer>
      <div className='flex flex-col gap-3.5 pb-10' dir='rtl'>
        {/* Top Controls Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2'>
            <Target className='h-5 w-5 text-[#e15200]' />
            <h1 className='text-lg font-black tracking-tight text-foreground sm:text-xl'>
              تارجت المعرّفات ({summary?.target ?? 460}
              {selectedWeek === 0
                ? ` / ${summary?.working_days ?? 26} يوم`
                : ` • الأسبوع ${selectedWeek}`}
              )
            </h1>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Input
              type='month'
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className='h-9 w-36 rounded-xl text-base sm:text-xs'
            />
            <div className='flex h-9 items-center gap-1 rounded-xl border bg-card px-2.5'>
              <span className='text-xs font-bold text-muted-foreground'>التارجت:</span>
              <Input
                type='number'
                min={50}
                max={2000}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                className='h-7 w-14 border-0 bg-transparent p-0 text-center text-sm font-black focus-visible:ring-0'
              />
            </div>
            <div className='flex h-9 items-center gap-1 rounded-xl border bg-card px-2.5'>
              <span className='text-xs font-bold text-muted-foreground'>الأيام:</span>
              <Input
                type='number'
                min={1}
                max={31}
                value={workingDaysValue}
                onChange={(e) => setWorkingDaysValue(e.target.value)}
                className='h-7 w-10 border-0 bg-transparent p-0 text-center text-sm font-black focus-visible:ring-0'
              />
            </div>
            <Button
              variant='outline'
              size='icon'
              className='size-9 rounded-xl'
              disabled={refreshing}
              onClick={() => void loadData(true)}
              aria-label='تحديث'
            >
              <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
            </Button>
          </div>
        </div>

        {/* Platform Tabs */}
        <div className='flex flex-wrap items-center gap-1.5'>
          {platformTabs.map((tab) => {
            const active = platformTab === tab.key;
            return (
              <button
                key={tab.key}
                type='button'
                onClick={() => setPlatformTab(tab.key)}
                className={cn(
                  'flex min-h-9 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition-all active:scale-[0.98]',
                  active
                    ? 'border-[#e15200] bg-[#e15200] text-white shadow-xs'
                    : 'border-border/80 bg-card text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                )}
              >
                {tab.logo && (
                  <img
                    src={tab.logo}
                    alt={tab.label}
                    className='size-4 rounded bg-white object-contain p-0.5'
                  />
                )}
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 font-mono text-[11px] font-black',
                    active ? 'bg-white/20 text-white' : 'bg-muted text-foreground'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Single Toolbar: 4 Weeks Selector NEXT TO Cards / List Toggle */}
        <div className='flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card p-2'>
          <div className='flex flex-wrap items-center gap-1'>
            {weekTabs.map((wk) => {
              const active = selectedWeek === wk.w;
              const isNow = wk.w > 0 && summary?.current_week === wk.w;
              return (
                <button
                  key={wk.w}
                  type='button'
                  onClick={() => setSelectedWeek(wk.w)}
                  className={cn(
                    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-extrabold transition-all',
                    active
                      ? 'bg-[#e15200] text-white shadow-xs'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span>{wk.label}</span>
                  {isNow && (
                    <span
                      className={cn(
                        'size-1.5 rounded-full',
                        active ? 'bg-white' : 'bg-emerald-500'
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className='flex items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-1'>
            <button
              type='button'
              onClick={() => setViewMode('cards')}
              className={cn(
                'flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all',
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
                'flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all',
                viewMode === 'list'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <List className='size-3.5' />
              <span>جدول</span>
            </button>
          </div>
        </div>

        {/* Cards Grid OR Table View */}
        {loading ? (
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3'>
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className='h-48 animate-pulse rounded-2xl border bg-muted/40' />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-card p-12 text-center'>
            <AlertTriangle className='h-8 w-8 text-muted-foreground' />
            <p className='text-sm font-bold text-foreground'>لا توجد معرّفات في هذه المنصة</p>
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
