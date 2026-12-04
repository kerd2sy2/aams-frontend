'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { smartMatch } from '@/lib/aams/smart-search';
import { cn } from '@/lib/utils';
import { Check, ChevronDown, Search, Sparkles } from 'lucide-react';

export type AppBrandKey = 'keeta' | 'ninja' | 'hungerstation' | 'toyou' | 'other';

export interface ManualIdentifierOption {
  value: string; // `${appType}||${code}`
  code: string;
  appType: string;
  appKey: AppBrandKey;
  appLabel: string;
  accountName: string;
  avatar?: string;
  employeeId: string;
}

export const APP_BRANDS: Array<{
  key: Exclude<AppBrandKey, 'other'>;
  label: string;
  logo: string;
  ringCls: string;
}> = [
  { key: 'keeta', label: 'كيتا', logo: '/keeta.png', ringCls: 'border-amber-400/70 bg-amber-500/10' },
  { key: 'ninja', label: 'نينجا', logo: '/ninja.png', ringCls: 'border-purple-400/70 bg-purple-500/10' },
  {
    key: 'hungerstation',
    label: 'هنقرستيشن',
    logo: '/hungerstation.png',
    ringCls: 'border-yellow-500/70 bg-yellow-500/10'
  },
  { key: 'toyou', label: 'تو يو', logo: '/toyou.png', ringCls: 'border-sky-400/70 bg-sky-500/10' }
];

export function resolveAppBrandKey(app?: string | null): AppBrandKey {
  const raw = String(app || '').trim();
  const upper = raw.toUpperCase();
  if (upper.includes('KEETA') || raw.includes('كيتا')) return 'keeta';
  if (upper.includes('NINJA') || raw.includes('نينجا')) return 'ninja';
  if (upper.includes('HUNGER') || raw.includes('هنجر') || raw.includes('هنقر')) {
    return 'hungerstation';
  }
  if (upper.includes('TOYOU') || upper.includes('TOYO') || raw.includes('تو يو')) return 'toyou';
  return 'other';
}

export function getAppBrandLogo(app?: string | null): string {
  const key = resolveAppBrandKey(app);
  const found = APP_BRANDS.find((b) => b.key === key);
  return found?.logo || '/app-icon.png';
}

