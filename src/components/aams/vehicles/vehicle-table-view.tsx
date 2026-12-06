'use client';

import {
  AlertTriangle,
  Bike,
  Car,
  Droplet,
  FileText,
  KeyRound,
  Pencil,
  Trash2,
  Users
} from 'lucide-react';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { cn } from '@/lib/utils';
import type { Employee, Vehicle } from '@/types/aams';
import type { EmployeeWithWorkingFlag } from './types';
import { isVehicleActiveInField } from './use-vehicles-page';

interface VehicleTableViewProps {
  vehicles: Vehicle[];
  getBranchName: (bId?: string | null) => string;
  getAssignedEmployees: (plate: string) => Employee[];
  onOilChange: (vehicle: Vehicle) => void;
  onPreviewRegistration: (vehicle: Vehicle) => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
}

export function VehicleTableView({
  vehicles,
  getBranchName,
  getAssignedEmployees,
  onOilChange,
  onPreviewRegistration,
  onEdit,
  onDelete
}: VehicleTableViewProps) {
  return (
    <div className='overflow-x-auto'>
      <table className='w-full border-collapse text-right'>
        <thead>
          <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
            <th className='px-5 py-3'>اللوحة</th>
            <th className='px-4 py-3'>المفتاح والمركبة</th>
            <th className='px-4 py-3'>المندوب والفرع</th>
            <th className='px-4 py-3'>العداد</th>
            <th className='px-4 py-3'>حالة الزيت</th>
            <th className='px-4 py-3'>الحالة</th>
            <th className='px-4 py-3 text-center'>الاستمارة</th>
            <th className='px-4 py-3 text-center'>إجراءات</th>
          </tr>
        </thead>
        <tbody className='divide-y divide-border/50 text-sm'>
          {vehicles.map((vehicle) => {
            const drivenSinceOil = Math.max(
              0,
              (vehicle.current_km || 0) - (vehicle.last_oil_change_km || 0)
            );
            const isOilWarning = vehicle.needs_oil_change;
            const assignedList = getAssignedEmployees(vehicle.plate_number);
            const inField = isVehicleActiveInField(vehicle);

            return (
              <tr key={vehicle.id} className='transition-colors hover:bg-muted/30'>
                {/* Saudi License Plate Column */}
                <td className='px-5 py-3'>
                  <SaudiPlate plate={vehicle.plate_number} size='xs' />
                </td>

                {/* Key Number + Brand/Year */}
                <td className='px-4 py-3 whitespace-nowrap'>
                  <div className='flex items-center gap-2'>
                    {vehicle.key_number ? (
                      <span className='inline-flex items-center gap-1 rounded-full bg-[#ffe2ce]/75 px-2.5 py-0.5 font-mono text-xs font-black text-[#c94700] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'>
                        <KeyRound className='size-3' />
                        {vehicle.key_number}
                      </span>
                    ) : (
                      <span className='text-xs text-muted-foreground/50'>—</span>
                    )}
                  </div>
                  <p className='mt-1 flex items-center gap-1 text-xs font-semibold text-muted-foreground'>
                    {vehicle.vehicle_type === 'car' ? (
                      <Car className='size-3.5' />
                    ) : (
                      <Bike className='size-3.5' />
                    )}
                    <span>
                      {vehicle.brand || (vehicle.vehicle_type === 'car' ? 'سيارة' : 'دراجة نارية')}
                      {vehicle.model_year ? ` · ${vehicle.model_year}` : ''}
                    </span>
                  </p>
                </td>

                {/* Assigned Employees (Supports Shared Vehicles) + Branch */}
                <td className='px-4 py-3'>
                  {assignedList.length > 0 ? (
                    <div className='flex flex-col gap-1'>
                      {assignedList.map((emp) => {
                        const working = Boolean(
                          emp.is_shift_active || (emp as EmployeeWithWorkingFlag).is_working
                        );
                        return (
                          <div key={emp.id} className='flex items-center gap-1.5'>
                            <span className='text-xs font-extrabold whitespace-nowrap text-foreground'>
                              {emp.name}
                            </span>
                            {working && (
                              <span
                                className='size-2 shrink-0 animate-pulse rounded-full bg-emerald-500'
                                title='يعمل الآن في الميدان'
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <span className='text-xs text-muted-foreground/60'>غير مخصص</span>
                  )}
                  <p className='mt-1 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground'>
                    <span>{getBranchName(vehicle.branch_id)}</span>
                    {assignedList.length > 1 && (
                      <span className='inline-flex items-center gap-0.5 rounded-full bg-[#e0f2fe] px-1.5 py-0.2 text-[10px] font-bold text-sky-800 dark:bg-sky-500/20 dark:text-sky-300'>
                        <Users className='size-2.5' />
                        مشترك ({assignedList.length})
                      </span>
                    )}
                  </p>
                </td>

                {/* Odometer */}
                <td className='px-4 py-3 whitespace-nowrap'>
                  {vehicle.is_odometer_broken ? (
                    <span className='inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                      <AlertTriangle className='size-3' />
                      تالف / معفى
                    </span>
                  ) : (
                    <div>
                      <span className='font-mono text-xs font-black tabular-nums text-foreground'>
                        {(vehicle.current_km ?? 0).toLocaleString('en-US')} كم
                      </span>
                      <p className='mt-0.5 font-mono text-[10px] text-muted-foreground'>
                        الكلي: {(vehicle.total_distance ?? 0).toLocaleString('en-US')} كم
                      </p>
                    </div>
                  )}
                </td>

                {/* Oil Status */}
                <td className='px-4 py-3 whitespace-nowrap'>
                  {isOilWarning ? (
                    <span className='inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-rose-700 dark:text-rose-300'>
                      <AlertTriangle className='size-3' />
                      غيار زيت ({drivenSinceOil.toLocaleString('en-US')} كم)
                    </span>
                  ) : (
                    <span className='inline-flex rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                      باقي {Math.round(vehicle.remaining_oil_km || 0)} كم
                    </span>
                  )}
                  <p className='mt-0.5 font-mono text-[10px] text-muted-foreground'>
                    آخر غيار: {(vehicle.last_oil_change_km ?? 0).toLocaleString('en-US')} كم
                  </p>
                </td>

                {/* Operational Status */}
                <td className='px-4 py-3 whitespace-nowrap'>
                  {inField ? (
                    <span className='inline-flex items-center gap-1.5 rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300'>
                      <span className='size-1.5 animate-pulse rounded-full bg-sky-500' />
                      في الميدان
                    </span>
                  ) : vehicle.status === 'MAINTENANCE' ? (
                    <span className='inline-flex rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                      في الصيانة
                    </span>
                  ) : (
                    <span className='inline-flex rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                      متاح
                    </span>
                  )}
                </td>

                {/* Registration Image */}
                <td className='px-4 py-3 text-center whitespace-nowrap'>
                  {vehicle.registration_image ? (
                    <button
                      type='button'
                      onClick={() => onPreviewRegistration(vehicle)}
                      className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-500/12 px-3 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300'
                    >
                      <FileText className='size-3.5' />
                      <span>عرض</span>
                    </button>
                  ) : (
                    <span className='text-xs text-muted-foreground/40'>—</span>
                  )}
                </td>

                {/* Actions */}
                <td className='px-4 py-3 text-center whitespace-nowrap'>
                  <div className='inline-flex items-center justify-center gap-1'>
                    <button
                      type='button'
                      onClick={() => onOilChange(vehicle)}
                      title='تسجيل تغيير زيت'
                      className={cn(
                        'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors',
                        isOilWarning
                          ? 'bg-rose-600 text-white hover:bg-rose-700'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      <Droplet className='size-3.5' />
                      <span className='hidden xl:inline'>زيت</span>
                    </button>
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
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
