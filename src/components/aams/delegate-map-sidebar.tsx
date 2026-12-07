'use client';

import React from 'react';
import {
  Search,
  MapPin,
  Route,
  RefreshCw,
  ShieldAlert,
  Users,
  Bike,
  Clock,
  ChevronRight,
  WifiOff
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Branch, EmployeeLocation, GatheringZone } from '@/types/aams';
import {
  formatShiftOnlineDuration,
  getLocationFreshness,
  getSafeAvatarUrl
} from '@/components/aams/delegate-map-html';
import type {
  DelegateMapStats,
  DelegateShiftFilter
} from '@/components/aams/delegate-map-controls';

interface DelegateMapSidebarProps {
  employees: EmployeeLocation[];
  gatherings: GatheringZone[];
  branches: Branch[];
  stats: DelegateMapStats;
  search: string;
  onSearchChange: (val: string) => void;
  filterShift: DelegateShiftFilter;
  onFilterShiftChange: (f: DelegateShiftFilter) => void;
  selectedBranchId: string;
  onSelectBranchId?: (id: string) => void;
  selectedEmpId: string | null;
  onSelectDelegate: (emp: EmployeeLocation) => void;
  onShowRoute: (emp: EmployeeLocation) => void;
  onFocusGathering: (zone: GatheringZone) => void;
  onRefresh?: () => void;
  isLoading: boolean;
  nowMs?: number;
  onCollapse: () => void;
}

