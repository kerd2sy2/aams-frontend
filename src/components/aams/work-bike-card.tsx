'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bike,
  CheckCircle2,
  ChevronUp,
  Droplet,
  KeyRound,
  Search,
  Sparkles
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { cn } from '@/lib/utils';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { OilChangeCheck, Vehicle } from '@/types/aams';

interface WorkBikeCardProps {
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
}

export function WorkBikeCard({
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
  onDispenseOil
}: WorkBikeCardProps) {
  const [bikePickerOpen, setBikePickerOpen] = useState(false);
  const [bikeSearch, setBikeSearch] = useState('');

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

  return (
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
              <span className='text-sm font-bold text-foreground'>اضغط لاختيار دباب من الفرع</span>
              <span className='text-xs text-muted-foreground'>ابحث برقم اللوحة أو رقم المفتاح</span>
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
                    veh.plate_number.trim().toLowerCase() === motorcycleNumber.trim().toLowerCase();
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
  );
}
