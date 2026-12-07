'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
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
  parseEmployeeIdentifiers,
  serializeAssignedApps,
  type EmployeeAssignedIdentifier
} from '@/lib/aams/employee-identifiers';
import type { IdentifierPerformance } from '@/types/target';
import {
  APP_TYPE_OPTIONS,
  JOB_ROLE_OPTIONS,
  employeeSchema,
  type EditTab,
  type EmployeeFormValues,
  type WorkStatusValue
} from './employee-edit-schema';

export function useEmployeeEdit(id: string) {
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
      const rawWS = String(
        (employee as { work_status?: string }).work_status || 'ACTIVE'
      ).toUpperCase();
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
      const prevRoleId = employee?.role_id || '';
      const roleChanged = selectedRoleId !== prevRoleId;
      const prevBranchId = employee?.branch_id || '';

      const updatePayload: Record<string, unknown> = {
        ...values,
        phone: values.employee_number || '',
        job_role: jobRole,
        work_status: workStatus,
        branch_id: branchId || undefined,
        clear_branch: Boolean(prevBranchId) && !branchId,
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
        key_number: isDriver ? (values.key_number || '').trim() : '',
        application_type: isDriver ? resolvedAppType : '',
        application_id: isDriver ? resolvedAppId : '',
        assigned_apps: isDriver ? resolvedAssignedApps : '',
        shift: shift || 'morning',
        ...(roleChanged
          ? {
              role_id: selectedRoleId || undefined,
              role_name: matchedRole?.name || '',
              clear_role: Boolean(prevRoleId) && !selectedRoleId,
              permissions: selectedRoleId
                ? (Array.isArray(matchedRole?.permissions)
                    ? JSON.stringify(matchedRole?.permissions)
                    : String(matchedRole?.permissions || '[]')) || '[]'
                : '[]'
            }
          : {})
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
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem('aams_employees_last_edited_id', id);
        } catch {
          // ignore storage restrictions
        }
      }
      router.push('/dashboard/employees');
    } catch (err: unknown) {
      const e = err as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      toast.error(
        e.response?.data?.error || e.response?.data?.message || e.message || 'حدث خطأ أثناء التحديث'
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedVehicleObj = selectedVehiclePlate
    ? vehiclesList.find((veh) => veh.plate_number === selectedVehiclePlate)
    : null;

  const jobRoleLabel =
    JOB_ROLE_OPTIONS.find((o) => o.value === jobRole)?.label || 'مندوب توصيل (سائق)';
  const branchLabel = (branches || []).find((b) => b.id === branchId)?.name || 'بدون فرع (عام)';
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

  return {
    router,
    avatarInputRef,
    activeTab,
    setActiveTab,
    saving,
    uploadingAvatar,
    lightbox,
    setLightbox,
    personalImage,
    nationalIdImage,
    setNationalIdImage,
    drivingLicenseImage,
    setDrivingLicenseImage,
    vehicleRegistrationImage,
    setVehicleRegistrationImage,
    vehicleType,
    setVehicleType,
    shift,
    setShift,
    branchId,
    setBranchId,
    applicationType,
    setApplicationType,
    jobRole,
    setJobRole,
    workStatus,
    setWorkStatus,
    iqamaExpirationDate,
    setIqamaExpirationDate,
    licenseExpirationDate,
    setLicenseExpirationDate,
    dateOfBirth,
    setDateOfBirth,
    nationality,
    setNationality,
    scanningDoc,
    selectedVehiclePlate,
    setSelectedVehiclePlate,
    isManualVehicle,
    setIsManualVehicle,
    assignedIdentifiers,
    setAssignedIdentifiers,
    selectedRoleId,
    setSelectedRoleId,
    allIdentifiers,
    isDriver,
    rolesList,
    branches,
    vehiclesList,
    isVehiclesLoading,
    employee,
    isLoading,
    register,
    handleSubmit,
    setValue,
    errors,
    handleAvatarUpload,
    handleScanDocument,
    onSubmit,
    selectedVehicleObj,
    jobRoleLabel,
    branchLabel,
    appTypeLabel,
    adminRoleObj,
    adminRoleLabel,
    tabs
  };
}
