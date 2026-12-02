'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bike,
  Check,
  CheckCircle2,
  ChevronUp,
  Droplet,
  KeyRound,
  PlusCircle,
  Search,
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Icons } from '@/components/icons';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { cn } from '@/lib/utils';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import {
  PLATFORM_KEYS,
  PLATFORM_LOGOS,
  getPlatformColor,
  getPlatformLabelAr,
  getPlatformShortLabelAr,
  normalizeAndFilterIdentifiers,
  type DeliveryPlatformKey,
  type NormalizedIdentifier,
  type SelectedPlatformItem
} from '@/lib/aams/work-identifier-utils';
import type { Employee, OilChangeCheck, Vehicle } from '@/types/aams';
import type { IdentifierPerformance } from '@/types/target';

interface WorkBikeAndAppsCardProps {
  motorcycleNumber: string;
  matchedBike?: Vehicle;
  displayKeyNumber: string;
  lastEndKm: number | null;
  vehicles: Vehicle[];
  onSelectVehicle: (plate: string, vehicle?: Vehicle) => void;
  oilCheck: OilChangeCheck | null;
  checkingOil: boolean;
  activeOilInterval: number;
  oilWarningThreshold: number;
  dispensingOil: boolean;
  onDispenseOil: () => void;
  selectedApps: SelectedPlatformItem[];
  onToggleApp: (key: DeliveryPlatformKey) => void;
  onSelectIdentifierCode: (key: DeliveryPlatformKey, code: string) => void;
  allIdentifiers: IdentifierPerformance[];
  allEmployees: Employee[];
  dir: 'rtl' | 'ltr';
}

