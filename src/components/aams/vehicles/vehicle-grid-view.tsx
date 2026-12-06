'use client';

import { AlertTriangle, Droplet, FileText, KeyRound, Pencil, Trash2, Wrench } from 'lucide-react';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { cn } from '@/lib/utils';
import type { Employee, Vehicle } from '@/types/aams';
import type { EmployeeWithWorkingFlag } from './types';
import { isVehicleActiveInField } from './use-vehicles-page';

interface VehicleGridViewProps {
  vehicles: Vehicle[];
  getBranchName: (bId?: string | null) => string;
  getAssignedEmployees: (plate: string) => Employee[];
  onOilChange: (vehicle: Vehicle) => void;
  onPreviewRegistration: (vehicle: Vehicle) => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
}

export function VehicleGridView({
  vehicles,
  getBranchName,
  getAssignedEmployees,
  onOilChange,
  onPreviewRegistration,
  onEdit,
  onDelete
}: VehicleGridViewProps) {
  return (
    <div className='grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3'>
      {vehicles.map((vehicle) => {
        const assignedList = getAssignedEmployees(vehicle.plate_number);
        const inField = isVehicleActiveInField(vehicle);
        const drivenSinceOil = Math.max(
          0,
          (vehicle.current_km || 0) - (vehicle.last_oil_change_km || 0)
        );
        const isOilWarning = vehicle.needs_oil_change;

        return (
          <article
            key={vehicle.id}
            className='flex flex-col justify-between rounded-[20px] border border-border bg-card p-4 transition-all hover:border-foreground/25 hover:shadow-[0_8px_24px_-12px_rgba(20,20,22,0.12)] dark:hover:shadow-none'
          >
            {/* Top Row: Key + Status */}
            <div className='mb-3 flex items-center justify-between gap-2'>
              <div className='flex items-center gap-1.5'>
                {vehicle.key_number ? (
                  <span className='inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-extrabold text-foreground'>
                    <KeyRound className='size-3 text-[#e15200]' />
                    {vehicle.key_number}
                  </span>
                ) : (
                  <span className='rounded-full bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground'>
                    بدون مفتاح
                  </span>
                )}
                <span className='rounded-full bg-muted/60 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground'>
                  {getBranchName(vehicle.branch_id)}
                </span>
              </div>

              {inField ? (
                <span className='inline-flex items-center gap-1.5 rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300'>
                  <span className='size-1.5 animate-pulse rounded-full bg-sky-500' />
                  في الميدان
                </span>
              ) : vehicle.status === 'MAINTENANCE' ? (
                <span className='inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                  <Wrench className='size-3' />
                  صيانة
                </span>
              ) : (
                <span className='inline-flex items-center rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                  متاح
                </span>
              )}
            </div>

            {/* Centerpiece: Exact Mobile-Style Saudi License Plate */}
            <div className='my-2 flex flex-col items-center justify-center rounded-2xl bg-muted/35 py-3.5'>
              <SaudiPlate plate={vehicle.plate_number} size='sm' />
              <p className='mt-2 text-xs font-bold text-muted-foreground'>
                {vehicle.brand || (vehicle.vehicle_type === 'car' ? 'سيارة' : 'دراجة نارية')}
                {vehicle.model_year ? ` · ${vehicle.model_year}` : ''}
              </p>
            </div>

            {/* Details Grid */}
            <div className='mt-3 space-y-2 border-t border-border/60 pt-3 text-xs'>
              <div className='flex items-start justify-between gap-2'>
                <span className='shrink-0 text-muted-foreground'>
                  {assignedList.length > 1 ? `المندوبون (${assignedList.length})` : 'المندوب'}
                </span>
                {assignedList.length > 0 ? (
                  <div className='flex flex-wrap justify-end gap-1'>
                    {assignedList.map((emp) => {
                      const working = Boolean(
                        emp.is_shift_active || (emp as EmployeeWithWorkingFlag).is_working
                      );
                      return (
                        <span
                          key={emp.id}
                          className='inline-flex items-center gap-1 rounded-full bg-muted/70 px-2 py-0.5 text-[11px] font-bold text-foreground'
                        >
                          {working && (
                            <span
                              className='size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-500'
                              title='يعمل الآن'
                            />
                          )}
                          <span className='max-w-[140px] truncate'>{emp.name}</span>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <span className='text-muted-foreground/60'>غير مخصص</span>
                )}
              </div>

              <div className='flex items-center justify-between gap-2'>
                <span className='text-muted-foreground'>العداد</span>
                {vehicle.is_odometer_broken ? (
                  <span className='font-bold text-amber-600 dark:text-amber-400'>
                    العداد تالف / معفى
                  </span>
                ) : (
                  <span className='font-mono font-bold tabular-nums text-foreground'>
                    {(vehicle.current_km ?? 0).toLocaleString('en-US')} كم
                  </span>
                )}
              </div>

              <div className='flex items-center justify-between gap-2'>
                <span className='text-muted-foreground'>الزيت</span>
                {isOilWarning ? (
                  <span className='inline-flex items-center gap-1 font-mono font-extrabold text-rose-600 dark:text-rose-400'>
                    <AlertTriangle className='size-3' />
                    يحتاج غيار ({drivenSinceOil.toLocaleString('en-US')} كم)
                  </span>
                ) : (
                  <span className='font-mono font-bold text-emerald-600 dark:text-emerald-400'>
                    باقي {Math.round(vehicle.remaining_oil_km || 0)} كم
                  </span>
                )}
              </div>
            </div>

            {/* Action Bar */}
            <div className='mt-3.5 flex items-center justify-between gap-1.5 border-t border-border/60 pt-3'>
              <div className='flex items-center gap-1.5'>
                <button
                  type='button'
                  onClick={() => onOilChange(vehicle)}
                  className={cn(
                    'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-bold transition-colors',
                    isOilWarning
                      ? 'bg-rose-600 text-white hover:bg-rose-700'
                      : 'bg-muted text-foreground hover:bg-[#212121] hover:text-white dark:hover:bg-[#f5f5f5] dark:hover:text-[#141416]'
                  )}
                >
                  <Droplet className='size-3' />
                  <span>غيار زيت</span>
                </button>

                {vehicle.registration_image && (
                  <button
                    type='button'
                    onClick={() => onPreviewRegistration(vehicle)}
                    className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300'
                  >
                    <FileText className='size-3' />
                    <span>الاستمارة</span>
                  </button>
                )}
              </div>

              <div className='flex items-center gap-1'>
                <button
                  type='button'
                  onClick={() => onEdit(vehicle)}
                  title='تعديل'
                  className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                >
                  <Pencil className='size-3.5' />
                </button>
                <button
                  type='button'
                  onClick={() => onDelete(vehicle)}
                  title='حذف'
                  className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                >
                  <Trash2 className='size-3.5' />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
