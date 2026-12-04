'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Icons } from '@/components/icons';
import { WorkBikeAndAppsCard } from '@/components/aams/work-bike-and-apps-card';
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

function getApiErrorMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: { error?: string; message?: string }; status?: number };
    message?: string;
  };
  return (
    e.response?.data?.error ||
    e.response?.data?.message ||
    (e.response?.status ? `خطأ في الخادم (${e.response.status})` : '') ||
    (err instanceof Error ? err.message : '') ||
    fallback
  );
}

function normalizePlate(s: string): string {
  if (!s) return '';
  return toEnglishDigits(s)
    .replace(/[\s\-_/\\,.]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

function findMatchingVehicle(vehicles: Vehicle[] | undefined, input: string): Vehicle | undefined {
  if (!vehicles || !input.trim()) return undefined;
  const raw = toEnglishDigits(input.trim());
  const digits = raw.replace(/\D/g, '');
  const norm = normalizePlate(raw);

  let found = vehicles.find(
    (v) =>
      toEnglishDigits(v.plate_number) === raw ||
      (v.key_number && toEnglishDigits(String(v.key_number).trim()) === raw)
  );
  if (found) return found;

  found = vehicles.find((v) => normalizePlate(v.plate_number) === norm);
  if (found) return found;

  if (digits && digits.length >= 3) {
    found = vehicles.find((v) => {
      const vDigits = toEnglishDigits(v.plate_number).replace(/\D/g, '');
      return vDigits === digits || (v.key_number && String(v.key_number).trim() === digits);
    });
    if (found) return found;

    found = vehicles.find((v) => toEnglishDigits(v.plate_number).replace(/\D/g, '').includes(digits));
    if (found) return found;
  }

  if (norm.length >= 2) {
    found = vehicles.find((v) => normalizePlate(v.plate_number).includes(norm));
    if (found) return found;
  }

  return undefined;
}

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

    const vType = String(vehicle.vehicle_type || vehicle.type || '')
      .trim()
      .toLowerCase();
    const interval =
      vehicle.oil_interval_km || (vType === 'car' || vType === 'سيارة' ? 10000 : 1000);
    const needsOil =
      typeof vehicle.needs_oil_change === 'boolean' ? vehicle.needs_oil_change : false;

    const remaining =
      typeof vehicle.remaining_oil_km === 'number'
        ? vehicle.remaining_oil_km
        : needsOil
          ? 0
          : interval;

    const drivenSinceOil =
      vehicle.last_oil_change_km > 0 && vehicle.current_km >= vehicle.last_oil_change_km
        ? vehicle.current_km - vehicle.last_oil_change_km
        : Math.max(0, interval - remaining);

    setOilCheck({
      needs_oil_change: needsOil,
      total_distance: vehicle.total_distance || vehicle.current_km || 0,
      distance_since_oil: drivenSinceOil,
      oil_change_interval: interval,
      vehicle_type: vehicle.vehicle_type || vehicle.type || 'motorcycle',
      remaining_distance: remaining,
      interval,
      percentage: Math.min(100, Math.round(((interval - remaining) / interval) * 100)),
      current_distance: vehicle.current_km,
      last_oil_change_distance: vehicle.last_oil_change_km || 0,
      has_active_maintenance_req: false,
      last_oil_change_date: ''
    });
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
                (['car', 'سيارة'].includes(
                  String(prev.vehicle_type || '')
                    .trim()
                    .toLowerCase()
                )
                  ? 10000
                  : 1000)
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

    // Build assigned_apps + primary app like Supervisor QuickShiftScreen
    const appsMap: AssignedAppsMap = {};
    selectedApps.forEach((a) => {
      if (a.code.trim()) appsMap[a.appKey] = a.code.trim();
    });
    const primary = selectedApps.find((a) => a.code.trim());
    const primaryAppType = primary ? toBackendAppName(primary.appKey) : undefined;
    const primaryAppId = primary ? primary.code.trim() : undefined;

    // Persist supervisor's bike & apps/identifiers assignment on employee profile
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

  const empImageSrc = selectedEmployee?.personal_image || '';
  const activeOilInterval =
    oilCheck?.oil_change_interval ||
    oilCheck?.interval ||
    (['car', 'سيارة'].includes(
      String(oilCheck?.vehicle_type || '')
        .trim()
        .toLowerCase()
    )
      ? 10000
      : 1000);
  const oilWarningThreshold = Math.round(activeOilInterval * 0.85);
  const matchedBike = findMatchingVehicle(allVehicles?.data, motorcycleNumber);
  const displayKeyNumber = matchedBike?.key_number || selectedEmployee?.key_number || '—';

  if (searching) return <WorkSkeleton />;

  return (
    <>
      <div className='flex flex-col gap-4' dir={dir}>
        {!selectedEmployee && (
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2.5 text-base font-semibold'>
                <div className='bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg'>
                  <Icons.qrCode className='size-4' />
                </div>
                {t('مسح / اختيار المندوب')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className='flex flex-col items-stretch gap-3 sm:flex-row sm:items-center'>
                <form onSubmit={handleSearch} className='relative flex-1'>
                  <Icons.search className='text-muted-foreground pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 start-3' />
                  <Input
                    type='text'
                    placeholder={t('ابحث بالاسم، رقم الهوية، أو امسح الباركود...')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className='h-11 ps-9 pe-24 text-base md:text-sm'
                    autoFocus
                  />
                  <Button
                    type='submit'
                    disabled={searching || !searchTerm.trim()}
                    size='sm'
                    className='absolute end-2 top-1/2 -translate-y-1/2'
                  >
                    {searching ? <Icons.spinner className='size-3.5 animate-spin' /> : t('Search')}
                  </Button>
                </form>
                <Button
                  type='button'
                  onClick={() => setScannerOpen(true)}
                  variant='outline'
                  className='h-11 gap-2'
                >
                  <Icons.qrCode className='size-4' />
                  <span className='hidden sm:inline'>{t('مسح كاميرا')}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedEmployee && (
          <form onSubmit={handleStartWork} className='flex flex-col gap-4'>
            {/* Selected Employee Compact Summary Card */}
            <Card className='rounded-[20px] border-border/80'>
              <CardContent className='flex items-center justify-between gap-3 p-4'>
                <div className='flex min-w-0 flex-1 items-center gap-3 sm:gap-4'>
                  <Avatar className='size-12 shrink-0 rounded-xl border sm:size-14'>
                    {empImageSrc ? (
                      <AvatarImage
                        src={empImageSrc}
                        alt={selectedEmployee.name}
                        className='rounded-xl'
                      />
                    ) : null}
                    <AvatarFallback className='rounded-xl'>
                      <Icons.user className='text-muted-foreground size-6' />
                    </AvatarFallback>
                  </Avatar>
                  <div className='min-w-0'>
                    <h3 className='truncate text-base font-extrabold text-foreground sm:text-lg'>
                      {selectedEmployee.name}
                    </h3>
                    <div className='mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground'>
                      <span className='flex items-center gap-1 font-mono'>
                        <Icons.key className='size-3' />
                        {selectedEmployee.national_id}
                      </span>
                      {selectedEmployee.phone && (
                        <span className='font-mono'>{selectedEmployee.phone}</span>
                      )}
                    </div>
                  </div>
                </div>
                <Badge className='shrink-0 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'>
                  متاح — بدء شفت جديد
                </Badge>
              </CardContent>
            </Card>

            {/* Full Supervisor Control: Bike Plate + Switcher + Multi-Apps & Identifiers */}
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

            {/* Odometer + Notes + Submit Card */}
            <Card className='rounded-[20px] border-border/80'>
              <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
                  {/* Start KM */}
                  <div className='flex flex-col gap-2'>
                    <label className='text-sm font-bold text-foreground'>
                      قراءة عداد البداية <span className='text-destructive'>*</span>
                    </label>
                    <div className='relative'>
                      <Input
                        type='text'
                        inputMode='decimal'
                        placeholder='أدخل قراءة العداد...'
                        value={startKm}
                        onChange={(e) => {
                          const v = toEnglishDigits(e.target.value).replace(/[^0-9.]/g, '');
                          if ((v.match(/\./g) || []).length <= 1) setStartKm(v);
                        }}
                        required
                        className='h-12 rounded-xl bg-muted pe-14 ps-4 font-mono text-base font-bold md:text-lg'
                      />
                      <span className='absolute top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground end-3'>
                        كم
                      </span>
                    </div>
                    <div className='flex items-center justify-between gap-2 rounded-lg border bg-muted/50 px-3 py-1.5 text-xs'>
                      <span className='flex items-center gap-1.5 text-muted-foreground'>
                        <Icons.gauge className='size-3.5' />
                        آخر عداد:
                        <span className='font-mono font-bold text-foreground'>
                          {lastEndKm && lastEndKm > 0 ? lastEndKm.toLocaleString('en-US') : '—'}
                        </span>
                      </span>
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        onClick={() => lastEndKm && lastEndKm > 0 && setStartKm(String(lastEndKm))}
                        disabled={!lastEndKm || lastEndKm <= 0}
                        className='h-7 rounded-md px-2 text-[11px] font-bold'
                      >
                        تعبئة تلقائية
                      </Button>
                    </div>
                  </div>

                  {/* Notes */}
                  <div className='flex flex-col gap-2 md:col-span-2'>
                    <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                      <Icons.fileText className='size-4 text-muted-foreground' />
                      ملاحظات الشفت (اختياري)
                    </label>
                    <textarea
                      placeholder='أي ملاحظات إضافية...'
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      className='min-h-[96px] w-full flex-1 resize-none rounded-xl border border-input bg-muted px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring md:text-sm'
                    />
                  </div>
                </div>

                <LoadingButton
                  type='submit'
                  loading={startMutation.isLoading}
                  loadingLabel={t('جاري بدء الشفت...')}
                  disabled={!!oilCheck?.needs_oil_change}
                  size='lg'
                  className='h-12 w-full rounded-xl bg-emerald-600 text-base font-extrabold text-white hover:bg-emerald-700'
                >
                  <Icons.play className='size-5' />
                  {t('تأكيد وبدء الشفت')}
                </LoadingButton>
              </CardContent>
            </Card>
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
