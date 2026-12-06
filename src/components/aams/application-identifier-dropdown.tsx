'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getAvatarInitials } from '@/lib/aams/captain-lookup';
import type { IdentifierPerformance } from '@/types/target';
import { Search, Check, X, Plus, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getAppMeta, type AppFilterKey } from './application-identifier-meta';

interface ApplicationIdentifierDropdownProps {
  counts: Record<AppFilterKey, number>;
  selectedAppFilter: AppFilterKey;
  onSelectAppFilter: (key: AppFilterKey) => void;
  search: string;
  onSearchChange: (val: string) => void;
  loading: boolean;
  filteredList: IdentifierPerformance[];
  selectedItemId?: string;
  currentEmployeeId?: string;
  onSelect: (item: IdentifierPerformance) => void;
  onManualSubmit: () => void;
  onClose: () => void;
}

export function ApplicationIdentifierDropdown({
  counts,
  selectedAppFilter,
  onSelectAppFilter,
  search,
  onSearchChange,
  loading,
  filteredList,
  selectedItemId,
  currentEmployeeId,
  onSelect,
  onManualSubmit,
  onClose
}: ApplicationIdentifierDropdownProps) {
  const filterTabs = [
    { key: 'ALL' as const, label: `الكل (${counts.ALL})`, logo: null },
    { key: 'KEETA' as const, label: `كيتا (${counts.KEETA})`, logo: '/keeta.png' },
    { key: 'NINJA' as const, label: `نينجا (${counts.NINJA})`, logo: '/ninja.png' },
    { key: 'HUNGER' as const, label: `هنقرستيشن (${counts.HUNGER})`, logo: '/hungerstation.png' },
    ...(counts.TOYOU > 0
      ? [{ key: 'TOYOU' as const, label: `تو يو (${counts.TOYOU})`, logo: '/toyou.png' }]
      : [])
  ];

  return (
    <div className='animate-in fade-in-0 zoom-in-95 border-border bg-popover absolute top-full right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-2xl border shadow-xl duration-100'>
      {/* App Selector Strip + Search */}
      <div className='border-border/60 bg-muted/25 space-y-2 border-b p-2.5'>
        <div className='flex flex-wrap items-center gap-1.5'>
          {filterTabs.map((tab) => {
            const active = selectedAppFilter === tab.key;
            return (
              <button
                key={tab.key}
                type='button'
                onClick={() => onSelectAppFilter(tab.key)}
                className={cn(
                  'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[11px] font-bold transition-colors',
                  active
                    ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                    : 'bg-background text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.logo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={tab.logo}
                    alt=''
                    className='size-4 rounded-full bg-white object-cover'
                  />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className='relative'>
          <Search className='text-muted-foreground absolute top-2.5 right-2.5 size-4' />
          <Input
            autoFocus
            placeholder='اكتب الاسم أو رقم المعرف...'
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className='bg-background h-9 rounded-xl pr-9 text-xs'
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (filteredList.length > 0) {
                  onSelect(filteredList[0]);
                } else if (search.trim()) {
                  onManualSubmit();
                }
              } else if (e.key === 'Escape') {
                onClose();
              }
            }}
          />
          {search && (
            <button
              type='button'
              onClick={() => onSearchChange('')}
              className='text-muted-foreground hover:text-foreground absolute top-2.5 left-2.5'
            >
              <X className='size-3.5' />
            </button>
          )}
        </div>
      </div>

      {/* Results List */}
      <div className='divide-border/30 max-h-64 divide-y overflow-y-auto p-1'>
        {loading ? (
          <div className='text-muted-foreground py-8 text-center text-xs'>
            جاري تحميل قائمة المعرفات...
          </div>
        ) : filteredList.length === 0 ? (
          <div className='space-y-2 px-3 py-6 text-center'>
            <p className='text-muted-foreground text-xs'>
              لم يتم العثور على معرّف يطابق &quot;{search}&quot;
            </p>
            {search.trim() && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={onManualSubmit}
                className='mx-auto gap-1.5 text-xs'
              >
                <Plus className='size-3.5' />
                استخدام &quot;{search.trim()}&quot; كمعرّف جديد يدوي
              </Button>
            )}
          </div>
        ) : (
          filteredList.map((item) => {
            const meta = getAppMeta(item.app_name);
            const isSelected = selectedItemId === item.id;
            const isLinkedOther =
              item.employee_id && item.employee_id !== currentEmployeeId && item.employee;

            return (
              <div
                key={item.id}
                onClick={() => onSelect(item)}
                className={cn(
                  'flex cursor-pointer items-center justify-between rounded-xl p-2 text-xs transition-colors',
                  isSelected ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-muted/50'
                )}
              >
                <div className='flex min-w-0 items-center gap-2.5'>
                  <div className='relative shrink-0'>
                    <Avatar className='size-8 rounded-full border shadow-2xs'>
                      {item.avatar ? (
                        <AvatarImage
                          src={item.avatar}
                          alt={item.name_ar || item.name}
                          className='object-cover'
                        />
                      ) : (
                        <AvatarImage
                          src={meta.logo}
                          alt={meta.label}
                          className='bg-white object-cover'
                        />
                      )}
                      <AvatarFallback className='bg-muted text-muted-foreground text-[10px] font-bold'>
                        {getAvatarInitials(item.name_ar || item.name, meta.fallbackChar)}
                      </AvatarFallback>
                    </Avatar>
                    {item.avatar && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={meta.logo}
                        alt=''
                        className='border-background absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border bg-white object-cover'
                      />
                    )}
                  </div>

                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5'>
                      <span className='text-foreground truncate font-semibold'>
                        {item.name_ar || item.name || item.code}
                      </span>
                      {item.name_en && (
                        <span className='text-muted-foreground truncate font-mono text-[10px] uppercase'>
                          ({item.name_en})
                        </span>
                      )}
                    </div>
                    <div className='text-muted-foreground mt-0.5 flex items-center gap-2 text-[11px]'>
                      <span className='text-foreground font-mono font-bold'>
                        ID: {item.code || item.ninja_id}
                      </span>
                      {item.mobile && <span className='font-mono'>{item.mobile}</span>}
                      {isLinkedOther && (
                        <span className='flex items-center gap-0.5 text-[10px] text-amber-600 dark:text-amber-400'>
                          <AlertCircle className='size-2.5' />
                          مربوط: {item.employee?.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className='flex shrink-0 items-center gap-2'>
                  <Badge
                    variant='outline'
                    className={cn('px-1.5 py-0 text-[9px] font-semibold', meta.badgeCls)}
                  >
                    {meta.label}
                  </Badge>
                  {isSelected && <Check className='text-primary size-4' />}
                </div>
              </div>
            );
          })
        )}
      </div>

      {search.trim() && (
        <div className='border-border/60 bg-muted/30 flex items-center justify-between border-t p-2 text-[11px]'>
          <span className='text-muted-foreground'>معرّف يدوي:</span>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={onManualSubmit}
            className='text-primary h-6 gap-1 text-xs font-medium'
          >
            استخدام &quot;{search.trim()}&quot;
          </Button>
        </div>
      )}
    </div>
  );
}
