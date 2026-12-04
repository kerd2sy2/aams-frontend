'use client';

import React, { use, useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { motion } from 'motion/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useOfflineQuery,
  clearOfflineMemoryCache,
  clearOfflineCacheKey,
  cacheInOfflineDB
} from '@/hooks/use-offline-query';
import { employeeApi, vehicleApi, roleApi, branchApi } from '@/lib/aams/services';
import type { Employee, Role } from '@/types/aams';
import { targetWebApi } from '@/lib/aams/target-api';
import {
  getAppDisplayInfo,
  matchIdentifierRecord,
  normalizeAppKey,
  parseEmployeeIdentifiers,
  serializeAssignedApps,
  type EmployeeAssignedIdentifier
} from '@/lib/aams/employee-identifiers';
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
  Calendar,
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
type EditTab = 'basic' | 'operations' | 'documents';

const DASHBOARD_CARD =
  'rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none';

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
  { value: 'night', label: 'ليلي' }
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
}> = [
  { value: 'ACTIVE', label: 'نشط', dot: 'bg-emerald-500' },
  { value: 'SICK_LEAVE', label: 'مريض / حادث', dot: 'bg-amber-500' },
  { value: 'DOC_ISSUE', label: 'مشكلة أوراق', dot: 'bg-rose-500' },
  { value: 'ABSCONDED_RESIGNED', label: 'هروب / استقالة', dot: 'bg-slate-400' }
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

function DocumentTile({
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
    <div className='flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-muted/35 p-4 transition-colors hover:bg-muted/50'>
      <input
        ref={inputRef}
        type='file'
        accept='image/*'
        className='hidden'
        onChange={handleFile}
      />

      <div className='flex items-center justify-between gap-2'>
        <span className='truncate text-xs font-extrabold text-foreground'>{label}</span>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
            value
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-background text-muted-foreground'
          )}
        >
          <span
            className={cn(
              'size-1.5 rounded-full',
              value ? 'bg-emerald-500' : 'bg-muted-foreground/40'
            )}
          />
          {value ? 'مرفوع' : 'غير مرفوع'}
        </span>
      </div>

      <button
        type='button'
        onClick={() => (value ? onPreview(value, label) : inputRef.current?.click())}
        className='flex h-36 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-background transition-opacity hover:opacity-90'
      >
        {uploading ? (
          <Loader2 className='size-5 animate-spin text-muted-foreground' />
        ) : value ? (
          <PreviewImage src={value} alt={label} className='size-full object-contain p-1.5' />
        ) : (
          <div className='flex flex-col items-center gap-1.5 text-muted-foreground'>
            <FileCheck className='size-6 opacity-40' />
            <span className='text-[11px] font-medium'>{hint || 'اضغط لرفع صورة'}</span>
          </div>
        )}
      </button>

      <div className='flex items-center gap-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className='h-8 flex-1 gap-1.5 rounded-full bg-background text-xs font-bold'
        >
          <Upload className='size-3.5' />
          <span>{value ? 'تغيير الصورة' : 'رفع صورة'}</span>
        </Button>
        {value && (
          <Button
            type='button'
            variant='outline'
            size='icon'
            onClick={() => onChange('')}
            className='size-8 shrink-0 rounded-full bg-background text-muted-foreground hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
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

  const [activeTab, setActiveTab] = useState<EditTab>('basic');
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
  const [assignedIdentifiers, setAssignedIdentifiers] = useState<EmployeeAssignedIdentifier[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState('');

  const { data: allIdentifiers = [] } = useQuery<IdentifierPerformance[]>({
    queryKey: ['identifiers-performance'],
    queryFn: () => targetWebApi.listIdentifiers(),
    staleTime: 60_000
  });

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
      const rawAppType = String(employee.application_type || '').trim();
      const upperAppType = rawAppType.toUpperCase();
      const normalizedAppType = upperAppType.includes('KEETA')
        ? 'keeta'
        : upperAppType.includes('HUNGER')
          ? 'hungerstation'
          : upperAppType.includes('TOYOU') || upperAppType.includes('TOYO')
            ? 'toyou'
            : upperAppType.includes('NINJA')
              ? 'ninja'
              : rawAppType.toLowerCase() || 'ninja';
      setApplicationType(normalizedAppType);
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
      const parsedIdents = parseEmployeeIdentifiers(employee);
      setAssignedIdentifiers(parsedIdents);
      setSelectedRoleId(employee.role_id || '');
      setBranchId(employee.branch_id || '');
    }
  }, [employee, reset, vehiclesList]);

  useEffect(() => {
    if (!isDriver && activeTab === 'operations') {
      setActiveTab('basic');
    }
  }, [isDriver, activeTab]);

  const onSubmit = async (values: EmployeeFormValues) => {
    try {
      setSaving(true);
      const primaryIdent = assignedIdentifiers[0] || null;
      const resolvedAppId = primaryIdent?.code || '';
      const resolvedAppType = primaryIdent?.appType || '';
      const resolvedAssignedApps = serializeAssignedApps(assignedIdentifiers);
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
        application_type: isDriver ? resolvedAppType : '',
        application_id: isDriver ? resolvedAppId : '',
        assigned_apps: isDriver ? resolvedAssignedApps : '',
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
      queryClient.invalidateQueries({ queryKey: ['identifiers-performance'] });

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
  const appTypeLabel =
    APP_TYPE_OPTIONS.find((o) => o.value === applicationType)?.label || 'نينجا (Ninja)';
  const adminRoleObj = rolesList.find((r) => r.id === selectedRoleId);
  const adminRoleLabel = adminRoleObj
    ? `${adminRoleObj.display_name} (${adminRoleObj.name})`
    : 'بدون دور إداري خاص';

  const tabs: Array<{ id: EditTab; label: string }> = [
    { id: 'basic', label: 'البيانات الأساسية' },
    ...(isDriver ? [{ id: 'operations' as const, label: 'التشغيل والمركبة' }] : []),
    { id: 'documents', label: 'المستندات والصور' }
  ];

  return (
    <PageContainer>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className='flex w-full flex-col gap-4'
        dir='rtl'
      >
        {/* Top Bar Card — exact /dashboard rounded-[22px] language */}
        <section className={cn(DASHBOARD_CARD, 'flex flex-col gap-4')}>
          <div className='flex flex-wrap items-center justify-between gap-4'>
            {/* Back + Avatar + Name */}
            <div className='flex min-w-0 items-center gap-3.5'>
              <Button
                type='button'
                variant='outline'
                size='icon'
                onClick={() => router.push(`/dashboard/employees/${id}`)}
                className='size-9 shrink-0 rounded-full'
                title='العودة لملف الموظف'
              >
                <ArrowRight className='size-4' />
              </Button>

              <input
                ref={avatarInputRef}
                type='file'
                accept='image/*'
                className='hidden'
                onChange={handleAvatarUpload}
              />
              <button
                type='button'
                onClick={() => avatarInputRef.current?.click()}
                className='group relative flex size-13 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-border bg-muted'
                title='تغيير الصورة الشخصية'
              >
                {uploadingAvatar ? (
                  <Loader2 className='size-4 animate-spin text-muted-foreground' />
                ) : personalImage ? (
                  <PreviewImage
                    src={personalImage}
                    alt={employee?.name || 'الموظف'}
                    className='size-full object-cover'
                  />
                ) : (
                  <User className='size-5 text-muted-foreground' />
                )}
                <span className='absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100'>
                  <Camera className='size-4' />
                </span>
              </button>

              <div className='min-w-0'>
                <h1 className='truncate text-[17px] font-extrabold text-foreground'>
                  {employee?.name || 'تعديل بيانات الموظف'}
                </h1>
                <p className='truncate text-xs font-medium text-muted-foreground'>
                  {jobRoleLabel}
                  {branchId ? ` · ${branchLabel}` : ''}
                  {employee?.key_number ? ` · مفتاح #${employee.key_number}` : ''}
                </p>
              </div>
            </div>

            {/* Exact /dashboard Sliding Pill Tabs + Save Actions */}
            <div className='flex flex-wrap items-center gap-2.5'>
              <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type='button'
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        'relative min-h-8 cursor-pointer rounded-full px-3.5 py-1 text-xs font-bold transition-colors active:scale-95',
                        active
                          ? 'text-white dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId='edit-employee-tab-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                        />
                      )}
                      <span className='relative z-10'>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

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
                {saving ? (
                  <Loader2 className='size-3.5 animate-spin' />
                ) : (
                  <Save className='size-3.5' />
                )}
                <span>{saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
              </Button>
            </div>
          </div>
        </section>

        {/* TAB 1: Basic Info + Dates (2 balanced /dashboard cards side by side) */}
        <div className={cn(activeTab !== 'basic' && 'hidden')}>
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-12'>
            {/* Identity & Job Card (8 cols) */}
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
                    onChange={(e) => setNationality(e.target.value)}
                    className='h-10 rounded-xl bg-muted/30 text-base md:text-sm'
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
                    onValueChange={(val) => setBranchId(val === '__none__' || !val ? '' : val)}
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
            </section>

            {/* Dates Card (4 cols) */}
            <section className={cn(DASHBOARD_CARD, 'lg:col-span-4')}>
              <div className='mb-4 flex items-center gap-2.5'>
                <div className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                  <Calendar className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>التواريخ والصلاحية</h2>
              </div>

              <div className='space-y-4'>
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
                    onChange={(e) => setIqamaExpirationDate(e.target.value)}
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
                    onChange={(e) => setLicenseExpirationDate(e.target.value)}
                    className='h-10 rounded-xl bg-muted/30 font-mono text-base md:text-sm'
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* TAB 2: Operations & Vehicle (2 balanced /dashboard cards side by side) */}
        {isDriver && (
          <div className={cn(activeTab !== 'operations' && 'hidden')}>
            <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
              {/* Field Status & App Card */}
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
                  {/* Work Status Pill Switcher (clean CSS — zero layoutId jump on tab switch) */}
                  <div className='space-y-1.5'>
                    <Label className='text-xs font-bold text-muted-foreground'>
                      الحالة الميدانية
                    </Label>
                    <div className='grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1 sm:grid-cols-4'>
                      {WORK_STATUS_OPTIONS.map((opt) => {
                        const active = workStatus === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type='button'
                            onClick={() => setWorkStatus(opt.value)}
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

                  {/* Shift Pill Switcher + Key */}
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
                              onClick={() => setShift(opt.value)}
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
                        className='h-10 rounded-xl bg-muted/30 text-right font-mono text-base font-bold md:text-sm'
                      />
                    </div>
                  </div>

                  {/* Multi-Identifier Manager (Supports 1, 2, or more identifiers per courier) */}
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
                          if (
                            prev.some(
                              (p) => p.appType === nextAppType && p.code === cleanCode
                            )
                          ) {
                            toast.info('هذا المعرّف مضاف بالفعل للمندوب');
                            return prev;
                          }
                          return [...prev, { appType: nextAppType, code: cleanCode }];
                        });
                        setApplicationType(nextAppType);
                        setValue('application_id', cleanCode);
                      }}
                    />
                  </div>
                </div>
              </section>

              {/* Vehicle Card */}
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
                      onClick={() => {
                        setIsManualVehicle(!isManualVehicle);
                        if (!isManualVehicle) setSelectedVehiclePlate('');
                      }}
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
        )}

        {/* TAB 3: Documents Grid (exact TopEmployeesCard tile language) */}
        <div className={cn(activeTab !== 'documents' && 'hidden')}>
          <section className={DASHBOARD_CARD}>
            <div className='mb-4 flex items-center justify-between gap-3'>
              <div className='flex items-center gap-2.5'>
                <div className='flex size-9 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                  <FileText className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>المستندات والصور</h2>
              </div>
              <span className='text-xs font-medium text-muted-foreground'>
                رفع الهوية أو الرخصة يستخرج البيانات تلقائياً
              </span>
            </div>

            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              <DocumentTile
                label='الهوية / الإقامة'
                hint={scanningDoc ? 'جارٍ القراءة...' : 'اضغط لرفع الهوية'}
                value={nationalIdImage}
                category='national_id'
                onChange={(url) => {
                  setNationalIdImage(url);
                  if (url) handleScanDocument(url, 'iqama');
                }}
                onPreview={(src, alt) => setLightbox({ src, alt })}
              />

              {isDriver && (
                <DocumentTile
                  label='رخصة القيادة'
                  hint={scanningDoc ? 'جارٍ القراءة...' : 'اضغط لرفع الرخصة'}
                  value={drivingLicenseImage}
                  category='license'
                  onChange={(url) => {
                    setDrivingLicenseImage(url);
                    if (url) handleScanDocument(url, 'license');
                  }}
                  onPreview={(src, alt) => setLightbox({ src, alt })}
                />
              )}
            </div>
          </section>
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
            className='relative max-h-[90vh] max-w-4xl overflow-hidden rounded-[22px] bg-card p-3'
          >
            <div className='mb-2 flex items-center justify-between gap-4 px-1'>
              <span className='text-sm font-bold text-foreground'>{lightbox.alt}</span>
              <button
                type='button'
                onClick={() => setLightbox(null)}
                className='flex size-8 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80'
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
