'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { WorkBikeAndAppsCard } from '@/components/aams/work-bike-and-apps-card';
import {
  WorkStartEmployeeSummaryCard,
  WorkStartOdometerCard,
  WorkStartSearchCard
} from '@/components/aams/work-start-form-sections';
import {
  buildVehicleOilCheck,
  findMatchingVehicle,
  getApiErrorMessage,
  getDefaultOilInterval
} from '@/components/aams/work-start-utils';
import { employeeApi, workApi, inventoryApi, vehicleApi } from '@/lib/aams/services';
import { targetWebApi } from '@/lib/aams/target-api';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { useOfflineMutation } from '@/hooks/use-offline-mutation';
import { isNetworkError } from '@/lib/aams/network-utils';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { BarcodeScannerModal } from '@/components/aams/barcode-scanner-modal';
import { WorkSkeleton } from '@/components/aams/skeletons';
import { useLocale } from '@/components/layout/locale-provider';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import {
  parseAssignedAppsMap,
  toBackendAppName,
  type AssignedAppsMap,
  type DeliveryPlatformKey,
  type SelectedPlatformItem
} from '@/lib/aams/work-identifier-utils';
import type { Employee, OilChangeCheck, PaginatedResponse, Vehicle } from '@/types/aams';
import type { IdentifierPerformance } from '@/types/target';

