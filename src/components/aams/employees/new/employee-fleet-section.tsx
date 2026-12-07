'use client';

import React from 'react';
import type { UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { Bike, Car, Clock, Gauge, PlusCircle, ShieldCheck, Wrench } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { ApplicationIdentifierSelect } from '@/components/aams/application-identifier-select';
import { VehicleSearchSelect } from '@/components/aams/vehicle-search-select';
import type { Vehicle } from '@/types/aams';
import type { IdentifierPerformance } from '@/types/target';
import type { EmployeeFormValues } from './new-employee-schema';

interface EmployeeFleetSectionProps {
  isDriver: boolean;
  jobRole: string;
  vehiclesList: Vehicle[];
  isVehiclesLoading: boolean;
  selectedVehiclePlate: string;
  onSelectedVehiclePlateChange: (plate: string) => void;
  isManualVehicle: boolean;
  onToggleManualVehicle: () => void;
  vehicleType: string;
  onVehicleTypeChange: (type: string) => void;
  onVehicleRegistrationImageChange: (url: string) => void;
  applicationType: string;
  onApplicationTypeChange: (type: string) => void;
  applicationIdVal: string;
  onApplicationIdChange: (val: string, item: IdentifierPerformance | null) => void;
  shift: string;
  onShiftChange: (shift: string) => void;
  register: UseFormRegister<EmployeeFormValues>;
  setValue: UseFormSetValue<EmployeeFormValues>;
}

export function EmployeeFleetSection({
  isDriver,
  jobRole,
  vehiclesList,
  isVehiclesLoading,
  selectedVehiclePlate,
  onSelectedVehiclePlateChange,
  isManualVehicle,
  onToggleManualVehicle,
  vehicleType,
  onVehicleTypeChange,
  onVehicleRegistrationImageChange,
  applicationType,
  onApplicationTypeChange,
  applicationIdVal,
  onApplicationIdChange,
  shift,
  onShiftChange,
  register,
  setValue
}: EmployeeFleetSectionProps) {
  if (!isDriver) {
    return (
      <div className='p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-3 text-xs'>
        <div className='size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0'>
          <ShieldCheck className='size-5' />
        </div>
        <div>
          <p className='font-bold text-foreground text-sm'>
            بيانات الوظيفة:{' '}
            {jobRole === 'SUPERVISOR' ? 'مشرف وردية' : jobRole === 'MANAGEMENT' ? 'إدارة' : 'عامل'}
          </p>
          <p className='text-xs text-muted-foreground mt-0.5'>
            الوظيفة المختارة إدارية/إشرافية ولا تتطلب تخصيص دراجة من الأسطول أو رقم مفتاح أو تطبيق
            توصيل.
          </p>
        </div>
      </div>
    );
  }

  const matchedVehicle = selectedVehiclePlate
    ? vehiclesList.find((veh) => veh.plate_number === selectedVehiclePlate)
    : undefined;

  return (
    <>
      <div className='pt-3 border-t border-border/40 space-y-3'>
        <div className='flex items-center justify-between'>
          <Label className='text-sm font-semibold flex items-center gap-1.5'>
            <Bike className='size-4 text-primary' />
            اختيار الدباب / المركبة من الأسطول (خاص بالمندوب)
          </Label>
          <div className='flex items-center gap-3'>
            <button
              type='button'
              onClick={onToggleManualVehicle}
              className='text-xs text-primary hover:underline font-medium cursor-pointer'
            >
              {isManualVehicle ? '← اختيار من دبابات الأسطول' : '+ إدخال رقم لوحة يدوي'}
            </button>
            <DashboardLink
              href='/dashboard/vehicles'
              target='_blank'
              className='text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1'
            >
              <PlusCircle className='size-3.5' />
              إدارة الأسطول
            </DashboardLink>
          </div>
        </div>

        {!isManualVehicle ? (
          <div className='space-y-3'>
            <VehicleSearchSelect
              vehicles={vehiclesList}
              value={selectedVehiclePlate}
              loading={isVehiclesLoading}
              onChange={(plate, matched) => {
                onSelectedVehiclePlateChange(plate);
                setValue('motorcycle_number', plate);
                if (matched) {
                  if (matched.key_number) {
                    setValue('key_number', matched.key_number);
                  }
                  onVehicleTypeChange(
                    matched.type === 'CAR' || matched.vehicle_type === 'car' ? 'car' : 'motorcycle'
                  );
                  if (matched.registration_image) {
                    onVehicleRegistrationImageChange(matched.registration_image);
                  }
                }
              }}
            />

            {matchedVehicle && (
              <div className='p-3.5 rounded-xl border border-primary/20 bg-primary/5 flex flex-wrap items-center justify-between gap-3 text-xs'>
                <div className='flex items-center gap-3'>
                  <div className='size-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center font-bold'>
                    {matchedVehicle.type === 'CAR' ? (
                      <Car className='size-5' />
                    ) : (
                      <Bike className='size-5' />
                    )}
                  </div>
                  <div>
                    <p className='font-bold text-foreground text-sm'>
                      {matchedVehicle.type === 'CAR' ? 'سيارة' : 'دباب'} لوحة:{' '}
                      <span className='font-mono text-primary font-black'>
                        {matchedVehicle.plate_number}
                      </span>
                    </p>
                    <p className='text-muted-foreground text-[11px]'>
                      {matchedVehicle.make} {matchedVehicle.model}{' '}
                      {matchedVehicle.year ? `(${matchedVehicle.year})` : ''}{' '}
                      {matchedVehicle.color ? `| اللون: ${matchedVehicle.color}` : ''}
                    </p>
                  </div>
                </div>

                <div className='flex items-center gap-3'>
                  <div className='px-3 py-1.5 rounded-lg bg-background border font-mono'>
                    <span className='text-muted-foreground text-[10px] block'>
                      العداد التراكمي المشترك
                    </span>
                    <span className='font-bold text-foreground text-sm flex items-center gap-1'>
                      <Gauge className='size-3.5 text-primary' />
                      {matchedVehicle.current_km.toLocaleString('en-US')} كم
                    </span>
                  </div>

                  <div className='px-3 py-1.5 rounded-lg bg-background border'>
                    <span className='text-muted-foreground text-[10px] block'>
                      حالة تغيير الزيت
                    </span>
                    <span className='font-medium text-xs flex items-center gap-1'>
                      <Wrench className='size-3.5 text-amber-500' />
                      {matchedVehicle.oil_interval_km &&
                      matchedVehicle.current_km - (matchedVehicle.last_oil_change_km || 0) >=
                        matchedVehicle.oil_interval_km ? (
                        <span className='text-destructive font-bold'>يحتاج تغيير زيت</span>
                      ) : (
                        <span className='text-emerald-600 dark:text-emerald-400 font-bold'>
                          سليم
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <div className='space-y-2'>
              <Label htmlFor='vehicle_type'>نوع المركبة</Label>
              <select
                id='vehicle_type'
                value={vehicleType}
                onChange={(e) => onVehicleTypeChange(e.target.value)}
                className='w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20'
              >
                <option value='motorcycle'>دراجة نارية (موتوسيكل)</option>
                <option value='car'>سيارة</option>
              </select>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='motorcycle_number'>
                {vehicleType === 'car' ? 'رقم لوحة السيارة' : 'رقم لوحة الدباب'}
              </Label>
              <Input
                id='motorcycle_number'
                placeholder='مثال: 2565 أو 1234 أ ب ج'
                {...register('motorcycle_number')}
              />
            </div>
          </div>
        )}

        <div className='space-y-2'>
          <Label htmlFor='key_number'>رقم المفتاح / الكود</Label>
          <Input
            id='key_number'
            placeholder='مثال: 105'
            dir='ltr'
            className='font-mono text-right'
            {...register('key_number')}
          />
        </div>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-3 gap-4 pt-2'>
        <div className='space-y-2'>
          <Label htmlFor='application_type'>التطبيق</Label>
          <select
            id='application_type'
            value={applicationType}
            onChange={(e) => onApplicationTypeChange(e.target.value)}
            className='w-full h-11 px-3 rounded-xl border border-input bg-background text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20'
          >
            <option value='ninja'>نينجا (Ninja)</option>
            <option value='keeta'>كيتا (Keeta)</option>
            <option value='toyou'>تويو (ToYou)</option>
            <option value='hungerstation'>هنقرستيشن (HungerStation)</option>
            <option value='jahez'>جاهز (Jahez)</option>
            <option value='mrsool'>مرسول (Mrsool)</option>
            <option value='shgardi'>شقرردي (Shgardi)</option>
            <option value='other'>أخرى / عام</option>
          </select>
        </div>

        <div className='md:col-span-2'>
          <ApplicationIdentifierSelect
            value={applicationIdVal}
            onChange={(val, item) => {
              onApplicationIdChange(val, item || null);
              setValue('application_id', val);
            }}
            onApplicationTypeChange={onApplicationTypeChange}
          />
        </div>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
        <div className='space-y-2'>
          <Label htmlFor='shift' className='flex items-center gap-1.5 font-bold'>
            <Clock className='size-3.5 text-primary' />
            وردية العمل (الشفت)
          </Label>
          <select
            id='shift'
            value={shift}
            onChange={(e) => onShiftChange(e.target.value)}
            className='w-full h-10 px-3 rounded-xl border border-input bg-background text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20'
          >
            <option value='morning'>وردية صباحية (6 ص – 6 م)</option>
            <option value='evening'>وردية مسائية (12 ظ – 12 ص)</option>
            <option value='flexible'>مرن (كيتا)</option>
          </select>
        </div>
      </div>
    </>
  );
}
