'use client';

import React from 'react';
import { Bike, Car, Gauge, PlusCircle, ShieldCheck, Wrench, X } from 'lucide-react';
import type { UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { toast } from 'sonner';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { ApplicationIdentifierSelect } from '@/components/aams/application-identifier-select';
import { VehicleSearchSelect } from '@/components/aams/vehicle-search-select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  getAppDisplayInfo,
  matchIdentifierRecord,
  normalizeAppKey,
  type EmployeeAssignedIdentifier
} from '@/lib/aams/employee-identifiers';
import { DASHBOARD_CARD } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { Vehicle } from '@/types/aams';
import type { IdentifierPerformance } from '@/types/target';
import {
  SHIFT_OPTIONS,
  WORK_STATUS_OPTIONS,
  type EmployeeFormValues,
  type WorkStatusValue
} from './employee-edit-schema';

interface EditOperationsTabProps {
  id: string;
  visible: boolean;
  register: UseFormRegister<EmployeeFormValues>;
  setValue: UseFormSetValue<EmployeeFormValues>;
  workStatus: WorkStatusValue;
  onChangeWorkStatus: (v: WorkStatusValue) => void;
  shift: string;
  onChangeShift: (v: string) => void;
  applicationType: string;
  onChangeApplicationType: (v: string) => void;
  assignedIdentifiers: EmployeeAssignedIdentifier[];
  setAssignedIdentifiers: React.Dispatch<React.SetStateAction<EmployeeAssignedIdentifier[]>>;
  allIdentifiers: IdentifierPerformance[];
  isManualVehicle: boolean;
  onToggleManualVehicle: () => void;
  vehiclesList: Vehicle[];
  isVehiclesLoading: boolean;
  selectedVehiclePlate: string;
  onChangeSelectedVehiclePlate: (v: string) => void;
  selectedVehicleObj: Vehicle | null | undefined;
  vehicleType: string;
  onChangeVehicleType: (v: string) => void;
  onChangeVehicleRegistrationImage: (v: string) => void;
}