export function WorkStartView({
  initialEmployee,
  onReset
}: {
  initialEmployee?: Employee | null;
  onReset?: () => void;
} = {}) {
  const { t, dir } = useLocale();
  const queryClient = useQueryClient();
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const preloadedIdRef = useRef<string | null>(null);
  const [startKm, setStartKm] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [selectedApps, setSelectedApps] = useState<SelectedPlatformItem[]>([]);
  const [oilCheck, setOilCheck] = useState<OilChangeCheck | null>(null);
  const [checkingOil, setCheckingOil] = useState(false);
  const [notes, setNotes] = useState('');
  const [motorcycleNumber, setMotorcycleNumber] = useState('');
  const [lastEndKm, setLastEndKm] = useState<number | null>(null);

  const { data: allEmployees } = useOfflineQuery<PaginatedResponse<Employee>>({
    queryKey: ['all-employees-cache'],
    queryFn: () => employeeApi.getAll({ limit: 500 }),
    cacheKey: 'employees_all',
    staleTime: 1000 * 60 * 5
  });

  const { data: allVehicles } = useOfflineQuery<{ data: Vehicle[]; total: number }>({
    queryKey: ['all-vehicles-cache'],
    queryFn: () => vehicleApi.getAll({ limit: 500 }),
    cacheKey: 'vehicles_all',
    staleTime: 1000 * 30,
    refetchOnMount: true
  });

  const { data: allIdentifiers } = useOfflineQuery<IdentifierPerformance[]>({
    queryKey: ['all-identifiers-cache'],
    queryFn: () => targetWebApi.listIdentifiers(),
    cacheKey: 'identifiers_all',
    staleTime: 1000 * 60 * 5
  });

  const applyVehicleState = (vehicle: Vehicle) => {
    if (vehicle.current_km > 0) {
      setLastEndKm(vehicle.current_km);
      setStartKm(String(vehicle.current_km));
    }
    setOilCheck(buildVehicleOilCheck(vehicle));
  };

  useEffect(() => {
    const clean = motorcycleNumber.trim();
    if (!clean || !allVehicles?.data?.length) return;
    const matched = findMatchingVehicle(allVehicles.data, clean);
    if (matched) {
      applyVehicleState(matched);
    }
  }, [allVehicles?.data, motorcycleNumber]);

  const dispenseOilMutation = useMutation({
    mutationFn: () => {
      if (!selectedEmployee) throw new Error('لا يوجد مندوب');
      const kmNum = Number(startKm) || lastEndKm || 0;
      return inventoryApi.dispenseOil({
        employee_id: selectedEmployee.id,
        plate_number: motorcycleNumber.trim() || undefined,
        current_km: kmNum > 0 ? kmNum : undefined,
        quantity: 1
      });
    },
    onSuccess: () => {
      const bikeLabel = motorcycleNumber.trim() || selectedEmployee?.name || '';
      toast.success(`تم صرف زيت للدباب ${bikeLabel}`);
      setOilCheck((prev) =>
        prev
          ? {
              ...prev,
              needs_oil_change: false,
              distance_since_oil: 0,
              remaining_distance:
                prev.oil_change_interval ||
                prev.interval ||
                getDefaultOilInterval(prev.vehicle_type)
            }
          : null
      );
      void checkOilForBike(undefined, motorcycleNumber);
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['all-vehicles-cache'] });
    },
    onError: (err: unknown) => {
      toast.error(getApiErrorMessage(err, 'فشل صرف الزيت'));
    }
  });

  const startMutation = useOfflineMutation({
    successMessage: selectedEmployee
      ? `تم بدء الشفت لـ ${selectedEmployee.name}`
      : 'تم بدء الشفت بنجاح',
    queueMessage: selectedEmployee
      ? `تم الحفظ محلياً لـ ${selectedEmployee.name} — ستتم المزامنة عند عودة الاتصال`
      : 'تم الحفظ محلياً — ستتم المزامنة عند عودة الاتصال',
    onSuccess: () => {
      clearOfflineMemoryCache();
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['reports-active-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['all-vehicles-cache'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles-list'] });
      queryClient.invalidateQueries({ queryKey: ['employees-working'] });
      queryClient.invalidateQueries({ queryKey: ['all-employees-cache'] });
      resetForm();
    },
    onError: (msg) => toast.error(msg || 'فشل بدء الشفت')
  });

  function resetForm() {
    setSelectedEmployee(null);
    setStartKm('');
    setSelectedApps([]);
    setMotorcycleNumber('');
    setOilCheck(null);
    setLastEndKm(null);
    setNotes('');
    setSearchTerm('');
    preloadedIdRef.current = null;
    onReset?.();
  }

  const fetchLatestKm = async (empId?: string, motoNumber?: string) => {
    const cleanMoto = (motoNumber || '').trim();
    if (!cleanMoto && !empId) return;

    if (cleanMoto) {
      const matched = findMatchingVehicle(allVehicles?.data, cleanMoto);
      if (matched && matched.current_km > 0) {
        setLastEndKm(matched.current_km);
        setStartKm(String(matched.current_km));
      }
    }

    try {
      const last = await workApi.getLastKM(cleanMoto ? undefined : empId, cleanMoto || undefined);
      const apiKm = Math.max(last?.last_end_km || 0, last?.last_start_km || 0);
      if (apiKm > 0) {
        setLastEndKm(apiKm);
        setStartKm(String(apiKm));
      }
    } catch {
      // keep local matched KM
    }
  };

  const checkOilForBike = async (empId?: string, motoNumber?: string) => {
    const cleanMoto = (motoNumber || '').trim();
    if (!cleanMoto && !empId) {
      setOilCheck(null);
      return;
    }

    if (cleanMoto) {
      const matched = findMatchingVehicle(allVehicles?.data, cleanMoto);
      if (matched) applyVehicleState(matched);
    }

    setCheckingOil(true);
    try {
      const oc = await workApi.checkOilChange(
        cleanMoto ? undefined : empId,
        cleanMoto || undefined
      );
      if (oc) setOilCheck(oc);
    } catch {
      // keep local vehicle oil state
    } finally {
      setCheckingOil(false);
    }
  };

  const handleSelectVehicle = async (plate: string, vehicle?: Vehicle) => {
    const cleanMoto = plate.trim();
    setMotorcycleNumber(cleanMoto);
    if (!cleanMoto) {
      setOilCheck(null);
      setLastEndKm(null);
      setStartKm('');
      return;
    }

    const matched = vehicle || findMatchingVehicle(allVehicles?.data, cleanMoto);
    if (matched) {
      applyVehicleState(matched);
    }
    await Promise.all([
      fetchLatestKm(selectedEmployee?.id, cleanMoto),
      checkOilForBike(selectedEmployee?.id, cleanMoto)
    ]);
  };

  const handleToggleApp = (key: DeliveryPlatformKey) => {
    setSelectedApps((prev) => {
      if (prev.some((a) => a.appKey === key)) {
        return prev.filter((a) => a.appKey !== key);
      }
      return [...prev, { appKey: key, code: '' }];
    });
  };

  const handleSelectIdentifierCode = (key: DeliveryPlatformKey, code: string) => {
    setSelectedApps((prev) => {
      const exists = prev.some((a) => a.appKey === key);
      if (!exists) return [...prev, { appKey: key, code }];
      return prev.map((a) => (a.appKey === key ? { ...a, code } : a));
    });
  };

  const selectEmployee = async (emp: Employee) => {
    if (isAbscondedOrResigned(emp)) {
      toast.error(`الموظف «${emp.name}» مسجل كـ هروب / استقالة ولا يمكن بدء شفت له.`);
      return;
    }
    if (emp.job_role && emp.job_role !== 'DRIVER') {
      const roleLabel =
        emp.job_role === 'SUPERVISOR' ? 'مشرف' : emp.job_role === 'MANAGEMENT' ? 'إدارة' : 'عامل';
      toast.error(
        `الموظف «${emp.name}» مسجل بوظيفة (${roleLabel}). بدء الشفتات مخصص لمناديب التوصيل فقط.`
      );
      return;
    }

    setSelectedEmployee(emp);
    const appsMap = parseAssignedAppsMap(
      emp.assigned_apps,
      emp.application_type,
      emp.application_id
    );
    const initialApps: SelectedPlatformItem[] = (
      Object.entries(appsMap) as Array<[DeliveryPlatformKey, string]>
    )
      .filter(([, code]) => Boolean(code))
      .map(([appKey, code]) => ({ appKey, code }));
    setSelectedApps(initialApps);

    const defaultMoto = emp.motorcycle_number || '';
    setMotorcycleNumber(defaultMoto);
    setNotes('');
    setLastEndKm(null);
    setStartKm('');
    setOilCheck(null);

    try {
      const { today_count } = await workApi.getTodayCount(emp.id);
      if (today_count > 0) {
        toast.warning(`${emp.name} لديه ${today_count} شفت مكتمل اليوم`);
      }
    } catch {
      // ignore count error
    }

    if (defaultMoto) {
      await handleSelectVehicle(defaultMoto);
    } else {
      await Promise.all([fetchLatestKm(emp.id, undefined), checkOilForBike(emp.id, undefined)]);
    }
  };

  useEffect(() => {
    if (initialEmployee && preloadedIdRef.current !== initialEmployee.id) {
      preloadedIdRef.current = initialEmployee.id;
      void selectEmployee(initialEmployee);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEmployee?.id]);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    try {
      setSearching(true);
      const results = (await employeeApi.search(searchTerm.trim())).filter(
        (emp) => !isAbscondedOrResigned(emp)
      );
      if (results && results.length > 0) {
        await selectEmployee(results[0]);
        toast.success(`تم اختيار: ${results[0].name}`);
      } else {
        toast.error('لم يتم العثور على موظف');
      }
    } catch (err) {
      if (isNetworkError(err) && allEmployees?.data) {
        const term = searchTerm.trim().toLowerCase();
        const found = allEmployees.data.filter(
          (emp) =>
            !isAbscondedOrResigned(emp) &&
            (!emp.job_role || emp.job_role === 'DRIVER') &&
            (emp.name.toLowerCase().includes(term) ||
              emp.national_id.includes(term) ||
              (emp.key_number ?? '').includes(term))
        );
        if (found.length > 0) {
          await selectEmployee(found[0]);
          toast.success(`تم اختيار (محلياً): ${found[0].name}`);
        } else {
          toast.error('لم يتم العثور على موظف في البيانات المحلية');
        }
      } else {
        toast.error(getApiErrorMessage(err, 'حدث خطأ أثناء البحث'));
      }
    } finally {
      setSearching(false);
    }
  };

  const handleStartWork = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) {
      toast.error('اختر الموظف أولاً');
      return;
    }
    if (!motorcycleNumber.trim()) {
      toast.error('يرجى اختيار الدباب أولاً');
      return;
    }
    const kmVal = parseFloat(toEnglishDigits(startKm));
    if (isNaN(kmVal) || kmVal < 0) {
      toast.error('أدخل قراءة عداد صحيحة');
      return;
    }

    const appsMap: AssignedAppsMap = {};
    selectedApps.forEach((a) => {
      if (a.code.trim()) appsMap[a.appKey] = a.code.trim();
    });
    const primary = selectedApps.find((a) => a.code.trim());
    const primaryAppType = primary ? toBackendAppName(primary.appKey) : undefined;
    const primaryAppId = primary ? primary.code.trim() : undefined;

    const updatePayload: Partial<Employee> = {
      motorcycle_number: motorcycleNumber.trim(),
      assigned_apps: JSON.stringify(appsMap)
    };
    if (primaryAppType && primaryAppId) {
      updatePayload.application_type = primaryAppType;
      updatePayload.application_id = primaryAppId;
    }
    await employeeApi.update(selectedEmployee.id, updatePayload).catch(() => {});

    await startMutation.execute(
      () =>
        workApi.startWork(
          selectedEmployee.id,
          kmVal,
          primaryAppId,
          primaryAppType,
          matchedBike?.vehicle_type || matchedBike?.type || undefined,
          motorcycleNumber.trim(),
          notes || undefined
        ),
      {
        endpoint: '/work/start',
        method: 'POST',
        payload: {
          employee_id: selectedEmployee.id,
          start_km: kmVal,
          application_id: primaryAppId,
          application_type: primaryAppType,
          motorcycle_number: motorcycleNumber.trim(),
          notes: notes || undefined
        }
      }
    );
  };

  const activeOilInterval =
    oilCheck?.oil_change_interval ||
    oilCheck?.interval ||
    getDefaultOilInterval(oilCheck?.vehicle_type);
  const oilWarningThreshold = Math.round(activeOilInterval * 0.85);
  const matchedBike = findMatchingVehicle(allVehicles?.data, motorcycleNumber);
  const displayKeyNumber = matchedBike?.key_number || selectedEmployee?.key_number || '—';

  if (searching) return <WorkSkeleton />;

  return (
    <>
      <div className='flex flex-col gap-4' dir={dir}>
        {!selectedEmployee && (
          <WorkStartSearchCard
            searchTerm={searchTerm}
            searching={searching}
            onSearchTermChange={setSearchTerm}
            onSearchSubmit={handleSearch}
            onOpenScanner={() => setScannerOpen(true)}
            t={t}
          />
        )}

        {selectedEmployee && (
          <form onSubmit={handleStartWork} className='flex flex-col gap-4'>
            <WorkStartEmployeeSummaryCard employee={selectedEmployee} />

            <WorkBikeAndAppsCard
              motorcycleNumber={motorcycleNumber}
              matchedBike={matchedBike}
              displayKeyNumber={displayKeyNumber}
              lastEndKm={lastEndKm}
              vehicles={allVehicles?.data || []}
              onSelectVehicle={(plate, veh) => void handleSelectVehicle(plate, veh)}
              oilCheck={oilCheck}
              checkingOil={checkingOil}
              activeOilInterval={activeOilInterval}
              oilWarningThreshold={oilWarningThreshold}
              dispensingOil={dispenseOilMutation.isPending}
              onDispenseOil={() => dispenseOilMutation.mutate()}
              selectedApps={selectedApps}
              onToggleApp={handleToggleApp}
              onSelectIdentifierCode={handleSelectIdentifierCode}
              allIdentifiers={allIdentifiers || []}
              allEmployees={allEmployees?.data || []}
              dir={dir}
            />

            <WorkStartOdometerCard
              startKm={startKm}
              onStartKmChange={setStartKm}
              lastEndKm={lastEndKm}
              notes={notes}
              onNotesChange={setNotes}
              isSubmitting={startMutation.isLoading}
              needsOilChange={!!oilCheck?.needs_oil_change}
              t={t}
            />
          </form>
        )}
      </div>

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onSelectEmployee={(emp) => {
          void selectEmployee(emp);
          toast.success(`تم التحديد: ${emp.name}`);
        }}
      />
    </>
  );
}
