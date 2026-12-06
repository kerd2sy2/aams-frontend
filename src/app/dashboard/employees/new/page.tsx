'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { employeeApi, branchApi, vehicleApi, roleApi } from '@/lib/aams/services';
import { getAdminUser } from '@/lib/aams/auth';
import type { Role } from '@/types/aams';
import { targetWebApi } from '@/lib/aams/target-api';
import type { IdentifierPerformance } from '@/types/target';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/page-header';
import PageContainer from '@/components/layout/page-container';
import { ArrowRight, Loader2, Save } from 'lucide-react';
import {
  employeeSchema,
  type EmployeeFormValues
} from '@/components/aams/employees/new/new-employee-schema';
import { EmployeeBasicInfoCard } from '@/components/aams/employees/new/employee-basic-info-card';
import { EmployeeFleetSection } from '@/components/aams/employees/new/employee-fleet-section';
import { EmployeeDocumentsCard } from '@/components/aams/employees/new/employee-documents-card';

export default function NewEmployeePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  // Image states
  const [personalImage, setPersonalImage] = useState('');
  const [nationalIdImage, setNationalIdImage] = useState('');
  const [drivingLicenseImage, setDrivingLicenseImage] = useState('');
  const [passportImage, setPassportImage] = useState('');
  const [vehicleRegistrationImage, setVehicleRegistrationImage] = useState('');
  const [branchId, setBranchId] = useState('');
  const [employeeNumber, setEmployeeNumber] = useState('');
  const [applicationType, setApplicationType] = useState('ninja');
  const [vehicleType, setVehicleType] = useState('motorcycle');
  const [shift, setShift] = useState('morning');
  const [jobRole, setJobRole] = useState('DRIVER');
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
  const [isGeneralMgr, setIsGeneralMgr] = useState(false);

  const isDriver = jobRole === 'DRIVER';

  useEffect(() => {
    const admin = getAdminUser();
    setIsGeneralMgr(!admin?.branch_id);
  }, []);

  const { data: rolesData } = useOfflineQuery({
    queryKey: ['roles-list'],
    queryFn: () => roleApi.getAll(),
    cacheKey: 'roles_all'
  });
  const rolesList: Role[] = rolesData || [];

  const { data: vehiclesData, isLoading: isVehiclesLoading } = useOfflineQuery({
    queryKey: ['vehicles-list'],
    queryFn: () => vehicleApi.getAll({ limit: 500 }),
    cacheKey: 'vehicles_all',
    enabled: isDriver
  });

  const vehiclesList = useMemo(() => vehiclesData?.data || [], [vehiclesData]);

  const { data: branches } = useOfflineQuery({
    queryKey: ['branches'],
    queryFn: () => branchApi.getAll(),
    enabled: isGeneralMgr,
    cacheKey: 'branches_all'
  });

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors }
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema)
  });

  const handleJobRoleChange = (val: string) => {
    setJobRole(val);
    if (val === 'SUPERVISOR') {
      const matched = rolesList.find((r) => r.name === 'SUPERVISOR');
      if (matched) setSelectedRoleId(matched.id);
    } else if (val === 'ACCOUNTANT') {
      const matched = rolesList.find((r) => r.name === 'ACCOUNTANT');
      if (matched) setSelectedRoleId(matched.id);
    } else if (val === 'OWNER') {
      const matched = rolesList.find((r) => r.name === 'OWNER' || r.name === 'SUPER_ADMIN');
      if (matched) setSelectedRoleId(matched.id);
    } else {
      setSelectedRoleId('');
    }
  };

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

  const onSubmit = async (values: EmployeeFormValues) => {
    try {
      setLoading(true);
      const resolvedAppId = applicationIdVal || values.application_id || '';
      const matchedRole = selectedRoleId
        ? rolesList.find((r) => r.id === selectedRoleId)
        : undefined;

      const newEmp = await employeeApi.create({
        ...values,
        job_role: jobRole,
        iqama_expiration_date: iqamaExpirationDate || undefined,
        license_expiration_date: licenseExpirationDate || undefined,
        date_of_birth: dateOfBirth || undefined,
        nationality: nationality || undefined,
        localized_names: localizedNames || undefined,
        employee_number: employeeNumber,
        phone: employeeNumber,
        personal_image: personalImage,
        national_id_image: nationalIdImage,
        driving_license_image: isDriver ? drivingLicenseImage : '',
        passport_image: passportImage,
        vehicle_registration_image: isDriver ? vehicleRegistrationImage : '',
        application_type: isDriver ? applicationType : '',
        vehicle_type: isDriver ? vehicleType : '',
        motorcycle_number: isDriver ? selectedVehiclePlate || values.motorcycle_number || '' : '',
        key_number: isDriver ? values.key_number || '' : '',
        application_id: isDriver ? resolvedAppId : '',
        shift: isDriver ? shift : 'morning',
        ...(isGeneralMgr && branchId ? { branch_id: branchId } : {}),
        ...(selectedRoleId
          ? {
              role_id: selectedRoleId,
              role_name: matchedRole?.name || undefined,
              permissions: Array.isArray(matchedRole?.permissions)
                ? JSON.stringify(matchedRole?.permissions)
                : (matchedRole?.permissions as any) || undefined
            }
          : {})
      });

      if (selectedIdentifier?.id && newEmp?.id) {
        await targetWebApi
          .linkIdentifierToEmployee(selectedIdentifier.id, newEmp.id)
          .catch((linkErr) => {
            console.warn('Failed to link identifier to employee:', linkErr);
          });
      }

      toast.success(`تم إنشاء ملف الموظف ${newEmp.name} وتوليد الـ Barcode و الـ QR بنجاح!`);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      router.push('/dashboard/employees');
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'حدث خطأ أثناء إضافة الموظف');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer>
      <div className='space-y-6 w-full max-w-6xl mx-auto' dir='rtl'>
        <PageHeader
          title='إضافة موظف جديد'
          description='تسجيل بيانات الموظف، الهوية، وتوليد البطاقة الذكية'
          actions={
            <Button
              variant='outline'
              onClick={() => router.push('/dashboard/employees')}
              className='gap-2'
            >
              <ArrowRight className='size-4' />
              العودة للموظفين
            </Button>
          }
        />

        <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
          <EmployeeBasicInfoCard
            register={register}
            errors={errors}
            iqamaExpirationDate={iqamaExpirationDate}
            onIqamaExpirationDateChange={setIqamaExpirationDate}
            licenseExpirationDate={licenseExpirationDate}
            onLicenseExpirationDateChange={setLicenseExpirationDate}
            dateOfBirth={dateOfBirth}
            onDateOfBirthChange={setDateOfBirth}
            nationality={nationality}
            onNationalityChange={setNationality}
            jobRole={jobRole}
            onJobRoleChange={handleJobRoleChange}
            rolesList={rolesList}
            selectedRoleId={selectedRoleId}
            onSelectedRoleIdChange={setSelectedRoleId}
            employeeNumber={employeeNumber}
            onEmployeeNumberChange={setEmployeeNumber}
            isGeneralMgr={isGeneralMgr}
            branches={branches || []}
            branchId={branchId}
            onBranchIdChange={setBranchId}
          >
            <EmployeeFleetSection
              isDriver={isDriver}
              jobRole={jobRole}
              vehiclesList={vehiclesList}
              isVehiclesLoading={isVehiclesLoading}
              selectedVehiclePlate={selectedVehiclePlate}
              onSelectedVehiclePlateChange={setSelectedVehiclePlate}
              isManualVehicle={isManualVehicle}
              onToggleManualVehicle={() => {
                setIsManualVehicle(!isManualVehicle);
                if (!isManualVehicle) {
                  setSelectedVehiclePlate('');
                }
              }}
              vehicleType={vehicleType}
              onVehicleTypeChange={setVehicleType}
              onVehicleRegistrationImageChange={setVehicleRegistrationImage}
              applicationType={applicationType}
              onApplicationTypeChange={setApplicationType}
              applicationIdVal={applicationIdVal}
              onApplicationIdChange={(val, item) => {
                setApplicationIdVal(val);
                setSelectedIdentifier(item);
              }}
              shift={shift}
              onShiftChange={setShift}
              register={register}
              setValue={setValue}
            />
          </EmployeeBasicInfoCard>

          <EmployeeDocumentsCard
            isDriver={isDriver}
            scanningDoc={scanningDoc}
            personalImage={personalImage}
            onPersonalImageChange={setPersonalImage}
            nationalIdImage={nationalIdImage}
            onNationalIdImageChange={setNationalIdImage}
            passportImage={passportImage}
            onPassportImageChange={setPassportImage}
            drivingLicenseImage={drivingLicenseImage}
            onDrivingLicenseImageChange={setDrivingLicenseImage}
            vehicleRegistrationImage={vehicleRegistrationImage}
            onVehicleRegistrationImageChange={setVehicleRegistrationImage}
            onScanDocument={handleScanDocument}
          />

          <div className='flex items-center justify-end gap-3 pt-4'>
            <Button
              type='button'
              variant='outline'
              onClick={() => router.push('/dashboard/employees')}
              disabled={loading}
            >
              إلغاء
            </Button>
            <Button type='submit' disabled={loading} className='gap-2 font-bold px-6 shadow-xs'>
              {loading ? (
                <>
                  <Loader2 className='size-4 animate-spin' />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <Save className='size-4' />
                  حفظ الموظف وتوليد البطاقة
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </PageContainer>
  );
}