export function EditOperationsTab({
  id,
  visible,
  register,
  setValue,
  workStatus,
  onChangeWorkStatus,
  shift,
  onChangeShift,
  applicationType,
  onChangeApplicationType,
  assignedIdentifiers,
  setAssignedIdentifiers,
  allIdentifiers,
  isManualVehicle,
  onToggleManualVehicle,
  vehiclesList,
  isVehiclesLoading,
  selectedVehiclePlate,
  onChangeSelectedVehiclePlate,
  selectedVehicleObj,
  vehicleType,
  onChangeVehicleType,
  onChangeVehicleRegistrationImage
}: EditOperationsTabProps) {
  return (
    <div className={cn(!visible && 'hidden')}>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        <section className={DASHBOARD_CARD}>
          <div className='mb-4 flex items-center gap-2.5'>
            <div className='flex size-9 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
              <ShieldCheck className='size-4' strokeWidth={2.2} />
            </div>
            <h2 className='text-[15px] font-extrabold text-foreground'>
              الحالة الميدانية والتطبيق
            </h2>
          </div>

          <div className='space-y-4'>
            <div className='space-y-1.5'>
              <Label className='text-xs font-bold text-muted-foreground'>الحالة الميدانية</Label>
              <div className='grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1 sm:grid-cols-4'>
                {WORK_STATUS_OPTIONS.map((opt) => {
                  const active = workStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type='button'
                      onClick={() => onChangeWorkStatus(opt.value)}
                      className={cn(
                        'flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-colors',
                        active
                          ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <span className={cn('size-1.5 rounded-full', opt.dot)} />
                      <span className='truncate'>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-bold text-muted-foreground'>الوردية</Label>
                <div className='grid grid-cols-3 gap-1 rounded-full bg-muted p-1'>
                  {SHIFT_OPTIONS.map((opt) => {
                    const active = shift === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type='button'
                        onClick={() => onChangeShift(opt.value)}
                        className={cn(
                          'min-h-8 cursor-pointer rounded-full px-2 text-xs font-bold transition-colors',
                          active
                            ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='key_number' className='text-xs font-bold text-muted-foreground'>
                  رقم المفتاح
                </Label>
                <Input
                  id='key_number'
                  dir='ltr'
                  {...register('key_number')}
                  className='h-10 rounded-xl bg-muted/30 text-right font-mono text-base font-bold md:text-sm'
                />
              </div>
            </div>

            <div className='space-y-3'>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-xs font-bold text-muted-foreground'>
                  المعرّفات المرتبطة بالمندوب (يمكن ربط أكثر من معرّف)
                </span>
                <span className='inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-foreground'>
                  {assignedIdentifiers.length} معرّف
                </span>
              </div>

              {assignedIdentifiers.length > 0 && (
                <div className='space-y-2'>
                  {assignedIdentifiers.map((entry, idx) => {
                    const matched = matchIdentifierRecord(entry, allIdentifiers);
                    const info = getAppDisplayInfo(entry.appType);
                    const displayName =
                      matched?.name_ar || matched?.name || entry.code || info.label;
                    return (
                      <div
                        key={`${entry.appType}::${entry.code}`}
                        className='flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/[0.04] p-2.5'
                      >
                        <div className='flex min-w-0 items-center gap-2.5'>
                          <div className='relative size-10 shrink-0'>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={matched?.avatar || info.logo}
                              alt={displayName}
                              referrerPolicy='no-referrer'
                              className='size-full rounded-full border border-border/70 bg-white object-cover'
                            />
                            {matched?.avatar && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={info.logo}
                                alt={info.label}
                                className='absolute -right-0.5 -bottom-0.5 size-4 rounded-full border border-background bg-white object-cover'
                              />
                            )}
                          </div>
                          <div className='min-w-0'>
                            <div className='flex flex-wrap items-center gap-1.5'>
                              <span className='truncate text-sm font-extrabold text-foreground'>
                                {displayName}
                              </span>
                              <span
                                className={cn(
                                  'rounded-full border px-2 py-0.2 text-[10px] font-bold',
                                  info.badgeCls
                                )}
                              >
                                {info.label}
                              </span>
                              {idx === 0 && assignedIdentifiers.length > 1 && (
                                <span className='rounded-full bg-muted px-2 py-0.2 text-[10px] font-bold text-muted-foreground'>
                                  رئيسي
                                </span>
                              )}
                            </div>
                            <p className='mt-0.5 font-mono text-[11px] font-bold text-muted-foreground'>
                              ID: {entry.code}
                            </p>
                          </div>
                        </div>

                        <button
                          type='button'
                          onClick={() =>
                            setAssignedIdentifiers((prev) =>
                              prev.filter(
                                (item) =>
                                  !(item.appType === entry.appType && item.code === entry.code)
                              )
                            )
                          }
                          title='إزالة هذا المعرّف'
                          className='flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-500/15 hover:text-rose-600'
                        >
                          <X className='size-4' />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <ApplicationIdentifierSelect
                value=''
                applicationType=''
                currentEmployeeId={id}
                label={
                  assignedIdentifiers.length > 0
                    ? 'إضافة معرّف آخر للمندوب'
                    : 'اختيار معرّف التطبيق (كيتا / نينجا / هنقرستيشن / تو يو)'
                }
                onChange={(val, item) => {
                  const cleanCode = String(val || '').trim();
                  if (!cleanCode) return;
                  const nextAppType = item?.app_name
                    ? normalizeAppKey(item.app_name)
                    : normalizeAppKey(applicationType || 'ninja');
                  setAssignedIdentifiers((prev) => {
                    if (prev.some((p) => p.appType === nextAppType && p.code === cleanCode)) {
                      toast.info('هذا المعرّف مضاف بالفعل للمندوب');
                      return prev;
                    }
                    return [...prev, { appType: nextAppType, code: cleanCode }];
                  });
                  onChangeApplicationType(nextAppType);
                  setValue('application_id', cleanCode);
                }}
              />
            </div>
          </div>
        </section>

        <section className={DASHBOARD_CARD}>
          <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-2.5'>
              <div className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                <Bike className='size-4' strokeWidth={2.2} />
              </div>
              <h2 className='text-[15px] font-extrabold text-foreground'>المركبة / الدباب</h2>
            </div>

            <div className='flex items-center gap-3'>
              <button
                type='button'
                onClick={onToggleManualVehicle}
                className='cursor-pointer text-xs font-bold text-primary hover:underline'
              >
                {isManualVehicle ? 'اختيار من الأسطول' : '+ إدخال يدوي'}
              </button>
              <DashboardLink
                href='/dashboard/vehicles'
                target='_blank'
                className='inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground'
              >
                <PlusCircle className='size-3.5' />
                الأسطول
              </DashboardLink>
            </div>
          </div>

          <div className='space-y-4'>
            {!isManualVehicle ? (
              <>
                <VehicleSearchSelect
                  vehicles={vehiclesList}
                  value={selectedVehiclePlate}
                  loading={isVehiclesLoading}
                  onChange={(plate, matched) => {
                    onChangeSelectedVehiclePlate(plate);
                    setValue('motorcycle_number', plate);
                    if (!plate) {
                      setValue('key_number', '');
                      onChangeVehicleRegistrationImage('');
                    } else if (matched) {
                      if (matched.key_number) setValue('key_number', matched.key_number);
                      onChangeVehicleType(
                        matched.type === 'CAR' || matched.vehicle_type === 'car'
                          ? 'car'
                          : 'motorcycle'
                      );
                      if (matched.registration_image) {
                        onChangeVehicleRegistrationImage(matched.registration_image);
                      }
                    }
                  }}
                />

                {selectedVehicleObj && (
                  <div className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-muted/35 p-4 text-xs'>
                    <div className='flex items-center gap-3'>
                      <div className='flex size-9 items-center justify-center rounded-xl bg-background text-[#212121] dark:text-[#f5f5f5]'>
                        {selectedVehicleObj.type === 'CAR' ? (
                          <Car className='size-4' />
                        ) : (
                          <Bike className='size-4' />
                        )}
                      </div>
                      <div>
                        <p className='font-extrabold text-foreground'>
                          {selectedVehicleObj.type === 'CAR' ? 'سيارة' : 'دباب'} ·{' '}
                          <span className='font-mono'>{selectedVehicleObj.plate_number}</span>
                        </p>
                        <p className='text-[11px] text-muted-foreground'>
                          {selectedVehicleObj.make} {selectedVehicleObj.model}{' '}
                          {selectedVehicleObj.year ? `(${selectedVehicleObj.year})` : ''}
                        </p>
                      </div>
                    </div>

                    <div className='flex items-center gap-3'>
                      <span className='inline-flex items-center gap-1 rounded-full bg-background px-3 py-1 font-mono font-bold'>
                        <Gauge className='size-3.5 text-muted-foreground' />
                        {selectedVehicleObj.current_km.toLocaleString('en-US')} كم
                      </span>
                      <span className='inline-flex items-center gap-1 rounded-full bg-background px-3 py-1 font-bold'>
                        <Wrench className='size-3.5 text-muted-foreground' />
                        {selectedVehicleObj.oil_interval_km &&
                        selectedVehicleObj.current_km -
                          (selectedVehicleObj.last_oil_change_km || 0) >=
                          selectedVehicleObj.oil_interval_km ? (
                          <span className='text-rose-600 dark:text-rose-400'>يحتاج زيت</span>
                        ) : (
                          <span className='text-emerald-600 dark:text-emerald-400'>الزيت سليم</span>
                        )}
                      </span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <Label className='text-xs font-bold text-muted-foreground'>نوع المركبة</Label>
                  <Select
                    value={vehicleType}
                    onValueChange={(val) => onChangeVehicleType(val || 'motorcycle')}
                  >
                    <SelectTrigger className='h-10 w-full rounded-xl bg-muted/30'>
                      <SelectValue>
                        {vehicleType === 'car' ? 'سيارة' : 'دراجة نارية (دباب)'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='motorcycle'>دراجة نارية (دباب)</SelectItem>
                      <SelectItem value='car'>سيارة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className='space-y-1.5'>
                  <Label
                    htmlFor='motorcycle_number'
                    className='text-xs font-bold text-muted-foreground'
                  >
                    {vehicleType === 'car' ? 'رقم لوحة السيارة' : 'رقم لوحة الدباب'}
                  </Label>
                  <Input
                    id='motorcycle_number'
                    placeholder='مثال: 2565 أو 1234 أ ب ج'
                    {...register('motorcycle_number')}
                    className='h-10 rounded-xl bg-muted/30 text-base md:text-sm'
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