export function WorkBikeAndAppsCard({
  motorcycleNumber,
  matchedBike,
  displayKeyNumber,
  lastEndKm,
  vehicles,
  onSelectVehicle,
  oilCheck,
  checkingOil,
  activeOilInterval,
  oilWarningThreshold,
  dispensingOil,
  onDispenseOil,
  selectedApps,
  onToggleApp,
  onSelectIdentifierCode,
  allIdentifiers,
  allEmployees,
  dir
}: WorkBikeAndAppsCardProps) {
  const [bikePickerOpen, setBikePickerOpen] = useState(false);
  const [bikeSearch, setBikeSearch] = useState('');

  const [idPickerApp, setIdPickerApp] = useState<DeliveryPlatformKey | null>(null);
  const [idSearch, setIdSearch] = useState('');
  const [manualCode, setManualCode] = useState('');

  const allNormalizedIds = useMemo(
    () => normalizeAndFilterIdentifiers(allIdentifiers, 'ALL', '', allEmployees),
    [allIdentifiers, allEmployees]
  );

  const identifierByKey = useMemo(() => {
    const map = new Map<string, NormalizedIdentifier>();
    allNormalizedIds.forEach((item) => {
      if (item.code) {
        map.set(`${item.appKey}:${item.code}`, item);
        if (!map.has(item.code)) map.set(item.code, item);
      }
    });
    return map;
  }, [allNormalizedIds]);

  const pickerFilteredIds = useMemo(() => {
    if (!idPickerApp) return [];
    return normalizeAndFilterIdentifiers(allIdentifiers, idPickerApp, idSearch, allEmployees);
  }, [allIdentifiers, idPickerApp, idSearch, allEmployees]);

  const filteredVehicles = useMemo(() => {
    const rawQ = toEnglishDigits(bikeSearch).trim().toLowerCase();
    const digitsQ = rawQ.replace(/\D/g, '');
    const compactQ = rawQ.replace(/\s+/g, '');

    const list = vehicles.filter((v) => Boolean(v.plate_number?.trim()));
    if (!rawQ) return list.slice(0, 24);

    return list
      .filter((v) => {
        const plateEn = toEnglishDigits(v.plate_number || '').toLowerCase();
        const plateCompact = plateEn.replace(/\s+/g, '');
        const plateDigits = plateEn.replace(/\D/g, '');
        const keyStr = toEnglishDigits(String(v.key_number || '')).toLowerCase();
        return (
          plateEn.includes(rawQ) ||
          plateCompact.includes(compactQ) ||
          (digitsQ.length > 0 && plateDigits.includes(digitsQ)) ||
          (keyStr && keyStr.includes(rawQ))
        );
      })
      .slice(0, 30);
  }, [vehicles, bikeSearch]);

  const handlePickBike = (veh: Vehicle) => {
    onSelectVehicle(veh.plate_number.trim(), veh);
    setBikePickerOpen(false);
    setBikeSearch('');
  };

  const handleApplyManualPlate = () => {
    const cleaned = bikeSearch.trim();
    if (!cleaned) return;
    onSelectVehicle(cleaned, undefined);
    setBikePickerOpen(false);
    setBikeSearch('');
  };

  const openIdPicker = (key: DeliveryPlatformKey) => {
    const current = selectedApps.find((a) => a.appKey === key)?.code || '';
    setIdSearch('');
    setManualCode(current);
    setIdPickerApp(key);
  };

  return (
    <>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        {/* 1. Connected Bike Card with Saudi Plate & Sleek Switcher */}
        <Card className='rounded-[20px] border-border/80'>
          <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
            {/* Card Header */}
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground'>
                  <Bike className='size-4.5' />
                </div>
                <div>
                  <h4 className='text-sm font-extrabold text-foreground'>الدباب المربوط</h4>
                  <p className='text-[11px] font-medium text-muted-foreground'>
                    لوحة المركبة وحالة العداد والزيت
                  </p>
                </div>
              </div>

              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => setBikePickerOpen((prev) => !prev)}
                className={cn(
                  'min-h-10 gap-1.5 rounded-full border-[#e15200]/30 bg-[#e15200]/10 px-3.5 text-xs font-bold text-[#e15200] hover:bg-[#e15200]/15 hover:text-[#e15200] dark:text-[#ff8d4c]',
                  bikePickerOpen && 'bg-muted text-foreground border-border hover:bg-muted/80'
                )}
              >
                {bikePickerOpen ? (
                  <>
                    <ChevronUp className='size-4' />
                    <span>إخفاء</span>
                  </>
                ) : (
                  <>
                    <ArrowLeftRight className='size-3.5' />
                    <span>تغيير الدباب</span>
                  </>
                )}
              </Button>
            </div>

            {/* Visual Saudi License Plate Showcase */}
            <div className='flex flex-col items-center justify-center gap-3 rounded-2xl border border-border/70 bg-muted/30 px-3 py-4'>
              {motorcycleNumber.trim() ? (
                <SaudiPlate plate={motorcycleNumber} size='lg' />
              ) : (
                <button
                  type='button'
                  onClick={() => setBikePickerOpen(true)}
                  className='flex min-h-[110px] w-full max-w-[296px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/80 bg-background/60 px-4 py-5 text-center transition-colors hover:border-[#e15200]/50 hover:bg-muted/50'
                >
                  <Bike className='size-7 text-[#e15200] dark:text-[#ff8d4c]' />
                  <span className='text-sm font-bold text-foreground'>
                    اضغط لاختيار دباب من الفرع
                  </span>
                  <span className='text-xs text-muted-foreground'>
                    ابحث برقم اللوحة أو رقم المفتاح
                  </span>
                </button>
              )}

              {/* Quick Meta Chips: Key Number, Last KM, Oil Status */}
              <div className='flex w-full flex-wrap items-center justify-center gap-2'>
                <div className='inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background px-3 py-1 text-xs font-bold text-foreground'>
                  <KeyRound className='size-3.5 text-muted-foreground' />
                  <span className='text-muted-foreground font-medium'>مفتاح:</span>
                  <span className='font-mono'>{displayKeyNumber}</span>
                </div>

                {lastEndKm !== null && lastEndKm > 0 && (
                  <div className='inline-flex items-center gap-1.5 rounded-full border border-[#e15200]/25 bg-[#e15200]/10 px-3 py-1 font-mono text-xs font-bold text-[#e15200] dark:text-[#ff8d4c]'>
                    <Icons.gauge className='size-3.5' />
                    <span>{lastEndKm.toLocaleString('en-US')} كم</span>
                  </div>
                )}

                {checkingOil ? (
                  <div className='inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground'>
                    <Icons.spinner className='size-3.5 animate-spin' />
                    <span>فحص الزيت...</span>
                  </div>
                ) : oilCheck ? (
                  <div
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold',
                      oilCheck.needs_oil_change
                        ? 'border-destructive/40 bg-destructive/10 text-destructive'
                        : oilCheck.distance_since_oil >= oilWarningThreshold
                          ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    )}
                  >
                    {oilCheck.needs_oil_change ? (
                      <AlertTriangle className='size-3.5' />
                    ) : (
                      <CheckCircle2 className='size-3.5' />
                    )}
                    <span>
                      {oilCheck.needs_oil_change
                        ? `الزيت يحتاج تغيير (${oilCheck.distance_since_oil.toLocaleString('en-US')} كم)`
                        : `الزيت: باقي ${Math.round(
                            oilCheck.remaining_distance ??
                              Math.max(0, activeOilInterval - oilCheck.distance_since_oil)
                          ).toLocaleString('en-US')} كم`}
                    </span>
                  </div>
                ) : null}
              </div>

              {/* 1-Click Oil Dispense Banner when Oil Change is Needed */}
              {oilCheck?.needs_oil_change && (
                <div className='flex w-full items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5'>
                  <div className='flex items-center gap-2 text-xs font-bold text-destructive'>
                    <Droplet className='size-4 shrink-0' />
                    <span>الدباب تجاوز مسافة تغيير الزيت — يرجى صرف زيت قبل البدء</span>
                  </div>
                  <Button
                    type='button'
                    size='sm'
                    variant='destructive'
                    onClick={onDispenseOil}
                    disabled={dispensingOil}
                    className='min-h-9 shrink-0 gap-1.5 rounded-lg px-3 text-xs font-bold'
                  >
                    {dispensingOil ? (
                      <Icons.spinner className='size-3.5 animate-spin' />
                    ) : (
                      <Droplet className='size-3.5' />
                    )}
                    <span>صرف زيت</span>
                  </Button>
                </div>
              )}
            </div>

            {/* Inline Visual Bike Switcher */}
            {bikePickerOpen && (
              <div className='flex flex-col gap-2.5 rounded-2xl border border-border bg-muted/35 p-3'>
                <div className='relative'>
                  <Search className='pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3' />
                  <Input
                    type='text'
                    value={bikeSearch}
                    onChange={(e) => setBikeSearch(e.target.value)}
                    placeholder='ابحث بأرقام اللوحة أو الحروف أو رقم المفتاح...'
                    className='h-11 rounded-xl bg-background ps-9 pe-3 text-base md:text-sm'
                    autoFocus
                  />
                </div>

                <div className='flex max-h-[260px] flex-col gap-2 overflow-y-auto overscroll-contain pe-0.5'>
                  {filteredVehicles.length === 0 ? (
                    <div className='flex flex-col items-center gap-2 py-5 text-center'>
                      <p className='text-xs font-semibold text-muted-foreground'>
                        لا توجد دبابات مطابقة في القائمة
                      </p>
                      {bikeSearch.trim() && (
                        <Button
                          type='button'
                          size='sm'
                          variant='outline'
                          onClick={handleApplyManualPlate}
                          className='min-h-9 gap-1.5 rounded-lg text-xs font-bold'
                        >
                          <Sparkles className='size-3.5' />
                          <span>استخدام «{bikeSearch.trim()}» يدوياً</span>
                        </Button>
                      )}
                    </div>
                  ) : (
                    filteredVehicles.map((veh) => {
                      const isSel =
                        matchedBike?.id === veh.id ||
                        veh.plate_number.trim().toLowerCase() ===
                          motorcycleNumber.trim().toLowerCase();
                      return (
                        <button
                          key={veh.id}
                          type='button'
                          onClick={() => handlePickBike(veh)}
                          className={cn(
                            'flex min-h-[76px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border p-2.5 text-start transition-all active:scale-[0.99]',
                            isSel
                              ? 'border-[#e15200] bg-[#e15200]/10 ring-1 ring-[#e15200]/30'
                              : 'border-border/80 bg-background hover:border-[#e15200]/40 hover:bg-muted/40'
                          )}
                        >
                          <SaudiPlate plate={veh.plate_number} size='xs' />
                          <div className='flex min-w-0 flex-1 flex-col items-end gap-1'>
                            <div className='flex flex-wrap items-center justify-end gap-1.5'>
                              {veh.key_number && (
                                <Badge variant='secondary' className='font-mono text-[11px] font-bold'>
                                  مفتاح {veh.key_number}
                                </Badge>
                              )}
                              {isSel && (
                                <Badge className='bg-[#e15200] text-[10px] font-bold text-white hover:bg-[#e15200]'>
                                  محدد
                                </Badge>
                              )}
                            </div>
                            <span className='font-mono text-xs font-extrabold text-foreground'>
                              {veh.current_km > 0
                                ? `${veh.current_km.toLocaleString('en-US')} كم`
                                : 'عداد غير مسجل'}
                            </span>
                            {veh.needs_oil_change && (
                              <span className='text-[10px] font-bold text-destructive'>
                                يحتاج تغيير زيت
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 2. Multi-Apps & Identifiers Card (Photo + Account Name + App Name) */}
        <Card className='rounded-[20px] border-border/80'>
          <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground'>
                  <Icons.smartphone className='size-4.5' />
                </div>
                <div>
                  <h4 className='text-sm font-extrabold text-foreground'>التطبيقات والمعرّفات</h4>
                  <p className='text-[11px] font-medium text-muted-foreground'>
                    فعّل التطبيقات واختر المعرّف (صورة الحساب واسم الحساب)
                  </p>
                </div>
              </div>
              {selectedApps.length > 0 && (
                <Badge variant='secondary' className='rounded-full text-xs font-bold'>
                  {selectedApps.length} {selectedApps.length === 1 ? 'تطبيق' : 'تطبيقات'}
                </Badge>
              )}
            </div>

            {/* Platform Toggle Chips */}
            <div className='grid grid-cols-3 gap-2'>
              {PLATFORM_KEYS.map((key) => {
                const active = selectedApps.some((a) => a.appKey === key);
                const color = getPlatformColor(key);
                return (
                  <button
                    key={key}
                    type='button'
                    onClick={() => onToggleApp(key)}
                    style={
                      active
                        ? { backgroundColor: color, borderColor: color }
                        : undefined
                    }
                    className={cn(
                      'flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-extrabold transition-all active:scale-[0.98]',
                      active
                        ? 'text-white shadow-xs'
                        : 'border-border bg-muted/40 text-foreground hover:bg-muted/80'
                    )}
                  >
                    <img
                      src={PLATFORM_LOGOS[key]}
                      alt={getPlatformShortLabelAr(key)}
                      className='size-5 shrink-0 rounded-md bg-white object-contain p-0.5'
                    />
                    <span className='truncate'>{getPlatformShortLabelAr(key)}</span>
                    {active ? (
                      <CheckCircle2 className='size-4 shrink-0' />
                    ) : (
                      <PlusCircle className='size-4 shrink-0 opacity-60' />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Platform Identifier Rows */}
            {selectedApps.length === 0 ? (
              <div className='flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/80 bg-muted/20 px-4 py-8 text-center'>
                <Icons.smartphone className='size-6 text-muted-foreground/70' />
                <p className='text-xs font-bold text-muted-foreground'>
                  اختر تطبيقاً أو أكثر من الأعلى لربط المعرّف
                </p>
              </div>
            ) : (
              <div className='flex flex-col gap-2.5'>
                {selectedApps.map((entry) => {
                  const match =
                    (entry.code && identifierByKey.get(`${entry.appKey}:${entry.code}`)) ||
                    (entry.code && identifierByKey.get(entry.code)) ||
                    undefined;
                  const photoUrl = match?.imageUrl || '';
                  const accountName =
                    match?.driverName ||
                    (entry.code ? `حساب #${entry.code}` : 'اضغط لاختيار المعرّف');

                  return (
                    <button
                      key={entry.appKey}
                      type='button'
                      onClick={() => openIdPicker(entry.appKey)}
                      className='flex min-h-[68px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border/80 bg-muted/35 p-3 text-start transition-all hover:border-[#e15200]/40 hover:bg-muted/60 active:scale-[0.99]'
                    >
                      {/* Account Photo + Small Platform Logo Badge */}
                      <div className='relative shrink-0'>
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt={accountName}
                            className='size-12 rounded-full border border-border object-cover'
                          />
                        ) : (
                          <div className='flex size-12 items-center justify-center rounded-full border border-border bg-background'>
                            <img
                              src={PLATFORM_LOGOS[entry.appKey]}
                              alt={getPlatformShortLabelAr(entry.appKey)}
                              className='size-7 rounded-md object-contain'
                            />
                          </div>
                        )}
                        {photoUrl && (
                          <img
                            src={PLATFORM_LOGOS[entry.appKey]}
                            alt={getPlatformShortLabelAr(entry.appKey)}
                            className='absolute -bottom-0.5 -end-0.5 size-5 rounded-md border border-background bg-white object-contain p-0.5 shadow-xs'
                          />
                        )}
                      </div>

                      {/* Account Name + App Name + Code */}
                      <div className='min-w-0 flex-1'>
                        <p className='truncate text-sm font-extrabold text-foreground'>
                          {accountName}
                        </p>
                        <div className='mt-0.5 flex flex-wrap items-center gap-1.5 text-xs'>
                          <span
                            className='font-bold'
                            style={{ color: getPlatformColor(entry.appKey) }}
                          >
                            {getPlatformLabelAr(entry.appKey)}
                          </span>
                          {entry.code && (
                            <>
                              <span className='text-muted-foreground'>·</span>
                              <span className='font-mono font-semibold text-muted-foreground'>
                                {entry.code}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Action Chip */}
                      <span className='inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-[#e15200]/10 px-3 py-1.5 text-xs font-bold text-[#e15200] dark:text-[#ff8d4c]'>
                        <ArrowLeftRight className='size-3.5' />
                        <span>{entry.code ? 'تغيير' : 'اختيار'}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rich Identifier Picker Dialog (Photo + Account Name + App Name + Code) */}
      <Dialog
        open={Boolean(idPickerApp)}
        onOpenChange={(open) => {
          if (!open) setIdPickerApp(null);
        }}
      >
        <DialogContent
          dir={dir}
          showCloseButton={false}
          className='flex max-h-[88dvh] flex-col gap-3 p-4 sm:max-w-lg sm:p-5'
        >
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2.5 text-base font-extrabold'>
              {idPickerApp && (
                <img
                  src={PLATFORM_LOGOS[idPickerApp]}
                  alt={getPlatformLabelAr(idPickerApp)}
                  className='size-7 rounded-lg border border-border bg-white object-contain p-0.5'
                />
              )}
              <span>
                اختيار معرّف {idPickerApp ? getPlatformLabelAr(idPickerApp) : ''}
              </span>
            </DialogTitle>
          </DialogHeader>

          {/* Search */}
          <div className='relative'>
            <Search className='pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3' />
            <Input
              type='text'
              value={idSearch}
              onChange={(e) => setIdSearch(e.target.value)}
              placeholder='ابحث باسم الحساب أو رقم المعرّف...'
              className='h-11 rounded-xl ps-9 text-base md:text-sm'
              autoFocus
            />
          </div>

          {/* Identifiers List */}
          <div className='flex max-h-[46dvh] flex-col gap-2 overflow-y-auto overscroll-contain pe-0.5'>
            {pickerFilteredIds.length === 0 ? (
              <div className='py-8 text-center text-xs font-semibold text-muted-foreground'>
                لا توجد معرّفات مطابقة للبحث
              </div>
            ) : (
              pickerFilteredIds.map((item) => {
                const currentCode =
                  selectedApps.find((a) => a.appKey === idPickerApp)?.code || '';
                const isSelected = Boolean(currentCode && item.code === currentCode);

                return (
                  <button
                    key={item.id}
                    type='button'
                    disabled={item.isBlocked}
                    onClick={() => {
                      if (!idPickerApp) return;
                      onSelectIdentifierCode(idPickerApp, item.code || item.driverName);
                      setIdPickerApp(null);
                    }}
                    className={cn(
                      'flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-start transition-all',
                      item.isBlocked
                        ? 'cursor-not-allowed border-destructive/20 bg-destructive/5 opacity-60'
                        : isSelected
                          ? 'cursor-pointer border-[#e15200] bg-[#e15200]/10 ring-1 ring-[#e15200]/30'
                          : 'cursor-pointer border-border/80 bg-card hover:border-[#e15200]/40 hover:bg-muted/50 active:scale-[0.99]'
                    )}
                  >
                    <div className='relative shrink-0'>
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.driverName || item.code}
                          className='size-11 rounded-full border border-border object-cover'
                        />
                      ) : (
                        <div className='flex size-11 items-center justify-center rounded-full border border-border bg-muted'>
                          <img
                            src={PLATFORM_LOGOS[item.appKey]}
                            alt={item.appNameAr}
                            className='size-6 rounded-md object-contain'
                          />
                        </div>
                      )}
                      {item.imageUrl && (
                        <img
                          src={PLATFORM_LOGOS[item.appKey]}
                          alt={item.appNameAr}
                          className='absolute -bottom-0.5 -end-0.5 size-4.5 rounded-sm border border-background bg-white object-contain p-0.5'
                        />
                      )}
                    </div>

                    <div className='min-w-0 flex-1'>
                      <div className='flex items-center gap-1.5'>
                        <p className='truncate text-sm font-bold text-foreground'>
                          {item.driverName || item.code}
                        </p>
                        {item.accountStatus === 'PRIMARY' && (
                          <Badge className='bg-emerald-500/15 px-1.5 py-0 text-[10px] font-bold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'>
                            رئيسي
                          </Badge>
                        )}
                        {item.isBlocked && (
                          <Badge variant='destructive' className='px-1.5 py-0 text-[10px] font-bold'>
                            موقوف
                          </Badge>
                        )}
                      </div>
                      <div className='mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
                        <span
                          className='font-semibold'
                          style={{ color: getPlatformColor(item.appKey) }}
                        >
                          {item.appNameAr}
                        </span>
                        {item.code && (
                          <>
                            <span>·</span>
                            <span className='font-mono font-bold'>{item.code}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <div className='flex size-7 shrink-0 items-center justify-center rounded-full bg-[#e15200] text-white'>
                        <Check className='size-4' />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Manual Identifier Entry Fallback */}
          <div className='flex flex-col gap-2 border-t border-border pt-3'>
            <label className='text-xs font-bold text-muted-foreground'>
              أو أدخل رقم المعرّف يدوياً:
            </label>
            <div className='flex items-center gap-2'>
              <Input
                type='text'
                value={manualCode}
                onChange={(e) => setManualCode(toEnglishDigits(e.target.value))}
                placeholder='مثال: 123456'
                className='h-11 flex-1 rounded-xl font-mono text-base md:text-sm'
              />
              <Button
                type='button'
                onClick={() => {
                  if (idPickerApp && manualCode.trim()) {
                    onSelectIdentifierCode(idPickerApp, manualCode.trim());
                    setIdPickerApp(null);
                  }
                }}
                disabled={!manualCode.trim()}
                className='h-11 rounded-xl px-4 font-bold'
              >
                اعتماد
              </Button>
            </div>
          </div>

          <div className='flex justify-end'>
            <Button
              type='button'
              variant='outline'
              onClick={() => setIdPickerApp(null)}
              className='h-10 rounded-xl px-5 font-bold'
            >
              إلغاء
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
