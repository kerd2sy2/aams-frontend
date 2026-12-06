'use client';

import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, PlusCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import { WorkBikeCard } from '@/components/aams/work-bike-card';
import { WorkIdentifierPickerDialog } from '@/components/aams/work-identifier-picker-dialog';
import { cn } from '@/lib/utils';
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
        <WorkBikeCard
          motorcycleNumber={motorcycleNumber}
          matchedBike={matchedBike}
          displayKeyNumber={displayKeyNumber}
          lastEndKm={lastEndKm}
          vehicles={vehicles}
          onSelectVehicle={onSelectVehicle}
          oilCheck={oilCheck}
          checkingOil={checkingOil}
          activeOilInterval={activeOilInterval}
          oilWarningThreshold={oilWarningThreshold}
          dispensingOil={dispensingOil}
          onDispenseOil={onDispenseOil}
        />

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
                    style={active ? { backgroundColor: color, borderColor: color } : undefined}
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
      <WorkIdentifierPickerDialog
        idPickerApp={idPickerApp}
        onClose={() => setIdPickerApp(null)}
        idSearch={idSearch}
        onIdSearchChange={setIdSearch}
        manualCode={manualCode}
        onManualCodeChange={setManualCode}
        pickerFilteredIds={pickerFilteredIds}
        selectedApps={selectedApps}
        onSelectIdentifierCode={onSelectIdentifierCode}
        dir={dir}
      />
    </>
  );
}
