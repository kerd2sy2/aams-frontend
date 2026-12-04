'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { targetWebApi } from '@/lib/aams/target-api';
import { getAvatarInitials } from '@/lib/aams/captain-lookup';
import { smartMatch } from '@/lib/aams/smart-search';
import type { IdentifierPerformance } from '@/types/target';
import {
  Search,
  Check,
  ChevronsUpDown,
  X,
  ExternalLink,
  Plus,
  Bike,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { DashboardLink } from '@/components/aams/dashboard-link';

type AppFilterKey = 'ALL' | 'KEETA' | 'NINJA' | 'HUNGER' | 'TOYOU';

function normalizeAppCategory(appName?: string | null): Exclude<AppFilterKey, 'ALL'> | 'OTHER' {
  const raw = String(appName || '').trim();
  const upper = raw.toUpperCase();
  if (upper.includes('KEETA') || raw.includes('كيتا')) return 'KEETA';
  if (upper.includes('NINJA') || raw.includes('نينجا')) return 'NINJA';
  if (upper.includes('HUNGER') || raw.includes('هنجر') || raw.includes('هنقر')) return 'HUNGER';
  if (upper.includes('TOYOU') || upper.includes('TOYO') || raw.includes('تو يو')) return 'TOYOU';
  return 'OTHER';
}

function getAppMeta(appName?: string | null): {
  key: Exclude<AppFilterKey, 'ALL'> | 'OTHER';
  valueForForm: string;
  label: string;
  logo: string;
  badgeCls: string;
  fallbackChar: string;
} {
  const key = normalizeAppCategory(appName);
  if (key === 'KEETA') {
    return {
      key,
      valueForForm: 'keeta',
      label: 'كيتا',
      logo: '/keeta.png',
      badgeCls: 'border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10',
      fallbackChar: 'ك'
    };
  }
  if (key === 'HUNGER') {
    return {
      key,
      valueForForm: 'hungerstation',
      label: 'هنقرستيشن',
      logo: '/hungerstation.png',
      badgeCls: 'border-yellow-500/40 text-yellow-700 dark:text-yellow-300 bg-yellow-500/10',
      fallbackChar: 'هـ'
    };
  }
  if (key === 'TOYOU') {
    return {
      key,
      valueForForm: 'toyou',
      label: 'تو يو',
      logo: '/toyou.png',
      badgeCls: 'border-sky-500/40 text-sky-700 dark:text-sky-300 bg-sky-500/10',
      fallbackChar: 'ت'
    };
  }
  if (key === 'NINJA') {
    return {
      key,
      valueForForm: 'ninja',
      label: 'نينجا',
      logo: '/ninja.png',
      badgeCls: 'border-purple-500/40 text-purple-700 dark:text-purple-300 bg-purple-500/10',
      fallbackChar: 'ن'
    };
  }
  const clean = String(appName || '').trim();
  return {
    key: 'OTHER',
    valueForForm: clean.toLowerCase() || 'ninja',
    label: clean || 'تطبيق',
    logo: '/app-icon.png',
    badgeCls: 'border-border text-muted-foreground bg-muted/40',
    fallbackChar: 'ت'
  };
}

interface ApplicationIdentifierSelectProps {
  value: string;
  applicationType?: string;
  onChange: (val: string, item?: IdentifierPerformance | null) => void;
  onApplicationTypeChange?: (appType: string) => void;
  currentEmployeeId?: string;
  label?: string;
  className?: string;
}

export function ApplicationIdentifierSelect({
  value,
  applicationType,
  onChange,
  onApplicationTypeChange,
  currentEmployeeId,
  label = 'معرف التطبيق (كيتا / نينجا / هنقرستيشن / تو يو)',
  className
}: ApplicationIdentifierSelectProps) {
  const [identifiers, setIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedAppFilter, setSelectedAppFilter] = useState<AppFilterKey>('ALL');

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    targetWebApi
      .listIdentifiers()
      .then((data) => {
        if (isMounted) {
          setIdentifiers(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        console.error('Failed to load identifiers for select:', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Match currently selected item by BOTH code AND applicationType first so IDs like "13" never collide across apps
  const selectedItem = useMemo(() => {
    if (!value) return null;
    const cleanVal = String(value).trim();
    if (!cleanVal) return null;
    const targetAppCat = applicationType ? normalizeAppCategory(applicationType) : null;

    const codeMatches = (item: IdentifierPerformance) => {
      const itemCode = String(item.code || item.ninja_id || '').trim();
      if (!itemCode) return item.id === cleanVal;
      return itemCode === cleanVal || item.id === cleanVal;
    };

    if (targetAppCat && targetAppCat !== 'OTHER') {
      const exactWithApp = identifiers.find(
        (item) => codeMatches(item) && normalizeAppCategory(item.app_name) === targetAppCat
      );
      if (exactWithApp) return exactWithApp;
    }

    return identifiers.find(codeMatches) || null;
  }, [identifiers, value, applicationType]);

  const counts = useMemo(() => {
    const c = { ALL: identifiers.length, KEETA: 0, NINJA: 0, HUNGER: 0, TOYOU: 0 };
    for (const item of identifiers) {
      const k = normalizeAppCategory(item.app_name);
      if (k in c) c[k as keyof typeof c]++;
    }
    return c;
  }, [identifiers]);

  const filteredList = useMemo(() => {
    const q = search.trim();
    return identifiers
      .filter((item) => {
        const cat = normalizeAppCategory(item.app_name);
        if (selectedAppFilter !== 'ALL' && cat !== selectedAppFilter) return false;
        if (!q) return true;
        return smartMatch(
          q,
          item.name_ar,
          item.name,
          item.name_en,
          item.code,
          item.ninja_id,
          item.mobile,
          item.employee?.name,
          getAppMeta(item.app_name).label
        );
      })
      .slice(0, 150);
  }, [identifiers, search, selectedAppFilter]);

  const handleSelect = (item: IdentifierPerformance) => {
    const code = String(item.code || item.ninja_id || item.id).trim();
    const meta = getAppMeta(item.app_name);
    onChange(code, item);
    if (onApplicationTypeChange) {
      onApplicationTypeChange(meta.valueForForm);
    }
    setOpen(false);
    setSearch('');
  };

  const handleClear = () => {
    onChange('', null);
    setSearch('');
  };

  const handleCustomManualSubmit = () => {
    if (!search.trim()) return;
    onChange(search.trim(), null);
    setOpen(false);
  };

  const selectedMeta = selectedItem ? getAppMeta(selectedItem.app_name) : null;

  return (
    <div className={cn('relative space-y-2', className)} ref={containerRef}>
      <div className='flex items-center justify-between'>
        <Label
          htmlFor='application_id'
          className='flex items-center gap-1.5 text-xs font-semibold text-foreground'
        >
          <Bike className='size-3.5 text-primary' />
          {label}
        </Label>
        <DashboardLink
          href='/dashboard/identifiers'
          target='_blank'
          className='inline-flex items-center gap-1 text-[11px] text-primary hover:underline'
        >
          <ExternalLink className='size-3' />
          سجل المعرفات ({identifiers.length})
        </DashboardLink>
      </div>

      {/* Selected Item Preview or Search Trigger */}
      {selectedItem && selectedMeta ? (
        <div className='flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-2.5'>
          <div className='flex min-w-0 items-center gap-2.5'>
            <div className='relative shrink-0'>
              <Avatar className='size-9 rounded-full border border-primary/20 shadow-xs'>
                {selectedItem.avatar ? (
                  <AvatarImage
                    src={selectedItem.avatar}
                    alt={selectedItem.name_ar || selectedItem.name}
                    className='object-cover'
                  />
                ) : (
                  <AvatarImage
                    src={selectedMeta.logo}
                    alt={selectedMeta.label}
                    className='bg-white object-cover'
                  />
                )}
                <AvatarFallback className='bg-primary/10 text-xs font-bold text-primary'>
                  {getAvatarInitials(
                    selectedItem.name_ar || selectedItem.name,
                    selectedMeta.fallbackChar
                  )}
                </AvatarFallback>
              </Avatar>
              {selectedItem.avatar && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedMeta.logo}
                  alt=''
                  className='absolute -right-0.5 -bottom-0.5 size-4 rounded-full border border-background bg-white object-cover'
                />
              )}
            </div>
            <div className='min-w-0'>
              <div className='flex items-center gap-2'>
                <span className='truncate text-sm font-bold text-foreground'>
                  {selectedItem.name_ar || selectedItem.name || selectedItem.code}
                </span>
                <Badge
                  variant='outline'
                  className={cn('shrink-0 px-1.5 py-0 font-mono text-[10px]', selectedMeta.badgeCls)}
                >
                  {selectedMeta.label}
                </Badge>
              </div>
              <div className='mt-0.5 flex items-center gap-2 text-xs text-muted-foreground'>
                <span className='font-mono font-bold text-primary'>
                  ID: {selectedItem.code || selectedItem.ninja_id}
                </span>
                {selectedItem.name_en && (
                  <span className='font-mono text-[10px] uppercase'>({selectedItem.name_en})</span>
                )}
                {selectedItem.mobile && (
                  <span className='font-mono text-[10px]'>{selectedItem.mobile}</span>
                )}
              </div>
            </div>
          </div>

          <div className='flex shrink-0 items-center gap-1.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='h-7 px-2 text-xs'
              onClick={() => {
                setOpen(true);
                setSearch('');
                if (selectedMeta.key !== 'OTHER') {
                  setSelectedAppFilter(selectedMeta.key);
                }
              }}
            >
              تغيير
            </Button>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className='size-7 text-muted-foreground hover:text-destructive'
              onClick={handleClear}
              title='إلغاء الربط'
            >
              <X className='size-3.5' />
            </Button>
          </div>
        </div>
      ) : (
        <div className='relative'>
          <div
            onClick={() => setOpen(true)}
            className={cn(
              'flex h-11 w-full cursor-pointer items-center justify-between rounded-xl border border-input bg-background px-3 text-sm transition-colors',
              open ? 'border-primary ring-2 ring-primary/20' : 'hover:border-border'
            )}
          >
            <div className='flex items-center gap-2 text-muted-foreground'>
              <Search className='size-4' />
              {value ? (
                <span className='font-mono font-semibold text-foreground'>{value}</span>
              ) : (
                <span className='text-xs'>
                  اختر التطبيق ثم ابحث باسم الكابتن أو رقم المعرف...
                </span>
              )}
            </div>
            <div className='flex items-center gap-1 text-muted-foreground'>
              {value && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  className='size-6 text-muted-foreground hover:text-destructive'
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClear();
                  }}
                >
                  <X className='size-3.5' />
                </Button>
              )}
              <ChevronsUpDown className='size-4 opacity-50' />
            </div>
          </div>
        </div>
      )}

      {/* Floating Searchable Dropdown Popover */}
      {open && (
        <div className='animate-in fade-in-0 zoom-in-95 absolute top-full right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-2xl border border-border bg-popover shadow-xl duration-100'>
          {/* App Selector Strip + Search */}
          <div className='space-y-2 border-b border-border/60 bg-muted/25 p-2.5'>
            <div className='flex flex-wrap items-center gap-1.5'>
              {(
                [
                  { key: 'ALL', label: `الكل (${counts.ALL})`, logo: null },
                  { key: 'KEETA', label: `كيتا (${counts.KEETA})`, logo: '/keeta.png' },
                  { key: 'NINJA', label: `نينجا (${counts.NINJA})`, logo: '/ninja.png' },
                  { key: 'HUNGER', label: `هنقرستيشن (${counts.HUNGER})`, logo: '/hungerstation.png' },
                  ...(counts.TOYOU > 0
                    ? [{ key: 'TOYOU' as const, label: `تو يو (${counts.TOYOU})`, logo: '/toyou.png' }]
                    : [])
                ] as const
              ).map((tab) => {
                const active = selectedAppFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type='button'
                    onClick={() => setSelectedAppFilter(tab.key)}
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
              <Search className='absolute top-2.5 right-2.5 size-4 text-muted-foreground' />
              <Input
                autoFocus
                placeholder='اكتب الاسم أو رقم المعرف...'
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className='h-9 rounded-xl bg-background pr-9 text-xs'
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filteredList.length > 0) {
                      handleSelect(filteredList[0]);
                    } else if (search.trim()) {
                      handleCustomManualSubmit();
                    }
                  } else if (e.key === 'Escape') {
                    setOpen(false);
                  }
                }}
              />
              {search && (
                <button
                  type='button'
                  onClick={() => setSearch('')}
                  className='absolute top-2.5 left-2.5 text-muted-foreground hover:text-foreground'
                >
                  <X className='size-3.5' />
                </button>
              )}
            </div>
          </div>

          {/* Results List */}
          <div className='max-h-64 divide-y divide-border/30 overflow-y-auto p-1'>
            {loading ? (
              <div className='py-8 text-center text-xs text-muted-foreground'>
                جاري تحميل قائمة المعرفات...
              </div>
            ) : filteredList.length === 0 ? (
              <div className='space-y-2 px-3 py-6 text-center'>
                <p className='text-xs text-muted-foreground'>
                  لم يتم العثور على معرّف يطابق &quot;{search}&quot;
                </p>
                {search.trim() && (
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={handleCustomManualSubmit}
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
                const isSelected = selectedItem?.id === item.id;
                const isLinkedOther =
                  item.employee_id && item.employee_id !== currentEmployeeId && item.employee;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    className={cn(
                      'flex cursor-pointer items-center justify-between rounded-xl p-2 text-xs transition-colors',
                      isSelected ? 'bg-primary/10 font-bold text-primary' : 'hover:bg-muted/50'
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
                          <AvatarFallback className='bg-muted text-[10px] font-bold text-muted-foreground'>
                            {getAvatarInitials(item.name_ar || item.name, meta.fallbackChar)}
                          </AvatarFallback>
                        </Avatar>
                        {item.avatar && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={meta.logo}
                            alt=''
                            className='absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border border-background bg-white object-cover'
                          />
                        )}
                      </div>

                      <div className='min-w-0'>
                        <div className='flex items-center gap-1.5'>
                          <span className='truncate font-semibold text-foreground'>
                            {item.name_ar || item.name || item.code}
                          </span>
                          {item.name_en && (
                            <span className='truncate font-mono text-[10px] text-muted-foreground uppercase'>
                              ({item.name_en})
                            </span>
                          )}
                        </div>
                        <div className='mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground'>
                          <span className='font-mono font-bold text-foreground'>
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
                      {isSelected && <Check className='size-4 text-primary' />}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {search.trim() && (
            <div className='flex items-center justify-between border-t border-border/60 bg-muted/30 p-2 text-[11px]'>
              <span className='text-muted-foreground'>معرّف يدوي:</span>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={handleCustomManualSubmit}
                className='h-6 gap-1 text-xs font-medium text-primary'
              >
                استخدام &quot;{search.trim()}&quot;
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
