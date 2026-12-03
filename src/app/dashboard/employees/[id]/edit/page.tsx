'use client';

import React, { use, useState, useEffect, useMemo, useRef } from 'react';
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
import { FormSkeleton } from '@/components/aams/skeletons';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import PageContainer from '@/components/layout/page-container';
import { cn } from '@/lib/utils';
import {
  ArrowRight,
  Bike,
  Camera,
  Car,
  FileCheck,
  FileText,
  Gauge,
  Loader2,
  PlusCircle,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  Wrench,
  X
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

const JOB_ROLE_OPTIONS = [
  { value: 'DRIVER', label: 'مندوب توصيل (سائق)' },
  { value: 'SUPERVISOR', label: 'مشرف وردية / ميداني' },
  { value: 'MECHANIC', label: 'ميكانيكي' },
  { value: 'CLEANER', label: 'كلينر (عامل نظافة)' },
  { value: 'ACCOUNTANT', label: 'حسابات / إدارة مالية' },
  { value: 'OWNER', label: 'مالك المؤسسة' }
] as const;

const SHIFT_OPTIONS = [
  { value: 'morning', label: 'صباحي' },
  { value: 'evening', label: 'مسائي' },
  { value: 'night', label: 'ليلي متأخر' }
] as const;

const APP_TYPE_OPTIONS = [
  { value: 'ninja', label: 'نينجا (Ninja)' },
  { value: 'keeta', label: 'كيتا (Keeta)' },
  { value: 'toyou', label: 'تويو (ToYou)' },
  { value: 'hungerstation', label: 'هنقرستيشن (HungerStation)' },
  { value: 'jahez', label: 'جاهز (Jahez)' },
  { value: 'mrsool', label: 'مرسول (Mrsool)' },
  { value: 'shgardi', label: 'شقردي (Shgardi)' },
  { value: 'other', label: 'أخرى / عام' }
] as const;

const WORK_STATUS_OPTIONS: Array<{
  value: WorkStatusValue;
  label: string;
  dot: string;
  activeCls: string;
}> = [
  {
    value: 'ACTIVE',
    label: 'نشط (قوة أساسية)',
    dot: 'bg-emerald-500',
    activeCls: 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
  },
  {
    value: 'SICK_LEAVE',
    label: 'مريض / حادث',
    dot: 'bg-amber-500',
    activeCls: 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
  },
  {
    value: 'DOC_ISSUE',
    label: 'مشكلة رخصة / إقامة',
    dot: 'bg-rose-500',
    activeCls: 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
  },
  {
    value: 'ABSCONDED_RESIGNED',
    label: 'هروب / استقالة',
    dot: 'bg-slate-500',
    activeCls: 'border-slate-500 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
  }
];

function resolvePreviewUrl(rawUrl?: string, useDirectBackend = false): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;

  const backendBase = (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'https://api.kerd2sy.com'
  ).replace(/\/+$/, '');

  const uploadsMatch = trimmed.match(/(?:\/api\/v1)?(\/uploads\/[^\s?#]+)/i);
  if (uploadsMatch && uploadsMatch[1]) {
    const cleanPath = uploadsMatch[1];
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }

  if (trimmed.startsWith('uploads/')) {
    const cleanPath = `/${trimmed}`;
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }

  return trimmed;
}

function PreviewImage({
  src,
  alt,
  className
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [fallback, setFallback] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvePreviewUrl(src, fallback)}
      alt={alt}
      referrerPolicy='no-referrer'
      onError={() => {
        if (!fallback) setFallback(true);
      }}
      className={className}
    />
  );
}

function CompactDocumentRow({
  label,
  hint,
  value,
  category,
  onChange,
  onPreview
}: {
  label: string;
  hint?: string;
  value: string;
  category: 'national_id' | 'license' | 'passport' | 'registration';
  onChange: (url: string) => void;
  onPreview: (src: string, alt: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('يرجى اختيار صورة صالحة (PNG, JPG, WEBP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('حجم الصورة يجب أن لا يتجاوز 5 ميجابايت');
      return;
    }

    try {
      setUploading(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        try {
          const uploadedUrl = await employeeApi.uploadImage(file, category);
          onChange(uploadedUrl || base64);
          toast.success(`تم رفع ${label}`);
        } catch {
          onChange(base64);
        } finally {
          setUploading(false);
          if (inputRef.current) inputRef.current.value = '';
        }
      };
      reader.readAsDataURL(file);
    } catch {
      toast.error('فشل رفع الصورة');
      setUploading(false);
    }
  };

  return (
    <div className='flex items-center justify-between gap-3 py-3'>
      <input
        ref={inputRef}
        type='file'
        accept='image/*'
        className='hidden'
        onChange={handleFile}
      />

      <div className='flex min-w-0 items-center gap-3'>
        <button
          type='button'
          onClick={() => (value ? onPreview(value, label) : inputRef.current?.click())}
          className='flex size-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-muted/30 transition-colors hover:border-foreground/30'
          title={value ? 'اضغط للتكبير' : 'اضغط للرفع'}
        >
          {uploading ? (
            <Loader2 className='size-4 animate-spin text-muted-foreground' />
          ) : value ? (
            <PreviewImage src={value} alt={label} className='size-full object-cover' />
          ) : (
            <FileCheck className='size-4 text-muted-foreground/60' />
          )}
        </button>

        <div className='min-w-0'>
          <p className='truncate text-xs font-bold text-foreground'>{label}</p>
          <p className='truncate text-[11px] text-muted-foreground'>
            {value ? (
              <span className='text-emerald-600 dark:text-emerald-400'>مرفوع · اضغط للمعاينة</span>
            ) : (
              hint || 'غير مرفوع'
            )}
          </p>
        </div>
      </div>

      <div className='flex shrink-0 items-center gap-1'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className='h-8 gap-1 rounded-full px-3 text-[11px] font-bold'
        >
          <Upload className='size-3' />
          <span>{value ? 'تغيير' : 'رفع'}</span>
        </Button>
        {value && (
          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={() => onChange('')}
            className='size-8 rounded-full text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
            title='حذف الصورة'
          >
            <Trash2 className='size-3.5' />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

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

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('يرجى اختيار صورة صالحة');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('حجم الصورة يجب أن لا يتجاوز 5 ميجابايت');
      return;
    }
    try {
      setUploadingAvatar(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        try {
          const url = await employeeApi.uploadImage(file, 'personal');
          setPersonalImage(url || base64);
          toast.success('تم تحديث الصورة الشخصية');
        } catch {
          setPersonalImage(base64);
        } finally {
          setUploadingAvatar(false);
          if (avatarInputRef.current) avatarInputRef.current.value = '';
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setUploadingAvatar(false);
    }
  };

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

  const jobRoleLabel =
    JOB_ROLE_OPTIONS.find((o) => o.value === jobRole)?.label || 'مندوب توصيل (سائق)';
  const branchLabel =
    (branches || []).find((b) => b.id === branchId)?.name || 'بدون فرع (عام)';
  const shiftLabel = SHIFT_OPTIONS.find((o) => o.value === shift)?.label || 'صباحي';
  const appTypeLabel =
    APP_TYPE_OPTIONS.find((o) => o.value === applicationType)?.label || 'نينجا (Ninja)';
  const adminRoleObj = rolesList.find((r) => r.id === selectedRoleId);
  const adminRoleLabel = adminRoleObj
    ? `${adminRoleObj.display_name} (${adminRoleObj.name})`
    : 'بدون دور إداري خاص';

  return (
    <PageContainer>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className='flex w-full flex-col gap-4 pb-10'
        dir='rtl'
      >
        {/* Clean Header Bar */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex min-w-0 items-center gap-3'>
            <Button
              type='button'
              variant='outline'
              size='icon'
              onClick={() => router.push(`/dashboard/employees/${id}`)}
              className='size-10 shrink-0 rounded-full'
              title='العودة لملف الموظف'
            >
              <ArrowRight className='size-4' />
            </Button>
            <div className='min-w-0'>
              <h1 className='truncate text-lg font-black text-foreground md:text-xl'>
                تعديل بيانات {employee?.name || 'الموظف'}
              </h1>
              <p className='text-xs text-muted-foreground'>
                البيانات الشخصية، الحالة الميدانية، المركبة، والمستندات
              </p>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => router.push(`/dashboard/employees/${id}`)}
              disabled={saving}
              className='h-9 rounded-full px-4 text-xs font-bold'
            >
              إلغاء
            </Button>
            <Button
              type='submit'
              variant='brand'
              disabled={saving}
              className='h-9 gap-1.5 rounded-full px-5 text-xs font-bold'
            >
              {saving ? <Loader2 className='size-3.5 animate-spin' /> : <Save className='size-3.5' />}
              <span>{saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
            </Button>
          </div>
        </div>

        {/* Organized 2-Column Dashboard Grid */}
        <div className='grid grid-cols-1 items-start gap-4 lg:grid-cols-12'>
          {/* Main Column (8 cols) */}
          <div className='flex flex-col gap-4 lg:col-span-8'>
            {/* Card 1: Personal, Job & Expiry Dates */}
            <section className='rounded-[20px] border border-border/60 bg-card p-5'>
              <div className='mb-5 flex items-center gap-3'>
                <div className='flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e0f2fe] text-[#212121] dark:bg-sky-900/40 dark:text-[#f5f5f5]'>
                  <User className='size-4' />
                </div>
                <div>
                  <h2 className='text-sm font-extrabold text-foreground'>
                    البيانات الأساسية والوظيفة
                  </h2>
                  <p className='text-[11px] text-muted-foreground'>
                    الهوية، التواصل، الوظيفة، الفرع، وتواريخ الصلاحية
                  </p>
                </div>
              </div>

              <div className='space-y-5'>
                <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <Label htmlFor='name' className='text-xs font-bold text-muted-foreground'>
                      الاسم الكامل
                    </Label>
                    <Input
                      id='name'
                      {...register('name')}
                      className='h-10 rounded-xl text-base md:text-sm'
                    />
                    {errors.name && (
                      <p className='text-xs text-destructive'>{errors.name.message}</p>
                    )}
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
                    <Label
                      htmlFor='employee_number'
                      className='text-xs font-bold text-muted-foreground'
                    >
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
                    <Label htmlFor='nationality' className='text-xs font-bold text-muted-foreground'>
                      الجنسية
                    </Label>
                    <Input
                      id='nationality'
                      placeholder='مثال: باكستان / بنجلاديش / مصري'
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      className='h-10 rounded-xl text-base md:text-sm'
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <Label className='text-xs font-bold text-muted-foreground'>الوظيفة</Label>
                    <Select
                      value={jobRole}
                      onValueChange={(val) => {
                        const next = val || 'DRIVER';
                        setJobRole(next);
                        if (next === 'SUPERVISOR') {
                          const matched = rolesList.find((r) => r.name === 'SUPERVISOR');
                          if (matched) setSelectedRoleId(matched.id);
                        } else if (next === 'ACCOUNTANT') {
                          const matched = rolesList.find((r) => r.name === 'ACCOUNTANT');
                          if (matched) setSelectedRoleId(matched.id);
                        } else if (next === 'OWNER') {
                          const matched = rolesList.find(
                            (r) => r.name === 'OWNER' || r.name === 'SUPER_ADMIN'
                          );
                          if (matched) setSelectedRoleId(matched.id);
                        } else {
                          setSelectedRoleId('');
                        }
                      }}
                    >
                      <SelectTrigger className='h-10 w-full rounded-xl'>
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
                      onValueChange={(val) => setBranchId(val === '__none__' || !val ? '' : val)}
                    >
                      <SelectTrigger className='h-10 w-full rounded-xl'>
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

                {/* Admin Role Permissions (only for Supervisor / Accountant / Owner) */}
                {jobRole !== 'DRIVER' && jobRole !== 'CLEANER' && jobRole !== 'MECHANIC' && (
                  <div className='rounded-2xl border border-border/60 bg-muted/25 p-4'>
                    <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                      <div className='space-y-1.5'>
                        <Label className='text-xs font-bold text-foreground'>
                          الدور الإداري وصلاحيات النظام
                        </Label>
                        <Select
                          value={selectedRoleId || '__none__'}
                          onValueChange={(val) =>
                            setSelectedRoleId(val === '__none__' || !val ? '' : val)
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

                {/* Dates Row */}
                <div className='border-t border-border/60 pt-4'>
                  <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
                    <div className='space-y-1.5'>
                      <Label
                        htmlFor='date_of_birth'
                        className='text-xs font-bold text-muted-foreground'
                      >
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
                </div>
              </div>
            </section>

            {/* Card 2: Field Status, App & Vehicle (Drivers only) */}
            {isDriver && (
              <section className='rounded-[20px] border border-border/60 bg-card p-5'>
                <div className='mb-5 flex items-center gap-3'>
                  <div className='flex size-10 shrink-0 items-center justify-center rounded-full bg-[#dcfce7] text-[#212121] dark:bg-emerald-900/40 dark:text-[#f5f5f5]'>
                    <ShieldCheck className='size-4' />
                  </div>
                  <div>
                    <h2 className='text-sm font-extrabold text-foreground'>التشغيل والمركبة</h2>
                    <p className='text-[11px] text-muted-foreground'>
                      الحالة الميدانية، الوردية، معرّف التطبيق، والمركبة المسندة
                    </p>
                  </div>
                </div>

                <div className='space-y-5'>
                  {/* Work Status Compact Segmented Pills */}
                  <div className='space-y-2'>
                    <Label className='text-xs font-bold text-muted-foreground'>
                      الحالة الميدانية
                    </Label>
                    <div className='grid grid-cols-2 gap-2 sm:grid-cols-4'>
                      {WORK_STATUS_OPTIONS.map((opt) => {
                        const selected = workStatus === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type='button'
                            onClick={() => setWorkStatus(opt.value)}
                            className={cn(
                              'flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors',
                              selected
                                ? opt.activeCls
                                : 'border-border/70 bg-background text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                            )}
                          >
                            <span className={cn('size-2 shrink-0 rounded-full', opt.dot)} />
                            <span className='truncate'>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Key, Shift, App */}
                  <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
                    <div className='space-y-1.5'>
                      <Label
                        htmlFor='key_number'
                        className='text-xs font-bold text-muted-foreground'
                      >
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
                      <Label className='text-xs font-bold text-muted-foreground'>الوردية</Label>
                      <Select value={shift} onValueChange={(val) => setShift(val || 'morning')}>
                        <SelectTrigger className='h-10 w-full rounded-xl'>
                          <SelectValue>{shiftLabel}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {SHIFT_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className='space-y-1.5'>
                      <Label className='text-xs font-bold text-muted-foreground'>التطبيق</Label>
                      <Select
                        value={applicationType}
                        onValueChange={(val) => setApplicationType(val || 'ninja')}
                      >
                        <SelectTrigger className='h-10 w-full rounded-xl'>
                          <SelectValue>{appTypeLabel}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {APP_TYPE_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Identifier */}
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

                  {/* Vehicle Sub-section */}
                  <div className='space-y-3 border-t border-border/60 pt-4'>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <Label className='text-xs font-bold text-foreground'>المركبة / الدباب</Label>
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
                          <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5 text-xs'>
                            <div className='flex items-center gap-2.5'>
                              <div className='flex size-8 items-center justify-center rounded-full bg-[#ffedd5] text-[#212121] dark:bg-orange-900/40 dark:text-[#f5f5f5]'>
                                {selectedVehicleObj.type === 'CAR' ? (
                                  <Car className='size-3.5' />
                                ) : (
                                  <Bike className='size-3.5' />
                                )}
                              </div>
                              <div>
                                <span className='font-bold text-foreground'>
                                  {selectedVehicleObj.type === 'CAR' ? 'سيارة' : 'دباب'} ·{' '}
                                  <span className='font-mono'>{selectedVehicleObj.plate_number}</span>
                                </span>
                                {(selectedVehicleObj.make || selectedVehicleObj.model) && (
                                  <span className='ms-2 text-[11px] text-muted-foreground'>
                                    {selectedVehicleObj.make} {selectedVehicleObj.model}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className='flex items-center gap-2'>
                              <span className='inline-flex items-center gap-1 font-mono font-bold text-muted-foreground'>
                                <Gauge className='size-3.5' />
                                {selectedVehicleObj.current_km.toLocaleString('en-US')} كم
                              </span>
                              <span className='text-border'>|</span>
                              <span className='inline-flex items-center gap-1 font-bold'>
                                <Wrench className='size-3.5 text-muted-foreground' />
                                {selectedVehicleObj.oil_interval_km &&
                                selectedVehicleObj.current_km -
                                  (selectedVehicleObj.last_oil_change_km || 0) >=
                                  selectedVehicleObj.oil_interval_km ? (
                                  <span className='text-rose-600 dark:text-rose-400'>يحتاج زيت</span>
                                ) : (
                                  <span className='text-emerald-600 dark:text-emerald-400'>
                                    الزيت سليم
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                        <div className='space-y-1.5'>
                          <Label className='text-xs font-bold text-muted-foreground'>
                            نوع المركبة
                          </Label>
                          <Select
                            value={vehicleType}
                            onValueChange={(val) => setVehicleType(val || 'motorcycle')}
                          >
                            <SelectTrigger className='h-10 w-full rounded-xl'>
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
                            className='h-10 rounded-xl text-base md:text-sm'
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Side Column (4 cols): Compact Avatar & Documents Manager */}
          <div className='flex flex-col gap-4 lg:sticky lg:top-4 lg:col-span-4'>
            <section className='rounded-[20px] border border-border/60 bg-card p-5'>
              <div className='mb-4 flex items-center gap-3'>
                <div className='flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f3e8ff] text-[#212121] dark:bg-purple-900/40 dark:text-[#f5f5f5]'>
                  <FileText className='size-4' />
                </div>
                <div>
                  <h2 className='text-sm font-extrabold text-foreground'>الصورة والمستندات</h2>
                  <p className='text-[11px] text-muted-foreground'>
                    رفع الهوية أو الرخصة يستخرج البيانات تلقائياً
                  </p>
                </div>
              </div>

              {/* Personal Avatar Row */}
              <div className='flex items-center gap-3.5 border-b border-border/60 pb-4'>
                <input
                  ref={avatarInputRef}
                  type='file'
                  accept='image/*'
                  className='hidden'
                  onChange={handleAvatarUpload}
                />
                <button
                  type='button'
                  onClick={() =>
                    personalImage
                      ? setLightbox({ src: personalImage, alt: 'الصورة الشخصية' })
                      : avatarInputRef.current?.click()
                  }
                  className='flex size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-border bg-muted'
                >
                  {uploadingAvatar ? (
                    <Loader2 className='size-5 animate-spin text-muted-foreground' />
                  ) : personalImage ? (
                    <PreviewImage
                      src={personalImage}
                      alt='الصورة الشخصية'
                      className='size-full object-cover'
                    />
                  ) : (
                    <User className='size-6 text-muted-foreground' />
                  )}
                </button>
                <div className='min-w-0 flex-1'>
                  <p className='text-xs font-bold text-foreground'>الصورة الشخصية</p>
                  <p className='mt-0.5 text-[11px] text-muted-foreground'>PNG أو JPG حتى 5MB</p>
                  <div className='mt-2 flex items-center gap-1.5'>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      disabled={uploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                      className='h-7 gap-1 rounded-full px-3 text-[11px] font-bold'
                    >
                      <Camera className='size-3' />
                      <span>{personalImage ? 'تغيير' : 'رفع صورة'}</span>
                    </Button>
                    {personalImage && (
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        onClick={() => setPersonalImage('')}
                        className='h-7 rounded-full px-2.5 text-[11px] text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40'
                      >
                        حذف
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Compact Document Rows */}
              <div className='divide-y divide-border/50 pt-1'>
                <CompactDocumentRow
                  label='الهوية / الإقامة'
                  hint={scanningDoc ? 'جارٍ قراءة البيانات...' : 'تستخرج البيانات تلقائياً'}
                  value={nationalIdImage}
                  category='national_id'
                  onChange={(url) => {
                    setNationalIdImage(url);
                    if (url) handleScanDocument(url, 'iqama');
                  }}
                  onPreview={(src, alt) => setLightbox({ src, alt })}
                />

                <CompactDocumentRow
                  label='جواز السفر'
                  hint='صورة الجواز'
                  value={passportImage}
                  category='passport'
                  onChange={setPassportImage}
                  onPreview={(src, alt) => setLightbox({ src, alt })}
                />

                {isDriver && (
                  <>
                    <CompactDocumentRow
                      label='رخصة القيادة'
                      hint={scanningDoc ? 'جارٍ قراءة البيانات...' : 'تستخرج تاريخ الانتهاء'}
                      value={drivingLicenseImage}
                      category='license'
                      onChange={(url) => {
                        setDrivingLicenseImage(url);
                        if (url) handleScanDocument(url, 'license');
                      }}
                      onPreview={(src, alt) => setLightbox({ src, alt })}
                    />

                    <CompactDocumentRow
                      label='استمارة المركبة'
                      hint='رخصة السير'
                      value={vehicleRegistrationImage}
                      category='registration'
                      onChange={setVehicleRegistrationImage}
                      onPreview={(src, alt) => setLightbox({ src, alt })}
                    />
                  </>
                )}
              </div>
            </section>
          </div>
        </div>
      </form>

      {/* Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs'
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className='relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-card p-3'
          >
            <div className='mb-2 flex items-center justify-between gap-4 px-1'>
              <span className='text-sm font-bold text-foreground'>{lightbox.alt}</span>
              <button
                type='button'
                onClick={() => setLightbox(null)}
                className='flex size-8 cursor-pointer items-center justify-center rounded-lg bg-muted text-foreground hover:bg-muted/80'
              >
                <X className='size-4' />
              </button>
            </div>
            <PreviewImage
              src={lightbox.src}
              alt={lightbox.alt}
              className='max-h-[78vh] w-auto rounded-xl object-contain'
            />
          </div>
        </div>
      )}
    </PageContainer>
  );
}
