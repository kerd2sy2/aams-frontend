'use client';

import React from 'react';
import { Compass, MapPin, RefreshCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { formatShiftOnlineDuration, getSafeAvatarUrl } from '@/components/aams/delegate-map-html';
import type { Branch, EmployeeLocation } from '@/types/aams';

export type DelegateShiftFilter = 'ALL' | 'ACTIVE' | 'OFFLINE' | 'SUSPICIOUS' | 'OUT_OF_ZONE';

export interface DelegateMapStats {
  total: number;
  withGps: number;
  activeShift: number;
  activeWithGps: number;
  suspiciousCount: number;
  outOfZoneCount: number;
}

interface DelegateMapTopBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  filterShift: DelegateShiftFilter;
  onFilterShiftChange: (value: DelegateShiftFilter) => void;
  stats: DelegateMapStats;
  branches: Branch[];
  selectedBranchId: string;
  onSelectBranchId?: (id: string) => void;
  onCenterOnTaif: () => void;
  onRefresh?: () => void;
  isLoading: boolean;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  refreshCountdown: number;
}

export function DelegateMapTopBar({
  search,
  onSearchChange,
  filterShift,
  onFilterShiftChange,
  stats,
  branches,
  selectedBranchId,
  onSelectBranchId,
  onCenterOnTaif,
  onRefresh,
  isLoading,
  autoRefresh,
  onToggleAutoRefresh,
  refreshCountdown
}: DelegateMapTopBarProps) {
  return (
    <div className='absolute top-3 inset-x-3 z-[1000] pointer-events-auto flex flex-wrap items-center justify-between gap-2.5 bg-background/90 backdrop-blur-md p-2.5 rounded-xl border border-border/70 shadow-lg'>
      {/* Left / Start: Stats & Search */}
      <div className='flex flex-wrap items-center gap-2 flex-1 min-w-[280px]'>
        <div className='relative flex-1 min-w-[180px] max-w-xs'>
          <Search className='absolute right-2.5 top-2.5 size-4 text-muted-foreground' />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder='ابحث عن مندوب، هوية، لوحة...'
            className='pr-8 h-9 text-xs bg-background/80'
          />
          {search && (
            <button
              onClick={() => onSearchChange('')}
              className='absolute left-2 top-2 text-xs text-muted-foreground hover:text-foreground'
            >
              ✕
            </button>
          )}
        </div>

        {/* Quick Filter Buttons */}
        <div className='flex items-center gap-1 bg-muted/70 p-0.5 rounded-lg border'>
          <Button
            variant={filterShift === 'ALL' ? 'default' : 'ghost'}
            size='sm'
            className='h-7 text-xs px-2.5 font-bold'
            onClick={() => onFilterShiftChange('ALL')}
          >
            الكل ({stats.total})
          </Button>
          <Button
            variant={filterShift === 'ACTIVE' ? 'default' : 'ghost'}
            size='sm'
            className={cn(
              'h-7 text-xs px-2.5 font-bold',
              filterShift === 'ACTIVE'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'text-emerald-600 dark:text-emerald-400'
            )}
            onClick={() => onFilterShiftChange('ACTIVE')}
          >
            في الشفت ({stats.activeShift})
          </Button>
          {stats.suspiciousCount > 0 && (
            <Button
              variant={filterShift === 'SUSPICIOUS' ? 'default' : 'ghost'}
              size='sm'
              className={cn(
                'h-7 text-xs px-2.5 font-bold',
                filterShift === 'SUSPICIOUS'
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40'
              )}
              onClick={() => onFilterShiftChange('SUSPICIOUS')}
            >
              VPN / موقع وهمي ({stats.suspiciousCount})
            </Button>
          )}
          {stats.outOfZoneCount > 0 && (
            <Button
              variant={filterShift === 'OUT_OF_ZONE' ? 'default' : 'ghost'}
              size='sm'
              className={cn(
                'h-7 text-xs px-2.5 font-bold',
                filterShift === 'OUT_OF_ZONE'
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40'
              )}
              onClick={() => onFilterShiftChange('OUT_OF_ZONE')}
            >
              خارج الطائف ({stats.outOfZoneCount})
            </Button>
          )}
          <Button
            variant={filterShift === 'OFFLINE' ? 'default' : 'ghost'}
            size='sm'
            className='h-7 text-xs px-2 font-bold'
            onClick={() => onFilterShiftChange('OFFLINE')}
          >
            خارج الشفت
          </Button>
        </div>

        {/* Branch Filter */}
        {branches.length > 0 && (
          <select
            value={selectedBranchId}
            onChange={(e) => onSelectBranchId?.(e.target.value)}
            className='h-9 px-2.5 rounded-lg border bg-background text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/20'
          >
            <option value=''>جميع الفروع</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Right / End: Actions & City Focus */}
      <div className='flex items-center gap-2 shrink-0'>
        <Button
          variant='outline'
          size='sm'
          onClick={onCenterOnTaif}
          className='h-8 text-xs font-bold gap-1.5 shadow-2xs'
          title='التركيز على الطائف'
        >
          <Compass className='size-3.5 text-primary' />
          <span>الطائف</span>
        </Button>

        <Button
          variant='outline'
          size='sm'
          onClick={() => onRefresh?.()}
          disabled={isLoading}
          className='h-8 text-xs font-bold gap-1.5 shadow-2xs'
        >
          <RefreshCw className={cn('size-3.5', isLoading && 'animate-spin text-primary')} />
          <span>تحديث</span>
          {autoRefresh && (
            <span className='text-[10px] text-muted-foreground font-mono'>
              ({refreshCountdown}ث)
            </span>
          )}
        </Button>

        <Button
          variant={autoRefresh ? 'secondary' : 'ghost'}
          size='sm'
          onClick={onToggleAutoRefresh}
          className='h-8 text-xs font-bold px-2'
          title={autoRefresh ? 'إيقاف التحديث التلقائي' : 'تشغيل التحديث التلقائي'}
        >
          {autoRefresh ? 'مباشر ⚡' : 'موقوف'}
        </Button>
      </div>
    </div>
  );
}

interface DelegateMapBottomStripProps {
  stats: DelegateMapStats;
  filteredEmployees: EmployeeLocation[];
  selectedEmpId: string | null;
  onSelectDelegate: (emp: EmployeeLocation) => void;
}

export function DelegateMapBottomStrip({
  stats,
  filteredEmployees,
  selectedEmpId,
  onSelectDelegate
}: DelegateMapBottomStripProps) {
  return (
    <div className='absolute bottom-3 inset-x-3 z-[1000] pointer-events-none flex items-end justify-between gap-3'>
      {/* Quick summary pill */}
      <div className='pointer-events-auto bg-background/90 backdrop-blur-md px-3.5 py-2 rounded-xl border shadow-lg flex items-center gap-3 text-xs font-bold'>
        <div className='flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400'>
          <span className='size-2.5 rounded-full bg-emerald-500 animate-pulse' />
          <span>{stats.activeWithGps} مندوب متصل ومتحرك</span>
        </div>
        <span className='text-muted-foreground/40'>|</span>
        <div className='flex items-center gap-1 text-muted-foreground'>
          <MapPin className='size-3.5 text-primary' />
          <span>
            {stats.withGps} على الخريطة من أصل {stats.total}
          </span>
        </div>
      </div>

      {/* Delegates Horizontal Scroll List */}
      {filteredEmployees.length > 0 && (
        <div className='pointer-events-auto flex items-center gap-2 overflow-x-auto max-w-xl p-1.5 bg-background/85 backdrop-blur-md rounded-xl border shadow-lg'>
          {filteredEmployees.slice(0, 10).map((emp) => {
            const isActive = emp.is_shift_active;
            const hasGps = Boolean(emp.latitude && emp.longitude);
            return (
              <button
                key={emp.id}
                onClick={() => onSelectDelegate(emp)}
                className={cn(
                  'flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-bold transition-all shrink-0 hover:bg-muted',
                  selectedEmpId === emp.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border/60 bg-card text-foreground'
                )}
                title={hasGps ? 'انقر للتركيز على المندوب في الخريطة' : 'لم يسجل موقع GPS بعد'}
              >
                <div className='relative size-6 rounded-full overflow-hidden border bg-muted flex items-center justify-center text-[10px]'>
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
                  <span
                    className={cn(
                      'absolute bottom-0 right-0 size-1.5 rounded-full border border-background',
                      isActive ? 'bg-emerald-500' : 'bg-slate-400'
                    )}
                  />
                </div>
                <span className='truncate max-w-[90px]'>{emp.name}</span>
                {isActive && emp.shift_started_at ? (
                  <span className='text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0'>
                    {formatShiftOnlineDuration(emp.shift_started_at)}
                  </span>
                ) : null}
                {hasGps ? (
                  <MapPin className='size-3 text-emerald-500 shrink-0' />
                ) : (
                  <span className='text-[10px] text-muted-foreground opacity-60'>بانتظار GPS</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