function IdentifierAvatar({
  avatar,
  appType,
  alt,
  size = 'md'
}: {
  avatar?: string;
  appType?: string;
  alt: string;
  size?: 'sm' | 'md';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const appLogo = getAppBrandLogo(appType);
  const hasAvatar = Boolean(avatar?.trim()) && !imgFailed;
  const boxCls = size === 'sm' ? 'size-7' : 'size-10';
  const badgeCls = size === 'sm' ? 'size-3.5' : 'size-4.5';

  return (
    <div className={cn('relative shrink-0', boxCls)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={hasAvatar ? avatar : appLogo}
        alt={alt}
        referrerPolicy='no-referrer'
        onError={() => {
          if (hasAvatar) setImgFailed(true);
        }}
        className='size-full rounded-full border border-border/80 bg-white object-cover'
      />
      {hasAvatar && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={appLogo}
          alt=''
          className={cn(
            'absolute -right-0.5 -bottom-0.5 rounded-full border border-background bg-white object-cover shadow-xs',
            badgeCls
          )}
        />
      )}
    </div>
  );
}

export function ManualIdentifierTrigger({
  rowAppType,
  rowAppId,
  matchedOption,
  appLabel,
  isDifferentFromDefault,
  onClick
}: {
  rowAppType: string;
  rowAppId: string;
  matchedOption?: ManualIdentifierOption;
  appLabel: string;
  isDifferentFromDefault: boolean;
  onClick: () => void;
}) {
  const hasSelection = Boolean(rowAppId || rowAppType);
  const displayName = matchedOption?.accountName || (hasSelection ? appLabel : 'اختر التطبيق والمعرف');
  const displayCode = matchedOption?.code || rowAppId;

  return (
    <button
      type='button'
      onClick={onClick}
      className={cn(
        'group flex h-9 w-full min-w-[135px] max-w-[168px] cursor-pointer items-center justify-between gap-1.5 rounded-lg border px-2 text-right transition-all hover:border-[#e15200]/60',
        isDifferentFromDefault
          ? 'border-[#e15200]/60 bg-[#e15200]/[0.06]'
          : 'border-input bg-background hover:bg-muted/30'
      )}
    >
      <div className='flex min-w-0 items-center gap-1.5'>
        {hasSelection ? (
          <IdentifierAvatar
            avatar={matchedOption?.avatar}
            appType={rowAppType}
            alt={displayName}
            size='sm'
          />
        ) : (
          <div className='flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground'>
            <Search className='size-3.5' />
          </div>
        )}

        <div className='min-w-0'>
          <p
            className={cn(
              'truncate text-[11px] font-extrabold leading-tight',
              hasSelection ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            {displayName}
          </p>
          {hasSelection && (
            <p className='truncate font-mono text-[9px] font-bold leading-tight text-muted-foreground'>
              {appLabel}
              {displayCode ? ` · ${displayCode}` : ''}
            </p>
          )}
        </div>
      </div>

      <ChevronDown className='size-3 shrink-0 text-muted-foreground transition-transform group-hover:text-foreground' />
    </button>
  );
}

export function ManualIdentifierPickerDialog({
  open,
  onClose,
  options,
  currentValue,
  currentAppType,
  employeeId,
  rowDateLabel,
  onSelect
}: {
  open: boolean;
  onClose: () => void;
  options: ManualIdentifierOption[];
  currentValue: string;
  currentAppType: string;
  employeeId: string;
  rowDateLabel?: string;
  onSelect: (value: string) => void;
}) {
  const [selectedApp, setSelectedApp] = useState<Exclude<AppBrandKey, 'other'> | null>(null);
  const [search, setSearch] = useState('');

  // Count identifiers per app
  const countsByApp = useMemo(() => {
    const counts: Record<string, number> = { keeta: 0, ninja: 0, hungerstation: 0, toyou: 0 };
    for (const opt of options) {
      if (opt.appKey in counts) counts[opt.appKey]++;
    }
    return counts;
  }, [options]);

  // Auto-select the row's current app when opening (or first app that has identifiers)
  useEffect(() => {
    if (!open) return;
    setSearch('');
    const currentKey = resolveAppBrandKey(currentAppType);
    if (currentKey !== 'other' && countsByApp[currentKey] > 0) {
      setSelectedApp(currentKey);
    } else {
      const firstAvailable = APP_BRANDS.find((b) => countsByApp[b.key] > 0);
      setSelectedApp(firstAvailable?.key ?? 'keeta');
    }
  }, [open, currentAppType, countsByApp]);

  // Filtered identifiers for ONLY the selected app (employee's own identifiers pinned first)
  const appIdentifiers = useMemo(() => {
    const q = search.trim();
    const list = options.filter((opt) => {
      if (selectedApp && opt.appKey !== selectedApp) return false;
      if (!q) return true;
      return smartMatch(q, opt.accountName, opt.code, opt.appLabel);
    });
    return list.sort((a, b) => {
      const aOwn = a.employeeId === employeeId ? 0 : 1;
      const bOwn = b.employeeId === employeeId ? 0 : 1;
      if (aOwn !== bOwn) return aOwn - bOwn;
      return (a.accountName || a.code).localeCompare(b.accountName || b.code, 'ar');
    });
  }, [options, selectedApp, search, employeeId]);

  const activeBrand = APP_BRANDS.find((b) => b.key === selectedApp);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className='flex max-h-[88vh] flex-col gap-4 overflow-hidden p-5 sm:max-w-lg' dir='rtl'>
        <DialogHeader className='text-right'>
          <DialogTitle className='text-base font-black text-foreground'>
            اختيار التطبيق والمعرف
          </DialogTitle>
          <DialogDescription className='text-xs'>
            {rowDateLabel ? `يوم ${rowDateLabel} — ` : ''}
            اضغط على التطبيق أولاً لتظهر معرفاته فقط بالصورة والاسم
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Visual App Selector Tiles */}
        <div className='grid grid-cols-4 gap-2'>
          {APP_BRANDS.map((brand) => {
            const count = countsByApp[brand.key] || 0;
            const active = selectedApp === brand.key;
            return (
              <button
                key={brand.key}
                type='button'
                onClick={() => {
                  setSelectedApp(brand.key);
                  setSearch('');
                }}
                className={cn(
                  'relative flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-2.5 transition-all',
                  active
                    ? 'border-[#e15200] bg-[#ffe2ce]/45 shadow-xs dark:bg-[#e15200]/20'
                    : 'border-border bg-card hover:border-foreground/30 hover:bg-muted/40',
                  count === 0 && 'opacity-50'
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={brand.logo}
                  alt={brand.label}
                  className='size-10 rounded-full border border-border/60 bg-white object-cover shadow-xs'
                />
                <span className='text-xs font-extrabold text-foreground'>{brand.label}</span>
                <span className='rounded-full bg-muted px-2 py-0.2 font-mono text-[10px] font-bold text-muted-foreground'>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Step 2: Search within the Selected App ONLY */}
        <div className='relative'>
          <Search className='pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
          <Input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`ابحث داخل معرفات ${activeBrand?.label || 'التطبيق'} بالاسم أو الرقم...`}
            className='h-10 rounded-xl ps-9 text-sm'
          />
        </div>

        {/* Step 3: Clean Visual List of Selected App's Identifiers */}
        <div className='flex-1 space-y-1.5 overflow-y-auto pe-1'>
          {appIdentifiers.length === 0 ? (
            <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border py-10 text-center'>
              <p className='text-xs font-bold text-muted-foreground'>
                لا توجد معرفات مطابقة داخل {activeBrand?.label || 'هذا التطبيق'}
              </p>
            </div>
          ) : (
            appIdentifiers.map((opt) => {
              const isSelected = opt.value === currentValue;
              const isEmployeeOwn = Boolean(employeeId && opt.employeeId === employeeId);
              return (
                <button
                  key={opt.value}
                  type='button'
                  onClick={() => {
                    onSelect(opt.value);
                    onClose();
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-right transition-all',
                    isSelected
                      ? 'border-[#e15200] bg-[#ffe2ce]/35 dark:bg-[#e15200]/15'
                      : 'border-border/70 bg-card hover:border-foreground/25 hover:bg-muted/40'
                  )}
                >
                  <div className='flex min-w-0 items-center gap-3'>
                    <IdentifierAvatar
                      avatar={opt.avatar}
                      appType={opt.appType}
                      alt={opt.accountName || opt.code}
                      size='md'
                    />
                    <div className='min-w-0'>
                      <div className='flex flex-wrap items-center gap-1.5'>
                        <span className='truncate text-sm font-extrabold text-foreground'>
                          {opt.accountName || opt.code}
                        </span>
                        {isEmployeeOwn && (
                          <span className='inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300'>
                            <Sparkles className='size-2.5' />
                            معرف المندوب
                          </span>
                        )}
                      </div>
                      <p className='mt-0.5 font-mono text-xs font-bold text-muted-foreground'>
                        {opt.code}
                      </p>
                    </div>
                  </div>

                  {isSelected && (
                    <span className='flex size-6 shrink-0 items-center justify-center rounded-full bg-[#e15200] text-white'>
                      <Check className='size-3.5' strokeWidth={2.5} />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
