'use client';

import React, { use, useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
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
import type { Role } from '@/types/aams';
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
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/page-header';
import PageContainer from '@/components/layout/page-container';
import Link from 'next/link';
import {
  Edit,
  ArrowRight,
  Loader2,
  Save,
  Bike,
  Car,
  Building2,
  Gauge,
  PlusCircle,
  Wrench,
  ShieldCheck,
  Clock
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
  const [workStatus, setWorkStatus] = useState<
    'ACTIVE' | 'SICK_LEAVE' | 'DOC_ISSUE' | 'ABSCONDED_RESIGNED'
  >('ACTIVE');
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

  // Fetch roles for permissions assignment
  const { data: rolesData } = useOfflineQuery({
    queryKey: ['roles-list'],
    queryFn: () => roleApi.getAll(),
    cacheKey: 'roles_all'
  });
  const rolesList: Role[] = rolesData || [];

  // Fetch branches
  const { data: branches } = useOfflineQuery({
    queryKey: ['branches'],
    queryFn: () => branchApi.getAll(),
    cacheKey: 'branches_all'
  });

  // Fetch registered fleet vehicles from /dashboard/vehicles
  const { data: vehiclesData, isLoading: isVehiclesLoading } = useOfflineQuery({
    queryKey: ['vehicles-list'],
    queryFn: () => vehicleApi.getAll({ limit: 500 }),
    cacheKey: 'vehicles_all',
    enabled: isDriver
  });

  const vehiclesList = useMemo(() => {
    return vehiclesData?.data || [];
  }, [vehiclesData]);

  const { data: employee, isLoading } = useOfflineQuery({
    queryKey: ['employee', id],
    queryFn: () => employeeApi.getById(id),
    cacheKey: `employee_${id}`
  });

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    reset,
    formState: { errors }
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema)
  });

  const handleScanDocument = async (url: string, docType: 'iqama' | 'license') => {
    if (!url) return;
    try {
      setScanningDoc(true);
      const toastId = toast.loading(
        docType === 'iqama'
          ? 'جارٍ قراءة بيانات الإقامة تلقائياً...'
          : 'جارٍ قراءة بيانات الرخصة تلقائياً...'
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
      const rawWS = String((employee as any).work_status || 'ACTIVE').toUpperCase();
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
        const foundVeh = vehiclesList.find(
          (v: any) => v.plate_number === employee.motorcycle_number
        );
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
  }, [employee, reset]);

  const onSubmit = async (values: EmployeeFormValues) => {
    try {
      setSaving(true);
      const resolvedAppId = applicationIdVal || values.application_id || '';
      const resolvedMotorcycle = isDriver
        ? (isManualVehicle ? values.motorcycle_number || '' : selectedVehiclePlate || '').trim()
        : '';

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
        role_name: rolesList.find((r) => r.id === selectedRoleId)?.name || '',
        clear_role: !selectedRoleId,
        permissions: selectedRoleId
          ? (Array.isArray(rolesList.find((r) => r.id === selectedRoleId)?.permissions)
              ? JSON.stringify(rolesList.find((r) => r.id === selectedRoleId)?.permissions)
              : (rolesList.find((r) => r.id === selectedRoleId)?.permissions as any)) || '[]'
          : '[]'
      };

      const res = await employeeApi.update(id, updatePayload as any);

      // Link identifier if chosen
      if (selectedIdentifier?.id) {
        await targetWebApi.linkIdentifierToEmployee(selectedIdentifier.id, id).catch(() => {});
        queryClient.invalidateQueries({ queryKey: ['identifiers-performance'] });
      }

      toast.success('تم تحديث بيانات الموظف بنجاح');

      const resData = (res as any)?.data || res;
      if (resData && typeof resData === 'object' && resData.id) {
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
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'حدث خطأ أثناء التحديث');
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

  return (
    <PageContainer>
      <div className='space-y-6 w-full max-w-6xl mx-auto pb-10' dir='rtl'>
        <PageHeader
          category='تعديل الموظف'
          title={`تعديل بيانات ${employee?.name || ''}`}
          description='تحديث المعلومات الشخصية والوظيفة والمستندات المرفقة'
          actions={
            <Button
              variant='outline'
              onClick={() => router.push(`/dashboard/employees/${id}`)}
              className='gap-2'
            >
              <ArrowRight className='size-4' />
              العودة
            </Button>
          }
        />

        <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
          <Card>
            <CardHeader className='border-b border-border/40 pb-4'>
              <CardTitle className='text-lg flex items-center gap-2'>
                <Edit className='size-5 text-primary' />
                البيانات الأساسية
              </CardTitle>
            </CardHeader>
            <CardContent className='pt-6 space-y-4'>
              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='name'>اسم الموظف</Label>
                  <Input id='name' {...register('name')} />
                  {errors.name && <p className='text-xs text-destructive'>{errors.name.message}</p>}
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='national_id'>رقم الهوية الوطنية / الإقامة</Label>
                  <Input
                    id='national_id'
                    dir='ltr'
                    className='font-mono text-right'
                    {...register('national_id')}
                  />
                  {errors.national_id && (
                    <p className='text-xs text-destructive'>{errors.national_id.message}</p>
                  )}
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='employee_number'>رقم الجوال</Label>
                  <Input
                    id='employee_number'
                    dir='ltr'
                    className='font-mono text-right'
                    {...register('employee_number')}
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='job_role'>الوظيفة</Label>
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

                <div className='space-y-2'>
                  <Label htmlFor='branch_id' className='flex items-center gap-1.5'>
                    <Building2 className='size-3.5 text-primary' />
                    الفرع التابع له
                  </Label>
                  <select
                    id='branch_id'
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className='w-full h-10 px-3 rounded-xl border border-input bg-background text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20'
                  >
                    <option value=''>-- بدون فرع (عام) --</option>
                    {(branches || []).map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='iqama_expiration_date'>تاريخ انتهاء الإقامة / الهوية</Label>
                  <Input
                    id='iqama_expiration_date'
                    type='date'
                    value={iqamaExpirationDate}
                    onChange={(e) => setIqamaExpirationDate(e.target.value)}
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='license_expiration_date'>تاريخ انتهاء الرخصة</Label>
                  <Input
                    id='license_expiration_date'
                    type='date'
                    value={licenseExpirationDate}
                    onChange={(e) => setLicenseExpirationDate(e.target.value)}
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='date_of_birth'>تاريخ الميلاد</Label>
                  <Input
                    id='date_of_birth'
                    type='date'
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='nationality'>البلد / الجنسية</Label>
                  <Input
                    id='nationality'
                    placeholder='بنجلاديش / باكستان / مصري / سعودي'
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                  />
                </div>
              </div>

              {/* ربط الصلاحيات الإدارية للأقسام */}
              {jobRole !== 'DRIVER' && jobRole !== 'CLEANER' && jobRole !== 'MECHANIC' && (
                <div className='p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-3'>
                  <div className='flex items-center gap-2'>
                    <ShieldCheck className='size-5 text-primary' />
                    <div>
                      <h4 className='text-sm font-bold text-foreground'>
                        ربط الموظف بصلاحيات النظام
                      </h4>
                      <p className='text-xs text-muted-foreground'>
                        بما أن وظيفة الموظف هي (
                        {jobRole === 'SUPERVISOR'
                          ? 'مشرف'
                          : jobRole === 'ACCOUNTANT'
                            ? 'حسابات'
                            : 'مالك'}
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
                        onChange={(e) => setSelectedRoleId(e.target.value)}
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
                          {rolesList
                            .find((r) => r.id === selectedRoleId)
                            ?.permissions?.join('، ') || 'كامل الصلاحيات'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {isDriver ? (
                <>
                  {/* الحالة الميدانية (قوة أساسية / مريض / مشكلة رخصة وإقامة) */}
                  <div className='rounded-2xl border border-border/70 bg-muted/25 p-4 space-y-2.5'>
                    <div className='flex flex-col gap-0.5'>
                      <Label className='text-sm font-bold text-foreground'>
                        الحالة الميدانية للمندوب
                      </Label>
                      <p className='text-xs text-muted-foreground'>
                        المناديب بحالة «مريض / حادث» أو «مشكلة رخصة / إقامة» أو «هروب / استقالة» يتم استبعادهم تلقائياً من قوائم الميدان والحضور والإحصائيات مع الاحتفاظ بكامل طلباتهم ومخالفاتهم وسجلاتهم.
                      </p>
                    </div>
                    <div className='grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4'>
                      {(
                        [
                          {
                            value: 'ACTIVE',
                            label: 'نشط (قوة أساسية)',
                            desc: 'يظهر في الميدان والحضور',
                            activeClass:
                              'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                          },
                          {
                            value: 'SICK_LEAVE',
                            label: 'مريض / حادث',
                            desc: 'مستبعد مؤقتاً من الميدان',
                            activeClass:
                              'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/30'
                          },
                          {
                            value: 'DOC_ISSUE',
                            label: 'مشكلة رخصة / إقامة',
                            desc: 'مستبعد حتى حل المشكلة',
                            activeClass:
                              'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/30'
                          },
                          {
                            value: 'ABSCONDED_RESIGNED',
                            label: 'هروب / استقالة',
                            desc: 'يظهر بالآخر مع حفظ كل سجلاته',
                            activeClass:
                              'border-slate-500 bg-slate-500/15 text-slate-800 dark:text-slate-200 ring-1 ring-slate-500/30'
                          }
                        ] as const
                      ).map((opt) => {
                        const selected = workStatus === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type='button'
                            onClick={() => setWorkStatus(opt.value)}
                            className={`flex min-h-[60px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-start transition-all ${
                              selected
                                ? opt.activeClass
                                : 'border-border bg-background text-foreground hover:bg-muted/50'
                            }`}
                          >
                            <span className='text-xs font-extrabold'>{opt.label}</span>
                            <span className='mt-0.5 text-[11px] opacity-75'>{opt.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4 pt-2'>
                    <div className='space-y-2'>
                      <Label htmlFor='key_number'>رقم المفتاح</Label>
                      <Input
                        id='key_number'
                        dir='ltr'
                        className='font-mono text-right'
                        {...register('key_number')}
                      />
                    </div>

                    <div className='space-y-2'>
                      <Label htmlFor='application_type'>التطبيق</Label>
                      <select
                        id='application_type'
                        value={applicationType}
                        onChange={(e) => setApplicationType(e.target.value)}
                        className='w-full h-10 px-3 rounded-xl border border-input bg-background text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20'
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
                        currentEmployeeId={id}
                        onChange={(val, item) => {
                          setApplicationIdVal(val);
                          setValue('application_id', val);
                          setSelectedIdentifier(item || null);
                        }}
                        onApplicationTypeChange={(type) => {
                          setApplicationType(type);
                        }}
                      />
                    </div>

                    <div className='space-y-2'>
                      <Label htmlFor='shift' className='flex items-center gap-1.5 font-bold'>
                        <Clock className='size-3.5 text-primary' />
                        وردية العمل (الشفت)
                      </Label>
                      <select
                        id='shift'
                        value={shift}
                        onChange={(e) => setShift(e.target.value)}
                        className='w-full h-10 px-3 rounded-xl border border-input bg-background text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20'
                      >
                        <option value='morning'>وردية صباحية (صبح)</option>
                        <option value='evening'>وردية مسائية (ليل)</option>
                        <option value='night'>وردية ليلية متأخرة</option>
                      </select>
                    </div>
                  </div>

                  {/* Vehicle Selection from /dashboard/vehicles */}
                  <div className='pt-3 border-t border-border/40 space-y-3'>
                    <div className='flex items-center justify-between'>
                      <Label className='text-sm font-semibold flex items-center gap-1.5'>
                        <Bike className='size-4 text-primary' />
                        اختيار الدباب / المركبة من الأسطول (خاص بالمندوب)
                      </Label>
                      <div className='flex items-center gap-3'>
                        <button
                          type='button'
                          onClick={() => {
                            setIsManualVehicle(!isManualVehicle);
                            if (!isManualVehicle) {
                              setSelectedVehiclePlate('');
                            }
                          }}
                          className='text-xs text-primary hover:underline font-medium cursor-pointer'
                        >
                          {isManualVehicle ? '← اختيار من دبابات الأسطول' : '+ إدخال رقم لوحة يدوي'}
                        </button>
                        <Link
                          href='/dashboard/vehicles'
                          target='_blank'
                          className='text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1'
                        >
                          <PlusCircle className='size-3.5' />
                          إدارة الأسطول
                        </Link>
                      </div>
                    </div>

                    {!isManualVehicle ? (
                      <div className='space-y-3'>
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
                              if (matched.key_number) {
                                setValue('key_number', matched.key_number);
                              }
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

                        {selectedVehiclePlate &&
                          (() => {
                            const v = vehiclesList.find(
                              (veh) => veh.plate_number === selectedVehiclePlate
                            );
                            if (!v) return null;
                            return (
                              <div className='p-3.5 rounded-xl border border-primary/20 bg-primary/5 flex flex-wrap items-center justify-between gap-3 text-xs'>
                                <div className='flex items-center gap-3'>
                                  <div className='size-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center font-bold'>
                                    {v.type === 'CAR' ? (
                                      <Car className='size-5' />
                                    ) : (
                                      <Bike className='size-5' />
                                    )}
                                  </div>
                                  <div>
                                    <p className='font-bold text-foreground text-sm'>
                                      {v.type === 'CAR' ? 'سيارة' : 'دباب'} لوحة:{' '}
                                      <span className='font-mono text-primary font-black'>
                                        {v.plate_number}
                                      </span>
                                    </p>
                                    <p className='text-muted-foreground text-[11px]'>
                                      {v.make} {v.model} {v.year ? `(${v.year})` : ''}{' '}
                                      {v.color ? `| اللون: ${v.color}` : ''}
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
                                      {v.current_km.toLocaleString('en-US')} كم
                                    </span>
                                  </div>

                                  <div className='px-3 py-1.5 rounded-lg bg-background border'>
                                    <span className='text-muted-foreground text-[10px] block'>
                                      حالة تغيير الزيت
                                    </span>
                                    <span className='font-medium text-xs flex items-center gap-1'>
                                      <Wrench className='size-3.5 text-amber-500' />
                                      {v.oil_interval_km &&
                                      v.current_km - (v.last_oil_change_km || 0) >=
                                        v.oil_interval_km ? (
                                        <span className='text-destructive font-bold'>
                                          يحتاج تغيير زيت
                                        </span>
                                      ) : (
                                        <span className='text-emerald-600 dark:text-emerald-400 font-bold'>
                                          سليم
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })()}
                      </div>
                    ) : (
                      <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div className='space-y-2'>
                          <Label htmlFor='vehicle_type'>نوع المركبة</Label>
                          <select
                            id='vehicle_type'
                            value={vehicleType}
                            onChange={(e) => setVehicleType(e.target.value)}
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
                  </div>
                </>
              ) : (
                <div className='p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-3 text-xs'>
                  <div className='size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0'>
                    <ShieldCheck className='size-5' />
                  </div>
                  <div>
                    <p className='font-bold text-foreground text-sm'>
                      بيانات الوظيفة:{' '}
                      {jobRole === 'SUPERVISOR'
                        ? 'مشرف وردية'
                        : jobRole === 'MANAGEMENT'
                          ? 'إدارة'
                          : 'عامل'}
                    </p>
                    <p className='text-xs text-muted-foreground mt-0.5'>
                      الوظيفة إدارية/إشرافية ولا تتطلب تخصيص مركبة أو رقم مفتاح أو تطبيق توصيل.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Document Uploads Card */}
          <Card>
            <CardHeader className='border-b border-border/40 pb-4'>
              <CardTitle className='text-lg flex items-center gap-2'>
                <Building2 className='size-5 text-primary' />
                المستندات والصور
              </CardTitle>
            </CardHeader>
            <CardContent className='pt-6'>
              <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
                <ImageUploader
                  label='الصورة الشخصية'
                  value={personalImage}
                  onChange={setPersonalImage}
                  category='personal'
                  description='صورة الموظف'
                />

                <ImageUploader
                  label='صورة الهوية / الإقامة'
                  value={nationalIdImage}
                  onChange={(url) => {
                    setNationalIdImage(url);
                    if (url) handleScanDocument(url, 'iqama');
                  }}
                  category='national_id'
                  description={scanningDoc ? 'جارٍ استخراج البيانات...' : 'تستخرج البيانات تلقائياً'}
                />

                <ImageUploader
                  label='صورة جواز السفر'
                  value={passportImage}
                  onChange={setPassportImage}
                  category='passport'
                  description='صورة جواز السفر'
                />

                {isDriver ? (
                  <>
                    <ImageUploader
                      label='صورة رخصة القيادة'
                      value={drivingLicenseImage}
                      onChange={(url) => {
                        setDrivingLicenseImage(url);
                        if (url) handleScanDocument(url, 'license');
                      }}
                      category='license'
                      description={
                        scanningDoc ? 'جارٍ استخراج البيانات...' : 'تستخرج البيانات تلقائياً'
                      }
                    />

                    <ImageUploader
                      label='صورة رخصة السير (الاستمارة)'
                      value={vehicleRegistrationImage}
                      onChange={setVehicleRegistrationImage}
                      category='registration'
                      description='استمارة المركبة / الدباب'
                    />
                  </>
                ) : (
                  <div className='flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 text-center text-muted-foreground bg-muted/20'>
                    <ShieldCheck className='size-8 text-muted-foreground/50 mb-2' />
                    <p className='text-xs font-semibold'>رخصة القيادة والسير غير مطلوبة</p>
                    <p className='text-[11px] text-muted-foreground mt-1'>
                      خاصة فقط بمناديب وسائقي التوصيل
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className='flex items-center justify-end gap-3 pt-4'>
            <Button
              type='button'
              variant='outline'
              onClick={() => router.push(`/dashboard/employees/${id}`)}
              disabled={saving}
            >
              إلغاء
            </Button>
            <Button type='submit' disabled={saving} className='gap-2 font-bold px-6 shadow-xs'>
              {saving ? (
                <>
                  <Loader2 className='size-4 animate-spin' />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <Save className='size-4' />
                  حفظ التعديلات
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </PageContainer>
  );
}
