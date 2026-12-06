'use client';

import React from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { ShieldCheck, UserPlus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Branch, Role } from '@/types/aams';
import type { EmployeeFormValues } from './new-employee-schema';

interface EmployeeBasicInfoCardProps {
  register: UseFormRegister<EmployeeFormValues>;
  errors: FieldErrors<EmployeeFormValues>;
  iqamaExpirationDate: string;
  onIqamaExpirationDateChange: (val: string) => void;
  licenseExpirationDate: string;
  onLicenseExpirationDateChange: (val: string) => void;
  dateOfBirth: string;
  onDateOfBirthChange: (val: string) => void;
  nationality: string;
  onNationalityChange: (val: string) => void;
  jobRole: string;
  onJobRoleChange: (val: string) => void;
  rolesList: Role[];
  selectedRoleId: string;
  onSelectedRoleIdChange: (id: string) => void;
  employeeNumber: string;
  onEmployeeNumberChange: (val: string) => void;
  isGeneralMgr: boolean;
  branches: Branch[];
  branchId: string;
  onBranchIdChange: (id: string) => void;
  children?: React.ReactNode;
}

export function EmployeeBasicInfoCard({
  register,
  errors,
  iqamaExpirationDate,
  onIqamaExpirationDateChange,
  licenseExpirationDate,
  onLicenseExpirationDateChange,
  dateOfBirth,
  onDateOfBirthChange,
  nationality,
  onNationalityChange,
  jobRole,
  onJobRoleChange,
  rolesList,
  selectedRoleId,
  onSelectedRoleIdChange,
  employeeNumber,
  onEmployeeNumberChange,
  isGeneralMgr,
  branches,
  branchId,
  onBranchIdChange,
  children
}: EmployeeBasicInfoCardProps) {
  return (
    <Card>
      <CardHeader className='border-b border-border/40 pb-4'>
        <CardTitle className='text-lg flex items-center gap-2'>
          <UserPlus className='size-5 text-primary' />
          البيانات الأساسية
        </CardTitle>
      </CardHeader>
      <CardContent className='pt-6 space-y-4'>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='name'>
              اسم الموظف الرباعي <span className='text-destructive'>*</span>
            </Label>
            <Input id='name' placeholder='مثال: أحمد محمد علي حسن' {...register('name')} />
            {errors.name && <p className='text-xs text-destructive'>{errors.name.message}</p>}
          </div>

          <div className='space-y-2'>
            <Label htmlFor='national_id'>
              رقم الهوية الوطنية / الإقامة <span className='text-destructive'>*</span>
            </Label>
            <Input
              id='national_id'
              placeholder='10 أرقام'
              dir='ltr'
              className='font-mono text-right'
              {...register('national_id')}
            />
            {errors.national_id && (
              <p className='text-xs text-destructive'>{errors.national_id.message}</p>
            )}
          </div>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-3 gap-4 pt-2'>
          <div className='space-y-2'>
            <Label htmlFor='iqama_expiration_date'>تاريخ انتهاء الإقامة / الهوية</Label>
            <Input
              id='iqama_expiration_date'
              type='date'
              value={iqamaExpirationDate}
              onChange={(e) => onIqamaExpirationDateChange(e.target.value)}
            />
          </div>

          <div className='space-y-2'>
            <Label htmlFor='license_expiration_date'>تاريخ انتهاء الرخصة</Label>
            <Input
              id='license_expiration_date'
              type='date'
              value={licenseExpirationDate}
              onChange={(e) => onLicenseExpirationDateChange(e.target.value)}
            />
          </div>

          <div className='space-y-2'>
            <Label htmlFor='date_of_birth'>تاريخ الميلاد</Label>
            <Input
              id='date_of_birth'
              type='date'
              value={dateOfBirth}
              onChange={(e) => onDateOfBirthChange(e.target.value)}
            />
          </div>

          <div className='space-y-2'>
            <Label htmlFor='nationality'>البلد / الجنسية</Label>
            <Input
              id='nationality'
              placeholder='بنجلاديش / باكستان / مصري / سعودي'
              value={nationality}
              onChange={(e) => onNationalityChange(e.target.value)}
            />
          </div>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-2 gap-4 pt-2'>
          <div className='space-y-2'>
            <Label htmlFor='job_role'>
              الوظيفة <span className='text-destructive'>*</span>
            </Label>
            <select
              id='job_role'
              value={jobRole}
              onChange={(e) => onJobRoleChange(e.target.value)}
              className='w-full h-10 px-3 rounded-xl border border-input bg-background text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20'
            >
              <option value='DRIVER'>مندوب توصيل (سائق)</option>
              <option value='SUPERVISOR'>مشرف وردية / ميداني</option>
              <option value='MECHANIC'>ميكانيكي</option>
              <option value='CLEANER'>كلينر (عامل نظافة)</option>
              <option value='ACCOUNTANT'>حسابات / إدارة مالية</option>
              <option value='OWNER'>مالك المؤسسة</option>
            </select>
          </div>
        </div>

        {/* ربط الصلاحيات الإدارية للأقسام */}
        {jobRole !== 'DRIVER' && jobRole !== 'CLEANER' && jobRole !== 'MECHANIC' && (
          <div className='p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-3'>
            <div className='flex items-center gap-2'>
              <ShieldCheck className='size-5 text-primary' />
              <div>
                <h4 className='text-sm font-bold text-foreground'>ربط الموظف بصلاحيات النظام</h4>
                <p className='text-xs text-muted-foreground'>
                  بما أن وظيفة الموظف هي (
                  {jobRole === 'SUPERVISOR' ? 'مشرف' : jobRole === 'ACCOUNTANT' ? 'حسابات' : 'مالك'}
                  )، يمكنك تحديد الدور والصلاحيات الممنوحة له.
                </p>
              </div>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-3 pt-1'>
              <div className='space-y-1.5'>
                <Label htmlFor='role_select' className='text-xs font-semibold'>
                  الدور الإداري المخصص
                </Label>
                <select
                  id='role_select'
                  value={selectedRoleId}
                  onChange={(e) => onSelectedRoleIdChange(e.target.value)}
                  className='w-full h-10 px-3 rounded-xl border border-input bg-background text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20'
                >
                  <option value=''>-- بدون دور إداري خاص --</option>
                  {rolesList.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.display_name} ({r.name})
                    </option>
                  ))}
                </select>
              </div>

              {selectedRoleId && (
                <div className='p-2.5 rounded-lg bg-background border border-border/60 text-xs flex flex-col justify-center'>
                  <span className='font-bold text-foreground'>الصلاحيات الممنوحة:</span>
                  <span className='text-muted-foreground mt-0.5 line-clamp-2'>
                    {rolesList.find((r) => r.id === selectedRoleId)?.permissions?.join('، ') ||
                      'كامل الصلاحيات'}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className='grid grid-cols-1 md:grid-cols-2 gap-4 pt-2'>
          <div className='space-y-2'>
            <Label htmlFor='employee_number'>رقم الجوال (معرف الموظف في النظام)</Label>
            <Input
              id='employee_number'
              placeholder='مثال: 0501234567'
              dir='ltr'
              className='font-mono text-right'
              value={employeeNumber}
              onChange={(e) => onEmployeeNumberChange(e.target.value)}
            />
          </div>

          {isGeneralMgr && (
            <div className='space-y-2'>
              <Label htmlFor='branch_id'>الفرع التابع له</Label>
              <select
                id='branch_id'
                value={branchId}
                onChange={(e) => onBranchIdChange(e.target.value)}
                className='w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20'
              >
                <option value=''>-- اختر الفرع --</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {children}
      </CardContent>
    </Card>
  );
}
