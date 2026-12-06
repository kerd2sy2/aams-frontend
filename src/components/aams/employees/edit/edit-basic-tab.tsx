'use client';

import { Calendar, User } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { DASHBOARD_CARD } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { Branch, Role } from '@/types/aams';
import { JOB_ROLE_OPTIONS, type EmployeeFormValues } from './employee-edit-schema';

interface EditBasicTabProps {
  visible: boolean;
  register: UseFormRegister<EmployeeFormValues>;
  errors: FieldErrors<EmployeeFormValues>;
  nationality: string;
  onChangeNationality: (v: string) => void;
  jobRole: string;
  jobRoleLabel: string;
  onChangeJobRole: (v: string) => void;
  branchId: string;
  branchLabel: string;
  branches?: Branch[];
  onChangeBranchId: (v: string) => void;
  rolesList: Role[];
  selectedRoleId: string;
  adminRoleObj?: Role;
  adminRoleLabel: string;
  onChangeSelectedRoleId: (v: string) => void;
  dateOfBirth: string;
  onChangeDateOfBirth: (v: string) => void;
  iqamaExpirationDate: string;
  onChangeIqamaExpirationDate: (v: string) => void;
  licenseExpirationDate: string;
  onChangeLicenseExpirationDate: (v: string) => void;
}