export function DelegateMapSidebar({
  employees,
  gatherings,
  branches,
  stats,
  search,
  onSearchChange,
  filterShift,
  onFilterShiftChange,
  selectedBranchId,
  onSelectBranchId,
  selectedEmpId,
  onSelectDelegate,
  onShowRoute,
  onFocusGathering,
  onRefresh,
  isLoading,
  nowMs = Date.now(),
  onCollapse
}: DelegateMapSidebarProps) {
  return (
    <aside className='flex h-full w-80 shrink-0 flex-col border-l border-border bg-card'>
      {/* Sidebar Header */}
      <div className='flex items-center justify-between gap-2 border-b border-border px-3.5 py-3'>
        <div className='flex items-center gap-2'>
          <div className='flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary'>
            <Users className='size-4' />
          </div>
          <div>
            <h2 className='text-sm font-extrabold leading-tight'>المناديب على الخريطة</h2>
            <p className='text-[11px] font-medium text-muted-foreground'>
              {stats.activeWithGps} متصل حي · {stats.total} إجمالي
            </p>
          </div>
        </div>
        <div className='flex items-center gap-1'>
          {onRefresh && (
            <button
              type='button'
              onClick={onRefresh}
              disabled={isLoading}
              title='تحديث المواقع'
              className='flex size-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted'
            >
              <RefreshCw className={cn('size-3.5', isLoading && 'animate-spin')} />
            </button>
          )}
          <button
            type='button'
            onClick={onCollapse}
            title='إخفاء القائمة'
            className='flex size-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted'
          >
            <ChevronRight className='size-4' />
          </button>
        </div>
      </div>

      {/* Search & Branch Filter */}
      <div className='space-y-2 border-b border-border p-3'>
        <div className='relative'>
          <Search className='pointer-events-none absolute right-2.5 top-2.5 size-3.5 text-muted-foreground' />
          <input
            type='text'
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder='ابحث بالاسم، الجوال، اللوحة...'
            className='h-8 w-full rounded-lg border border-border bg-background pr-8 pl-2.5 text-xs font-medium outline-none focus:border-primary'
          />
        </div>

        {branches.length > 1 && onSelectBranchId && (
          <select
            value={selectedBranchId}
            onChange={(e) => onSelectBranchId(e.target.value)}
            className='h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs font-semibold outline-none focus:border-primary'
          >
            <option value=''>جميع الفروع</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}

        {/* Quick Status Filter Pills */}
        <div className='grid grid-cols-3 gap-1.5'>
          <button
            type='button'
            onClick={() => onFilterShiftChange('ALL')}
            className={cn(
              'rounded-lg py-1.5 text-[11px] font-bold transition-colors',
              filterShift === 'ALL'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted/70 text-muted-foreground hover:bg-muted'
            )}
          >
            الكل ({stats.total})
          </button>
          <button
            type='button'
            onClick={() => onFilterShiftChange('ACTIVE')}
            className={cn(
              'rounded-lg py-1.5 text-[11px] font-bold transition-colors',
              filterShift === 'ACTIVE'
                ? 'bg-emerald-600 text-white'
                : 'bg-muted/70 text-muted-foreground hover:bg-muted'
            )}
          >
            نشط ({stats.activeShift})
          </button>
          <button
            type='button'
            onClick={() => onFilterShiftChange('SUSPICIOUS')}
            className={cn(
              'rounded-lg py-1.5 text-[11px] font-bold transition-colors',
              filterShift === 'SUSPICIOUS'
                ? 'bg-red-600 text-white'
                : 'bg-muted/70 text-muted-foreground hover:bg-muted'
            )}
          >
            VPN ({stats.suspiciousCount})
          </button>
        </div>

        {gatherings.length > 0 && (
          <button
            type='button'
            onClick={() => onFocusGathering(gatherings[0])}
            className='flex w-full items-center justify-between rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5 text-[11px] font-extrabold text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300'
          >
            <span className='flex items-center gap-1.5'>
              <span className='size-2 rounded-full bg-red-600 animate-ping' />
              رصد {gatherings.length} تجمع نشط
            </span>
            <span>عرض ←</span>
          </button>
        )}
      </div>

      {/* Scrollable Delegates List */}
      <div className='flex-1 overflow-y-auto p-2.5 space-y-2'>
        {employees.length === 0 ? (
          <div className='flex flex-col items-center justify-center py-12 text-center text-xs text-muted-foreground'>
            <MapPin className='mb-2 size-7 opacity-30' />
            <p className='font-bold'>لا يوجد مناديب مطابقون للفلتر</p>
          </div>
        ) : (
          employees.map((emp) => {
            const freshness = getLocationFreshness(emp, nowMs);
            const { hasGps, isLiveOnline, isDisconnected, ageLabelAr } = freshness;
            const isSelected = selectedEmpId === emp.id;
            const isSuspicious = Boolean(emp.is_vpn || emp.is_mock_location);
            const onlineStr =
              emp.is_shift_active && isLiveOnline
                ? formatShiftOnlineDuration(emp.shift_started_at)
                : '';

            return (
              <div
                key={emp.id}
                onClick={() => onSelectDelegate(emp)}
                className={cn(
                  'cursor-pointer rounded-xl border p-2.5 transition-all hover:border-primary/50 hover:bg-muted/40',
                  isSelected
                    ? 'border-primary bg-primary/5 shadow-sm'
                    : isSuspicious
                      ? 'border-red-300/80 bg-red-50/40 dark:border-red-900/60 dark:bg-red-950/20'
                      : emp.is_shift_active && isDisconnected
                        ? 'border-amber-300/80 bg-amber-50/30 dark:border-amber-800/60 dark:bg-amber-950/15'
                        : 'border-border/70 bg-background'
                )}
              >
                <div className='flex items-center gap-2.5'>
                  <div
                    className='relative size-10 shrink-0 rounded-full border-2 overflow-hidden bg-muted'
                    style={{
                      borderColor: isSuspicious
                        ? '#ef4444'
                        : isLiveOnline
                          ? '#10b981'
                          : emp.is_shift_active
                            ? '#f59e0b'
                            : '#94a3b8'
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getSafeAvatarUrl(emp.personal_image, emp.name)}
                      alt={emp.name}
                      className='size-full object-cover'
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name)}&background=0284c7&color=ffffff&bold=true&size=64&rounded=true`;
                      }}
                    />
                  </div>

                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center justify-between gap-1'>
                      <p className='truncate text-xs font-extrabold text-foreground'>{emp.name}</p>
                      {isSuspicious ? (
                        <span className='inline-flex shrink-0 items-center gap-0.5 rounded-md bg-red-100 px-1.5 py-0.5 text-[10px] font-extrabold text-red-700 dark:bg-red-950 dark:text-red-300'>
                          <ShieldAlert className='size-3' />
                          {emp.is_vpn ? 'VPN' : 'وهمي'}
                        </span>
                      ) : isLiveOnline ? (
                        <span className='inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'>
                          <span className='size-1.5 rounded-full bg-emerald-500' />
                          متصل الآن
                        </span>
                      ) : isDisconnected ? (
                        <span className='inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'>
                          <WifiOff className='size-3' />
                          منقطع
                        </span>
                      ) : (
                        <span className='shrink-0 text-[10px] font-semibold text-muted-foreground'>
                          بانتظار GPS
                        </span>
                      )}
                    </div>

                    <div className='mt-1 flex flex-wrap items-center gap-2 text-[10.5px] text-muted-foreground'>
                      {emp.motorcycle_number && (
                        <span className='inline-flex items-center gap-1 font-semibold'>
                          <Bike className='size-3 text-primary' />
                          {emp.motorcycle_number}
                        </span>
                      )}
                      {onlineStr ? (
                        <span className='inline-flex items-center gap-0.5 font-bold text-emerald-600 dark:text-emerald-400'>
                          <Clock className='size-3' />
                          {onlineStr}
                        </span>
                      ) : isDisconnected && ageLabelAr ? (
                        <span className='inline-flex items-center gap-0.5 font-bold text-amber-700 dark:text-amber-400'>
                          <Clock className='size-3' />
                          منذ {ageLabelAr}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div className='mt-2 flex items-center gap-1.5 border-t border-border/50 pt-2'>
                  <button
                    type='button'
                    disabled={!hasGps}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDelegate(emp);
                    }}
                    className='flex flex-1 items-center justify-center gap-1 rounded-lg bg-muted/80 py-1 text-[11px] font-bold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-40'
                  >
                    <MapPin className='size-3' />
                    موقعه
                  </button>
                  <button
                    type='button'
                    onClick={(e) => {
                      e.stopPropagation();
                      onShowRoute(emp);
                    }}
                    className='flex flex-1 items-center justify-center gap-1 rounded-lg bg-orange-500/10 py-1 text-[11px] font-bold text-orange-600 transition-colors hover:bg-orange-600 hover:text-white dark:text-orange-400'
                  >
                    <Route className='size-3' />
                    خط السير
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
