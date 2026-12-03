'use client';

import React, { use, useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import {
  useOfflineQuery,
  clearOfflineMemoryCache,
  clearOfflineCacheKey,
  cacheInOfflineDB
} from '@/hooks/use-offline-query';
import { employeeApi, vehicleApi, roleApi, branchApi } from '@/lib/aams/services';
import type { Employee, Role } from '@/types/aams';
import { targetWebApi } from '@/lib/aams/target-api';
import { ApplicationIdentifierSelect } from '@/components/aams/application-identifier-select';
import { VehicleSearchSelect } from '@/components/aams/vehicle-search-select';
import type { IdentifierPerformance } from '@/types/target';
import { ImageUploader } from '@/components/aams/image-uploader';
import { FormSkeleton } from '@/components/aams/skeletons';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PageContainer from '@/components/layout/page-container';
import { cn } from '@/lib/utils';
import {
  ArrowRight,
  Bike,
  Car,
  FileText,
  Gauge,
  Loader2,
  PlusCircle,
  Save,
  ShieldCheck,
  User,
  Wrench
} from 'lucide-react';

const employeeSchema = z.object({
  name: z.string().min(3, 'اسم الموظف يجب أن لا يقل عن 3 أحرف'),
  national_id: z.string().min(8, 'يرجى إدخال رقم هوية صحيح'),
  employee_number: z.string().optional(),
  key_number: z.string().optional(),
  motorcycle_number: z.string().optional(),
  application_id: z.string().optional()
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;
type WorkStatusValue = 'ACTIVE' | 'SICK_LEAVE' | 'DOC_ISSUE' | 'ABSCONDED_RESIGNED';

const SELECT_CLASS =
  'h-10 w-full rounded-xl border border-input bg-background px-3 text-base font-medium text-foreground outline-none transition-colors focus:border-ring md:text-sm';

export default function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const [personalImage, setPersonalImage] = useState('');
  const [nationalIdImage, setNationalIdImage] = useState('');
  const [drivingLicenseImage, setDrivingLicenseImage] = useState('');
  const [passportImage, setPassportImage] = useState('');
  const [vehicleRegistrationImage, setVehicleRegistrationImage] = useState('');
  const [vehicleType, setVehicleType] = useState('motorcycle');
  const [shift, setShift] = useState('morning');
  const [branchId, setBranchId] = useState('');
  const [applicationType, setApplicationType] = useState('ninja');
  const [jobRole, setJobRole] = useState('DRIVER');
  const [workStatus, setWorkStatus] = useState<WorkStatusValue>('ACTIVE');
  const [iqamaExpirationDate, setIqamaExpirationDate] = useState('');
  const [licenseExpirationDate, setLicenseExpirationDate] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [nationality, setNationality] = useState('');
  const [localizedNames, setLocalizedNames] = useState('');
  const [scanningDoc, setScanningDoc] = useState(false);
  const [selectedVehiclePlate, setSelectedVehiclePlate] = useState('');
  const [isManualVehicle, setIsManualVehicle] = useState(false);
  const [selectedIdentifier, setSelectedIdentifier] = useState<IdentifierPerformance | null>(null);
  const [applicationIdVal, setApplicationIdVal] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');

  const isDriver = jobRole === 'DRIVER';

  const { data: rolesData } = useOfflineQuery({
    queryKey: ['roles-list'],
    queryFn: () => roleApi.getAll(),
    cacheKey: 'roles_all'
  });
  const rolesList: Role[] = rolesData || [];

  const { data: branches } = useOfflineQuery({
    queryKey: ['branches'],
    queryFn: () => branchApi.getAll(),
    cacheKey: 'branches_all'
  });

  const { data: vehiclesData, isLoading: isVehiclesLoading } = useOfflineQuery({
    queryKey: ['vehicles-list'],
    queryFn: () => vehicleApi.getAll({ limit: 500 }),
    cacheKey: 'vehicles_all',
    enabled: isDriver
  });

  const vehiclesList = useMemo(() => vehiclesData?.data || [], [vehiclesData]);

  const { data: employee, isLoading } = useOfflineQuery({
    queryKey: ['employee', id],
    queryFn: () => employeeApi.getById(id),
    cacheKey: `employee_${id}`
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors }
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema)
  });

  const handleScanDocument = async (url: string, docType: 'iqama' | 'license') => {
    if (!url || scanningDoc) return;
    try {
      setScanningDoc(true);
      const toastId = toast.loading(
        docType === 'iqama'
          ? 'جارٍ قراءة بيانات الهوية / الإقامة...'
          : 'جارٍ قراءة بيانات رخصة القيادة...'
      );
      const res = await employeeApi.scanDocument(url, docType);
      toast.dismiss(toastId);
      if (res?.success) {
        const extracted: string[] = [];
        if (res.name_ar && !getValues('name')?.trim()) {
          setValue('name', res.name_ar, { shouldValidate: true });
          extracted.push('الاسم');
        }
        if (res.national_id && !getValues('national_id')?.trim()) {
          setValue('national_id', res.national_id, { shouldValidate: true });
          extracted.push('رقم الهوية');
        }
        if (res.date_of_birth) {
          setDateOfBirth(res.date_of_birth);
          extracted.push('تاريخ الميلاد');
        }
        if (res.nationality) {
          setNationality(res.nationality);
          extracted.push('الجنسية');
        }
        if (docType === 'iqama' && res.iqama_expiration_date) {
          setIqamaExpirationDate(res.iqama_expiration_date);
          extracted.push('انتهاء الإقامة');
        }
        if (docType === 'license' && res.license_expiration_date) {
          setLicenseExpirationDate(res.license_expiration_date);
          extracted.push('انتهاء الرخصة');
        }
        if (res.name_en) {
          try {
            const cur = localizedNames ? JSON.parse(localizedNames) : {};
            cur.en = res.name_en;
            setLocalizedNames(JSON.stringify(cur));
            extracted.push('الاسم الإنجليزي');
          } catch {}
        }
        if (extracted.length > 0) {
          toast.success(`تم استخراج تلقائياً: ${extracted.join('، ')}`);
        }
      }
    } catch {
      // Silent fallback if OCR unavailable
    } finally {
      setScanningDoc(false);
    }
  };

  useEffect(() => {
    if (employee) {
      reset({
        name: employee.name,
        national_id: employee.national_id,
        employee_number: employee.phone || employee.employee_number || '',
        key_number: employee.key_number || '',
        motorcycle_number: employee.motorcycle_number || '',
        application_id: employee.application_id || ''
      });
      setJobRole(employee.job_role || 'DRIVER');
      const rawWS = String((employee as { work_status?: string }).work_status || 'ACTIVE').toUpperCase();
      setWorkStatus(
        rawWS === 'SICK_LEAVE' || rawWS === 'DOC_ISSUE' || rawWS === 'ABSCONDED_RESIGNED'
          ? rawWS
          : 'ACTIVE'
      );
      setApplicationType(employee.application_type || 'ninja');
      setIqamaExpirationDate(
        employee.iqama_expiration_date ? employee.iqama_expiration_date.slice(0, 10) : ''
      );
      setLicenseExpirationDate(
        employee.license_expiration_date ? employee.license_expiration_date.slice(0, 10) : ''
      );
      setDateOfBirth(employee.date_of_birth ? employee.date_of_birth.slice(0, 10) : '');
      setNationality(employee.nationality || '');
      setLocalizedNames(employee.localized_names || '');
      setPersonalImage(employee.personal_image || '');
      setNationalIdImage(employee.national_id_image || '');
      setDrivingLicenseImage(employee.driving_license_image || '');
      setPassportImage(employee.passport_image || '');
      let regImg = employee.vehicle_registration_image || '';
      if (!regImg && employee.motorcycle_number) {
        const foundVeh = vehiclesList.find((v) => v.plate_number === employee.motorcycle_number);
        if (foundVeh?.registration_image) {
          regImg = foundVeh.registration_image;
        }
      }
      setVehicleRegistrationImage(regImg);
      setVehicleType(employee.vehicle_type || 'motorcycle');
      setShift(employee.shift || 'morning');
      setSelectedVehiclePlate(employee.motorcycle_number || '');
      setApplicationIdVal(employee.application_id || '');
      setSelectedRoleId(employee.role_id || '');
      setBranchId(employee.branch_id || '');
    }
  }, [employee, reset, vehiclesList]);

  const onSubmit = async (values: EmployeeFormValues) => {
    try {
      setSaving(true);
      const resolvedAppId = applicationIdVal || values.application_id || '';
      const resolvedMotorcycle = isDriver
        ? (isManualVehicle ? values.motorcycle_number || '' : selectedVehiclePlate || '').trim()
        : '';

      const matchedRole = rolesList.find((r) => r.id === selectedRoleId);
      const updatePayload = {
        ...values,
        phone: values.employee_number || '',
        job_role: jobRole,
        work_status: workStatus,
        branch_id: branchId || undefined,
        clear_branch: !branchId,
        iqama_expiration_date: iqamaExpirationDate || undefined,
        license_expiration_date: licenseExpirationDate || undefined,
        date_of_birth: dateOfBirth || undefined,
        nationality: nationality || undefined,
        localized_names: localizedNames || undefined,
        personal_image: personalImage,
        national_id_image: nationalIdImage,
        driving_license_image: isDriver ? drivingLicenseImage : '',
        passport_image: passportImage,
        vehicle_registration_image: isDriver && resolvedMotorcycle ? vehicleRegistrationImage : '',
        vehicle_type: isDriver ? vehicleType : '',
        motorcycle_number: resolvedMotorcycle,
        clear_motorcycle: !resolvedMotorcycle,
        key_number: isDriver && resolvedMotorcycle ? values.key_number || '' : '',
        application_type: isDriver ? applicationType : '',
        application_id: isDriver ? resolvedAppId : '',
        shift: shift || 'morning',
        role_id: selectedRoleId || undefined,
        role_name: matchedRole?.name || '',
        clear_role: !selectedRoleId,
        permissions: selectedRoleId
          ? (Array.isArray(matchedRole?.permissions)
              ? JSON.stringify(matchedRole?.permissions)
              : String(matchedRole?.permissions || '[]')) || '[]'
          : '[]'
      };

      const res = await employeeApi.update(id, updatePayload as Partial<Employee>);

      if (selectedIdentifier?.id) {
        await targetWebApi.linkIdentifierToEmployee(selectedIdentifier.id, id).catch(() => {});
        queryClient.invalidateQueries({ queryKey: ['identifiers-performance'] });
      }

      toast.success('تم تحديث بيانات الموظف بنجاح');

      const resData = (res as { data?: typeof employee })?.data || res;
      if (resData && typeof resData === 'object' && 'id' in resData && resData.id) {
        await cacheInOfflineDB(`employee_${id}`, resData).catch(() => {});
        queryClient.setQueryData(['employee', id], resData);
      } else {
        await clearOfflineCacheKey(`employee_${id}`).catch(() => {});
      }

      clearOfflineMemoryCache();
      await queryClient.invalidateQueries({ queryKey: ['employees'] });
      await queryClient.invalidateQueries({ queryKey: ['employee', id] });
      await queryClient.invalidateQueries({ queryKey: ['employee-reports', id] });
      await queryClient.invalidateQueries({ queryKey: ['all-employees-cache'] });
      await queryClient.invalidateQueries({ queryKey: ['all-employees-manual-entry'] });
      await queryClient.invalidateQueries({ queryKey: ['attendance'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      router.push(`/dashboard/employees/${id}`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string; error?: string } }; message?: string };
      toast.error(e.response?.data?.error || e.response?.data?.message || e.message || 'حدث خطأ أثناء التحديث');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <PageContainer>
        <FormSkeleton />
      </PageContainer>
    );
  }

  const selectedVehicleObj = selectedVehiclePlate
    ? vehiclesList.find((veh) => veh.plate_number === selectedVehiclePlate)
    : null;

  return (
    <PageContainer>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className='mx-auto flex w-full max-w-5xl flex-col gap-5 pb-12'
        dir='rtl'
      >
        {/* Clean Single-Row Top Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex min-w-0 items-center gap-3'>
            <Button
              type='button'
              variant='outline'
              size='icon'
              onClick={() => router.push(`/dashboard/employees/${id}`)}
              className='size-10 shrink-0 rounded-xl'
              title='العودة'
            >
              <ArrowRight className='size-4' />
            </Button>
            <div className='min-w-0'>
              <h1 className='truncate text-lg font-black text-foreground md:text-xl'>
                تعديل بيانات {employee?.name || 'الموظف'}
              </h1>
              <p className='text-xs text-muted-foreground'>
                تحديث البيانات الشخصية، الحالة الميدانية، المركبة، والمستندات
              </p>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => router.push(`/dashboard/employees/${id}`)}
              disabled={saving}
              className='h-10 rounded-xl px-4 text-xs font-bold'
            >
              إلغاء
            </Button>
            <Button
              type='submit'
              variant='brand'
              disabled={saving}
              className='h-10 gap-1.5 rounded-xl px-5 text-xs font-bold'
            >
              {saving ? <Loader2 className='size-4 animate-spin' /> : <Save className='size-4' />}
              <span>{saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
            </Button>
          </div>
        </div>

        {/* Section 1: Personal & Job Information */}
        <section className='overflow-hidden rounded-2xl border border-border/80 bg-card'>
          <div className='flex items-center gap-3 border-b border-border/60 px-5 py-3.5'>
            <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-900/40 dark:text-[#f5f5f5]'>
              <User className='size-4' />
            </div>
            <div>
              <h2 className='text-sm font-extrabold text-foreground'>البيانات الأساسية والوظيفة</h2>
              <p className='text-[11px] text-muted-foreground'>
                الاسم، الهوية، الجوال، القسم، الفرع، وتواريخ المستندات
              </p>
            </div>
          </div>

          <div className='space-y-4 p-5'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
              <div className='space-y-1.5'>
                <Label htmlFor='name' className='text-xs font-bold text-muted-foreground'>
                  اسم الموظف
                </Label>
                <Input
                  id='name'
                  {...register('name')}
                  className='h-10 rounded-xl text-base md:text-sm'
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
                  className='h-10 rounded-xl text-right font-mono text-base md:text-sm'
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
                  className='h-10 rounded-xl text-right font-mono text-base md:text-sm'
                />
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='job_role' className='text-xs font-bold text-muted-foreground'>
                  الوظيفة
                </Label>
                <select
                  id='job_role'
                  value={jobRole}
                  onChange={(e) => {
                    const val = e.target.value;
                    setJobRole(val);
                    if (val === 'SUPERVISOR') {
                      const matched = rolesList.find((r) => r.name === 'SUPERVISOR');
                      if (matched) setSelectedRoleId(matched.id);
                    } else if (val === 'ACCOUNTANT') {
                      const matched = rolesList.find((r) => r.name === 'ACCOUNTANT');
                      if (matched) setSelectedRoleId(matched.id);
                    } else if (val === 'OWNER') {
                      const matched = rolesList.find(
                        (r) => r.name === 'OWNER' || r.name === 'SUPER_ADMIN'
                      );
                      if (matched) setSelectedRoleId(matched.id);
                    } else {
                      setSelectedRoleId('');
                    }
                  }}
                  className={SELECT_CLASS}
                >
                  <option value='DRIVER'>مندوب توصيل (سائق)</option>
                  <option value='SUPERVISOR'>مشرف وردية / ميداني</option>
                  <option value='MECHANIC'>ميكانيكي</option>
                  <option value='CLEANER'>كلينر (عامل نظافة)</option>
                  <option value='ACCOUNTANT'>حسابات / إدارة مالية</option>
                  <option value='OWNER'>مالك المؤسسة</option>
                </select>
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='branch_id' className='text-xs font-bold text-muted-foreground'>
                  الفرع التابع له
                </Label>
                <select
                  id='branch_id'
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value=''>-- بدون فرع (عام) --</option>
                  {(branches || []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='nationality' className='text-xs font-bold text-muted-foreground'>
                  الجنسية
                </Label>
                <Input
                  id='nationality'
                  placeholder='بنجلاديش / باكستان / مصري / سعودي'
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className='h-10 rounded-xl text-base md:text-sm'
                />
              </div>

              <div className='space-y-1.5'>
                <Label htmlFor='date_of_birth' className='text-xs font-bold text-muted-foreground'>
                  تاريخ الميلاد
                </Label>
                <Input
                  id='date_of_birth'
                  type='date'
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className='h-10 rounded-xl font-mono text-base md:text-sm'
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
                  onChange={(e) => setIqamaExpirationDate(e.target.value)}
                  className='h-10 rounded-xl font-mono text-base md:text-sm'
                />
              </div>

              <div className='space-y-1.5'>
                <Label
                  htmlFor='license_expiration_date'
                  className='text-xs font-bold text-muted-foreground'
                >
                  انتهاء الرخصة
                </Label>
                <Input
                  id='license_expiration_date'
                  type='date'
                  value={licenseExpirationDate}
                  onChange={(e) => setLicenseExpirationDate(e.target.value)}
                  className='h-10 rounded-xl font-mono text-base md:text-sm'
                />
              </div>
            </div>

            {/* Admin Role Permissions (only for Supervisor / Accountant / Owner) */}
            {jobRole !== 'DRIVER' && jobRole !== 'CLEANER' && jobRole !== 'MECHANIC' && (
              <div className='rounded-xl border border-border/80 bg-muted/30 p-4'>
                <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <Label htmlFor='role_select' className='text-xs font-bold text-foreground'>
                      الدور الإداري وصلاحيات النظام
                    </Label>
                    <select
                      id='role_select'
                      value={selectedRoleId}
                      onChange={(e) => setSelectedRoleId(e.target.value)}
                      className={SELECT_CLASS}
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
                    <div className='flex flex-col justify-center rounded-xl border border-border/60 bg-background px-3.5 py-2 text-xs'>
                      <span className='font-bold text-foreground'>الصلاحيات الممنوحة:</span>
                      <span className='mt-0.5 line-clamp-2 text-muted-foreground'>
                        {rolesList
                          .find((r) => r.id === selectedRoleId)
                          ?.permissions?.join('، ') || 'كامل الصلاحيات'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Field Status & Operations (Drivers only) */}
        {isDriver && (
          <section className='overflow-hidden rounded-2xl border border-border/80 bg-card'>
            <div className='flex items-center gap-3 border-b border-border/60 px-5 py-3.5'>
              <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-900/40 dark:text-[#f5f5f5]'>
                <ShieldCheck className='size-4' />
              </div>
              <div>
                <h2 className='text-sm font-extrabold text-foreground'>الحالة الميدانية والتشغيل</h2>
                <p className='text-[11px] text-muted-foreground'>
                  حالة المندوب في الميدان، رقم المفتاح، الوردية، والتطبيق والمعرّف
                </p>
              </div>
            </div>

            <div className='space-y-5 p-5'>
              {/* 4-option Work Status Selector */}
              <div className='space-y-2'>
                <Label className='text-xs font-bold text-muted-foreground'>الحالة الميدانية</Label>
                <div className='grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4'>
                  {(
                    [
                      {
                        value: 'ACTIVE',
                        label: 'نشط (قوة أساسية)',
                        desc: 'يظهر في الميدان والحضور',
                        activeClass:
                          'border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      },
                      {
                        value: 'SICK_LEAVE',
                        label: 'مريض / حادث',
                        desc: 'مستبعد مؤقتاً من الميدان',
                        activeClass:
                          'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                      },
                      {
                        value: 'DOC_ISSUE',
                        label: 'مشكلة رخصة / إقامة',
                        desc: 'مستبعد حتى حل المشكلة',
                        activeClass:
                          'border-rose-500 bg-rose-500/10 text-rose-800 dark:text-rose-300'
                      },
                      {
                        value: 'ABSCONDED_RESIGNED',
                        label: 'هروب / استقالة',
                        desc: 'في آخر القائمة مع حفظ سجلاته',
                        activeClass:
                          'border-slate-500 bg-slate-500/15 text-slate-800 dark:text-slate-200'
                      }
                    ] as const
                  ).map((opt) => {
                    const selected = workStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type='button'
                        onClick={() => setWorkStatus(opt.value)}
                        className={cn(
                          'flex min-h-[58px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-start transition-colors',
                          selected
                            ? opt.activeClass
                            : 'border-border bg-background text-foreground hover:bg-muted/40'
                        )}
                      >
                        <span className='text-xs font-extrabold'>{opt.label}</span>
                        <span className='mt-0.5 text-[11px] opacity-75'>{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
                <div className='space-y-1.5'>
                  <Label htmlFor='key_number' className='text-xs font-bold text-muted-foreground'>
                    رقم المفتاح
                  </Label>
                  <Input
                    id='key_number'
                    dir='ltr'
                    {...register('key_number')}
                    className='h-10 rounded-xl text-right font-mono text-base font-bold md:text-sm'
                  />
                </div>

                <div className='space-y-1.5'>
                  <Label htmlFor='shift' className='text-xs font-bold text-muted-foreground'>
                    الوردية (الشفت)
                  </Label>
                  <select
                    id='shift'
                    value={shift}
                    onChange={(e) => setShift(e.target.value)}
                    className={SELECT_CLASS}
                  >
                    <option value='morning'>صباحي</option>
                    <option value='evening'>مسائي</option>
                    <option value='night'>ليلي متأخر</option>
                  </select>
                </div>

                <div className='space-y-1.5'>
                  <Label
                    htmlFor='application_type'
                    className='text-xs font-bold text-muted-foreground'
                  >
                    التطبيق
                  </Label>
                  <select
                    id='application_type'
                    value={applicationType}
                    onChange={(e) => setApplicationType(e.target.value)}
                    className={SELECT_CLASS}
                  >
                    <option value='ninja'>نينجا (Ninja)</option>
                    <option value='keeta'>كيتا (Keeta)</option>
                    <option value='toyou'>تويو (ToYou)</option>
                    <option value='hungerstation'>هنقرستيشن (HungerStation)</option>
                    <option value='jahez'>جاهز (Jahez)</option>
                    <option value='mrsool'>مرسول (Mrsool)</option>
                    <option value='shgardi'>شقردي (Shgardi)</option>
                    <option value='other'>أخرى / عام</option>
                  </select>
                </div>
              </div>

              <ApplicationIdentifierSelect
                value={applicationIdVal}
                currentEmployeeId={id}
                onChange={(val, item) => {
                  setApplicationIdVal(val);
                  setValue('application_id', val);
                  setSelectedIdentifier(item || null);
                }}
                onApplicationTypeChange={(type) => setApplicationType(type)}
              />
            </div>
          </section>
        )}

        {/* Section 3: Assigned Vehicle (Drivers only) */}
        {isDriver && (
          <section className='overflow-hidden rounded-2xl border border-border/80 bg-card'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5'>
              <div className='flex items-center gap-3'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#ffedd5] text-[#212121] dark:bg-orange-900/40 dark:text-[#f5f5f5]'>
                  <Bike className='size-4' />
                </div>
                <div>
                  <h2 className='text-sm font-extrabold text-foreground'>المركبة / الدباب</h2>
                  <p className='text-[11px] text-muted-foreground'>
                    اختيار من أسطول المركبات أو إدخال رقم لوحة يدوياً
                  </p>
                </div>
              </div>

              <div className='flex items-center gap-3'>
                <button
                  type='button'
                  onClick={() => {
                    setIsManualVehicle(!isManualVehicle);
                    if (!isManualVehicle) setSelectedVehiclePlate('');
                  }}
                  className='cursor-pointer text-xs font-bold text-primary hover:underline'
                >
                  {isManualVehicle ? 'اختيار من الأسطول' : '+ إدخال لوحة يدوياً'}
                </button>
                <Link
                  href='/dashboard/vehicles'
                  target='_blank'
                  className='inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground'
                >
                  <PlusCircle className='size-3.5' />
                  الأسطول
                </Link>
              </div>
            </div>

            <div className='space-y-3 p-5'>
              {!isManualVehicle ? (
                <>
                  <VehicleSearchSelect
                    vehicles={vehiclesList}
                    value={selectedVehiclePlate}
                    loading={isVehiclesLoading}
                    onChange={(plate, matched) => {
                      setSelectedVehiclePlate(plate);
                      setValue('motorcycle_number', plate);
                      if (!plate) {
                        setValue('key_number', '');
                        setVehicleRegistrationImage('');
                      } else if (matched) {
                        if (matched.key_number) setValue('key_number', matched.key_number);
                        setVehicleType(
                          matched.type === 'CAR' || matched.vehicle_type === 'car'
                            ? 'car'
                            : 'motorcycle'
                        );
                        if (matched.registration_image) {
                          setVehicleRegistrationImage(matched.registration_image);
                        }
                      }
                    }}
                  />

                  {selectedVehicleObj && (
                    <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-xs'>
                      <div className='flex items-center gap-2.5'>
                        <div className='flex size-8 items-center justify-center rounded-lg bg-[#e0f2fe] text-[#212121] dark:bg-sky-900/40 dark:text-[#f5f5f5]'>
                          {selectedVehicleObj.type === 'CAR' ? (
                            <Car className='size-4' />
                          ) : (
                            <Bike className='size-4' />
                          )}
                        </div>
                        <div>
                          <p className='font-bold text-foreground'>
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
                        <span className='inline-flex items-center gap-1 rounded-lg border border-border/70 bg-background px-2.5 py-1 font-mono font-bold'>
                          <Gauge className='size-3.5 text-muted-foreground' />
                          {selectedVehicleObj.current_km.toLocaleString('en-US')} كم
                        </span>
                        <span className='inline-flex items-center gap-1 rounded-lg border border-border/70 bg-background px-2.5 py-1 font-bold'>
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
                    <Label
                      htmlFor='vehicle_type'
                      className='text-xs font-bold text-muted-foreground'
                    >
                      نوع المركبة
                    </Label>
                    <select
                      id='vehicle_type'
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      className={SELECT_CLASS}
                    >
                      <option value='motorcycle'>دراجة نارية (دباب)</option>
                      <option value='car'>سيارة</option>
                    </select>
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
                      className='h-10 rounded-xl text-base md:text-sm'
                    />
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Section 4: Documents & Photos */}
        <section className='overflow-hidden rounded-2xl border border-border/80 bg-card'>
          <div className='flex items-center gap-3 border-b border-border/60 px-5 py-3.5'>
            <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-900/40 dark:text-[#f5f5f5]'>
              <FileText className='size-4' />
            </div>
            <div>
              <h2 className='text-sm font-extrabold text-foreground'>المستندات والصور</h2>
              <p className='text-[11px] text-muted-foreground'>
                رفع صورة الهوية أو الرخصة يستخرج التواريخ والبيانات تلقائياً
              </p>
            </div>
          </div>

          <div className='grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3'>
            <ImageUploader
              label='الصورة الشخصية'
              value={personalImage}
              onChange={setPersonalImage}
              category='personal'
              description='صورة الموظف'
            />

            <ImageUploader
              label='الهوية / الإقامة'
              value={nationalIdImage}
              onChange={(url) => {
                setNationalIdImage(url);
                if (url) handleScanDocument(url, 'iqama');
              }}
              category='national_id'
              description={scanningDoc ? 'جارٍ القراءة...' : 'تستخرج البيانات تلقائياً'}
            />

            <ImageUploader
              label='جواز السفر'
              value={passportImage}
              onChange={setPassportImage}
              category='passport'
              description='صورة الجواز'
            />

            {isDriver && (
              <>
                <ImageUploader
                  label='رخصة القيادة'
                  value={drivingLicenseImage}
                  onChange={(url) => {
                    setDrivingLicenseImage(url);
                    if (url) handleScanDocument(url, 'license');
                  }}
                  category='license'
                  description={scanningDoc ? 'جارٍ القراءة...' : 'تستخرج البيانات تلقائياً'}
                />

                <ImageUploader
                  label='استمارة المركبة'
                  value={vehicleRegistrationImage}
                  onChange={setVehicleRegistrationImage}
                  category='registration'
                  description='رخصة السير'
                />
              </>
            )}
          </div>
        </section>

        {/* Bottom Save Bar */}
        <div className='flex items-center justify-end gap-2.5'>
          <Button
            type='button'
            variant='outline'
            onClick={() => router.push(`/dashboard/employees/${id}`)}
            disabled={saving}
            className='h-11 rounded-xl px-5 font-bold'
          >
            إلغاء
          </Button>
          <Button
            type='submit'
            variant='brand'
            disabled={saving}
            className='h-11 gap-2 rounded-xl px-6 font-bold'
          >
            {saving ? <Loader2 className='size-4 animate-spin' /> : <Save className='size-4' />}
            <span>{saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}