export function EditBasicTab({
  visible,
  register,
  errors,
  nationality,
  onChangeNationality,
  jobRole,
  jobRoleLabel,
  onChangeJobRole,
  branchId,
  branchLabel,
  branches,
  onChangeBranchId,
  rolesList,
  selectedRoleId,
  adminRoleObj,
  adminRoleLabel,
  onChangeSelectedRoleId,
  dateOfBirth,
  onChangeDateOfBirth,
  iqamaExpirationDate,
  onChangeIqamaExpirationDate,
  licenseExpirationDate,
  onChangeLicenseExpirationDate
}: EditBasicTabProps) {
  return (
    <div className={cn(!visible && 'hidden')}>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-12'>
        <section className={cn(DASHBOARD_CARD, 'lg:col-span-8')}>
          <div className='mb-4 flex items-center gap-2.5'>
            <div className='flex size-9 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
              <User className='size-4' strokeWidth={2.2} />
            </div>
            <h2 className='text-[15px] font-extrabold text-foreground'>
              البيانات الشخصية والوظيفة
            </h2>
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-1.5'>
              <Label htmlFor='name' className='text-xs font-bold text-muted-foreground'>
                الاسم الكامل
              </Label>
              <Input
                id='name'
                {...register('name')}
                className='h-10 rounded-xl bg-muted/30 text-base md:text-sm'
              />
              {errors.name && <p className='text-xs text-destructive'>{errors.name.message}</p>}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='national_id' className='text-xs font-bold text-muted-foreground'>
                رقم الهوية / الإقامة
              </Label>
              <Input
                id='national_id'
                dir='ltr'
                {...register('national_id')}
                className='h-10 rounded-xl bg-muted/30 text-right font-mono text-base md:text-sm'
              />
              {errors.national_id && (
                <p className='text-xs text-destructive'>{errors.national_id.message}</p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='employee_number' className='text-xs font-bold text-muted-foreground'>
                رقم الجوال
              </Label>
              <Input
                id='employee_number'
                dir='ltr'
                {...register('employee_number')}
                className='h-10 rounded-xl bg-muted/30 text-right font-mono text-base md:text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='nationality' className='text-xs font-bold text-muted-foreground'>
                الجنسية
              </Label>
              <Input
                id='nationality'
                placeholder='مثال: باكستان / بنجلاديش / مصري'
                value={nationality}
                onChange={(e) => onChangeNationality(e.target.value)}
                className='h-10 rounded-xl bg-muted/30 text-base md:text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-bold text-muted-foreground'>الوظيفة</Label>
              <Select
                value={jobRole}
                onValueChange={(val) => {
                  const next = val || 'DRIVER';
                  onChangeJobRole(next);
                  if (next === 'SUPERVISOR') {
                    const matched = rolesList.find((r) => r.name === 'SUPERVISOR');
                    if (matched) onChangeSelectedRoleId(matched.id);
                  } else if (next === 'ACCOUNTANT') {
                    const matched = rolesList.find((r) => r.name === 'ACCOUNTANT');
                    if (matched) onChangeSelectedRoleId(matched.id);
                  } else if (next === 'OWNER') {
                    const matched = rolesList.find(
                      (r) => r.name === 'OWNER' || r.name === 'SUPER_ADMIN'
                    );
                    if (matched) onChangeSelectedRoleId(matched.id);
                  } else {
                    onChangeSelectedRoleId('');
                  }
                }}
              >
                <SelectTrigger className='h-10 w-full rounded-xl bg-muted/30'>
                  <SelectValue>{jobRoleLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {JOB_ROLE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-bold text-muted-foreground'>الفرع</Label>
              <Select
                value={branchId || '__none__'}
                onValueChange={(val) => onChangeBranchId(val === '__none__' || !val ? '' : val)}
              >
                <SelectTrigger className='h-10 w-full rounded-xl bg-muted/30'>
                  <SelectValue>{branchLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='__none__'>بدون فرع (عام)</SelectItem>
                  {(branches || []).map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {jobRole !== 'DRIVER' && jobRole !== 'CLEANER' && jobRole !== 'MECHANIC' && (
            <div className='mt-4 rounded-2xl border border-border/80 bg-muted/35 p-4'>
              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <Label className='text-xs font-bold text-foreground'>
                    الدور الإداري وصلاحيات النظام
                  </Label>
                  <Select
                    value={selectedRoleId || '__none__'}
                    onValueChange={(val) =>
                      onChangeSelectedRoleId(val === '__none__' || !val ? '' : val)
                    }
                  >
                    <SelectTrigger className='h-10 w-full rounded-xl bg-background'>
                      <SelectValue>{adminRoleLabel}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='__none__'>بدون دور إداري خاص</SelectItem>
                      {rolesList.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.display_name} ({r.name})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {adminRoleObj && (
                  <div className='flex flex-col justify-center rounded-xl border border-border/60 bg-background px-3.5 py-2 text-xs'>
                    <span className='font-bold text-foreground'>الصلاحيات الممنوحة:</span>
                    <span className='mt-0.5 line-clamp-2 text-muted-foreground'>
                      {adminRoleObj.permissions?.join('، ') || 'كامل الصلاحيات'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        <section className={cn(DASHBOARD_CARD, 'lg:col-span-4')}>
          <div className='mb-4 flex items-center gap-2.5'>
            <div className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Calendar className='size-4' strokeWidth={2.2} />
            </div>
            <h2 className='text-[15px] font-extrabold text-foreground'>التواريخ والصلاحية</h2>
          </div>

          <div className='space-y-4'>
            <div className='space-y-1.5'>
              <Label htmlFor='date_of_birth' className='text-xs font-bold text-muted-foreground'>
                تاريخ الميلاد
              </Label>
              <Input
                id='date_of_birth'
                type='date'
                value={dateOfBirth}
                onChange={(e) => onChangeDateOfBirth(e.target.value)}
                className='h-10 rounded-xl bg-muted/30 font-mono text-base md:text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label
                htmlFor='iqama_expiration_date'
                className='text-xs font-bold text-muted-foreground'
              >
                انتهاء الإقامة / الهوية
              </Label>
              <Input
                id='iqama_expiration_date'
                type='date'
                value={iqamaExpirationDate}
                onChange={(e) => onChangeIqamaExpirationDate(e.target.value)}
                className='h-10 rounded-xl bg-muted/30 font-mono text-base md:text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label
                htmlFor='license_expiration_date'
                className='text-xs font-bold text-muted-foreground'
              >
                انتهاء رخصة القيادة
              </Label>
              <Input
                id='license_expiration_date'
                type='date'
                value={licenseExpirationDate}
                onChange={(e) => onChangeLicenseExpirationDate(e.target.value)}
                className='h-10 rounded-xl bg-muted/30 font-mono text-base md:text-sm'
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
