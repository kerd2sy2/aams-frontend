'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { targetWebApi } from '@/lib/aams/target-api';
import { getAvatarInitials } from '@/lib/aams/captain-lookup';
import { smartMatch } from '@/lib/aams/smart-search';
import type { IdentifierPerformance } from '@/types/target';
import { Search, ChevronsUpDown, X, ExternalLink, Bike } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { getAppMeta, normalizeAppCategory, type AppFilterKey } from './application-identifier-meta';
import { ApplicationIdentifierDropdown } from './application-identifier-dropdown';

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
          className='text-foreground flex items-center gap-1.5 text-xs font-semibold'
        >
          <Bike className='text-primary size-3.5' />
          {label}
        </Label>
        <DashboardLink
          href='/dashboard/identifiers'
          target='_blank'
          className='text-primary inline-flex items-center gap-1 text-[11px] hover:underline'
        >
          <ExternalLink className='size-3' />
          سجل المعرفات ({identifiers.length})
        </DashboardLink>
      </div>

      {/* Selected Item Preview or Search Trigger */}
      {selectedItem && selectedMeta ? (
        <div className='border-primary/30 bg-primary/5 flex items-center justify-between gap-3 rounded-xl border p-2.5'>
          <div className='flex min-w-0 items-center gap-2.5'>
            <div className='relative shrink-0'>
              <Avatar className='border-primary/20 size-9 rounded-full border shadow-xs'>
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
                <AvatarFallback className='bg-primary/10 text-primary text-xs font-bold'>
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
                  className='border-background absolute -right-0.5 -bottom-0.5 size-4 rounded-full border bg-white object-cover'
                />
              )}
            </div>
            <div className='min-w-0'>
              <div className='flex items-center gap-2'>
                <span className='text-foreground truncate text-sm font-bold'>
                  {selectedItem.name_ar || selectedItem.name || selectedItem.code}
                </span>
                <Badge
                  variant='outline'
                  className={cn(
                    'shrink-0 px-1.5 py-0 font-mono text-[10px]',
                    selectedMeta.badgeCls
                  )}
                >
                  {selectedMeta.label}
                </Badge>
              </div>
              <div className='text-muted-foreground mt-0.5 flex items-center gap-2 text-xs'>
                <span className='text-primary font-mono font-bold'>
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
              className='text-muted-foreground hover:text-destructive size-7'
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
              'border-input bg-background flex h-11 w-full cursor-pointer items-center justify-between rounded-xl border px-3 text-sm transition-colors',
              open ? 'border-primary ring-primary/20 ring-2' : 'hover:border-border'
            )}
          >
            <div className='text-muted-foreground flex items-center gap-2'>
              <Search className='size-4' />
              {value ? (
                <span className='text-foreground font-mono font-semibold'>{value}</span>
              ) : (
                <span className='text-xs'>اختر التطبيق ثم ابحث باسم الكابتن أو رقم المعرف...</span>
              )}
            </div>
            <div className='text-muted-foreground flex items-center gap-1'>
              {value && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  className='text-muted-foreground hover:text-destructive size-6'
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
        <ApplicationIdentifierDropdown
          counts={counts}
          selectedAppFilter={selectedAppFilter}
          onSelectAppFilter={setSelectedAppFilter}
          search={search}
          onSearchChange={setSearch}
          loading={loading}
          filteredList={filteredList}
          selectedItemId={selectedItem?.id}
          currentEmployeeId={currentEmployeeId}
          onSelect={handleSelect}
          onManualSubmit={handleCustomManualSubmit}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
