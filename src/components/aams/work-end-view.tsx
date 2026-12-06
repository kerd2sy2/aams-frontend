'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { differenceInMinutes, differenceInHours } from 'date-fns';
import { WorkSwapVehicleCard } from '@/components/aams/work-swap-vehicle-card';
import { WorkEndForm } from '@/components/aams/work-end-form';
import {
  WorkEndEmployeeHeader,
  WorkEndLateNightDialog,
  WorkEndSearchCard
} from '@/components/aams/work-end-sections';
import { employeeApi, vehicleApi, workApi } from '@/lib/aams/services';
import { targetWebApi } from '@/lib/aams/target-api';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { useOfflineMutation } from '@/hooks/use-offline-mutation';
import { isNetworkError } from '@/lib/aams/network-utils';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import {
  getPlatformLabelAr,
  normalizeAndFilterIdentifiers,
  parseAssignedAppsMap,
  type DeliveryPlatformKey,
  type NormalizedIdentifier
} from '@/lib/aams/work-identifier-utils';
import { BarcodeScannerModal } from '@/components/aams/barcode-scanner-modal';
import { WorkSkeleton } from '@/components/aams/skeletons';
import { useLocale } from '@/components/layout/locale-provider';
import type { Employee, WorkSession, PaginatedResponse, Vehicle } from '@/types/aams';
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

type EndWorkPayload = {
  employee_id: string;
  end_km: number;
  orders_count: number;
  fuel_cost: number;
  application_id?: string;
  application_type?: string;
  notes?: string;
  is_reviewed?: boolean;
  review_notes?: string;
  record_for_date?: string;
};

export function WorkEndView({
  initialEmployee,
  initialActiveSession,
  onReset
}: {
  initialEmployee?: Employee | null;
  initialActiveSession?: WorkSession | null;
  onReset?: () => void;
} = {}) {
  const { t, dir } = useLocale();
  const queryClient = useQueryClient();
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    initialEmployee ?? null
  );
  const [activeSession, setActiveSession] = useState<WorkSession | null>(
    initialActiveSession ?? null
  );
  const [workingAction, setWorkingAction] = useState<'end' | 'swap'>('end');
  const [endKm, setEndKm] = useState('');
  const [ordersCount, setOrdersCount] = useState('0');
  const [fuelCost, setFuelCost] = useState('0');
  const [applicationId, setApplicationId] = useState(
    initialActiveSession?.application_id || initialEmployee?.application_id || ''
  );
  const [applicationType, setApplicationType] = useState(
    initialActiveSession?.application_type || initialEmployee?.application_type || ''
  );
  const [notes, setNotes] = useState('');

  const [scannerOpen, setScannerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);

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

  const activeIdentifierCards = useMemo(() => {
    const normalized = normalizeAndFilterIdentifiers(
      allIdentifiers || [],
      'ALL',
      '',
      allEmployees?.data || []
    );
    const byKey = new Map<string, NormalizedIdentifier>();
    normalized.forEach((item) => {
      if (item.code) {
        byKey.set(`${item.appKey}:${item.code}`, item);
        if (!byKey.has(item.code)) byKey.set(item.code, item);
      }
    });

    const appsMap = parseAssignedAppsMap(
      selectedEmployee?.assigned_apps,
      applicationType || selectedEmployee?.application_type,
      applicationId || selectedEmployee?.application_id
    );

    return (Object.entries(appsMap) as Array<[DeliveryPlatformKey, string]>)
      .filter(([, code]) => Boolean(code))
      .map(([appKey, code]) => {
        const match = byKey.get(`${appKey}:${code}`) || byKey.get(code);
        return {
          appKey,
          code,
          driverName: match?.driverName || `حساب #${code}`,
          imageUrl: match?.imageUrl || '',
          appNameAr: getPlatformLabelAr(appKey)
        };
      });
  }, [allIdentifiers, allEmployees?.data, selectedEmployee, applicationType, applicationId]);

  const invalidateShiftCaches = () => {
    clearOfflineMemoryCache();
    queryClient.invalidateQueries({ queryKey: ['reports'] });
    queryClient.invalidateQueries({ queryKey: ['reports-active-sessions'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    queryClient.invalidateQueries({ queryKey: ['all-vehicles-cache'] });
    queryClient.invalidateQueries({ queryKey: ['vehicles-list'] });
    queryClient.invalidateQueries({ queryKey: ['employees-working'] });
    queryClient.invalidateQueries({ queryKey: ['all-employees-cache'] });
    queryClient.invalidateQueries({ queryKey: ['odometer-audits'] });
    queryClient.invalidateQueries({ queryKey: ['work-sessions'] });
    queryClient.invalidateQueries({ queryKey: ['attendance'] });
  };

  const endMutation = useOfflineMutation({
    successMessage: selectedEmployee
      ? `تم إنهاء ومصادقة شفت العمل بنجاح للموظف ${selectedEmployee.name}`
      : 'تم إنهاء ومصادقة شفت العمل بنجاح',
    queueMessage: selectedEmployee
      ? `تم حفظ إنهاء ومصادقة شفت العمل محلياً للموظف ${selectedEmployee.name} — ستتم المزامنة عند عودة الاتصال`
      : 'تم الحفظ محلياً — ستتم المزامنة عند عودة الاتصال',
    onSuccess: () => {
      invalidateShiftCaches();
      resetForm();
    },
    onError: (msg) => toast.error(msg || 'فشل إنهاء الشفت')
  });

  function resetForm() {
    setSelectedEmployee(null);
    setActiveSession(null);
    setWorkingAction('end');
    setEndKm('');
    setOrdersCount('0');
    setFuelCost('0');
    setApplicationId('');
    setApplicationType('');
    setNotes('');
    setSearchTerm('');
    onReset?.();
  }

  const fetchActiveSession = async (emp: Employee) => {
    if (emp.job_role && emp.job_role !== 'DRIVER') {
      const roleLabel =
        emp.job_role === 'SUPERVISOR' ? 'مشرف' : emp.job_role === 'MANAGEMENT' ? 'إدارة' : 'عامل';
      toast.error(
        `الموظف «${emp.name}» مسجل بوظيفة (${roleLabel}). إنهاء الشفتات مخصص لمناديب التوصيل فقط.`
      );
      return;
    }
    try {
      setSearching(true);
      const session = await workApi.getActiveSession(emp.id);
      if (session) {
        setSelectedEmployee(emp);
        setActiveSession(session);
        setWorkingAction('end');
        setApplicationId(session.application_id || emp.application_id || '');
        setApplicationType(session.application_type || emp.application_type || '');
        toast.success(`تم العثور على شفت عمل قائم للموظف ${emp.name}`);
      }
    } catch {
      toast.error(`الموظف ${emp.name} ليس لديه شفت عمل قائم حالياً`);
      setSelectedEmployee(null);
      setActiveSession(null);
    } finally {
      setSearching(false);
    }
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    try {
      setSearching(true);
      const results = await employeeApi.search(searchTerm.trim());
      if (results && results.length > 0) {
        await fetchActiveSession(results[0]);
      } else {
        toast.error('لم يتم العثور على أي موظف بهذا الكود/الاسم');
      }
    } catch (err) {
      if (isNetworkError(err) && allEmployees?.data) {
        const term = searchTerm.trim().toLowerCase();
        const found = allEmployees.data.filter(
          (emp) =>
            (!emp.job_role || emp.job_role === 'DRIVER') &&
            (emp.name.toLowerCase().includes(term) ||
              emp.national_id.includes(term) ||
              (emp.key_number ?? '').includes(term))
        );
        if (found.length > 0) {
          toast.warning('البحث محلي - لا يمكن التحقق من الشفت النشط بدون اتصال');
          setSelectedEmployee(found[0]);
          setApplicationId(found[0].application_id || '');
          setApplicationType(found[0].application_type || '');
          toast.success(`تم اختيار (محلياً): ${found[0].name}`, {
            description: 'ستحتاج لإدخال البيانات يدوياً'
          });
        } else {
          toast.error('لم يتم العثور على موظف في البيانات المحلية');
        }
      } else {
        toast.error(getApiErrorMessage(err, 'حدث خطأ أثناء البحث عن الموظف'));
      }
    } finally {
      setSearching(false);
    }
  };

  const [lateNightDialog, setLateNightDialog] = useState<{
    open: boolean;
    yesterdayDate: string;
    payload: EndWorkPayload | null;
  }>({ open: false, yesterdayDate: '', payload: null });

  const executeEndWorkPayload = async (payload: EndWorkPayload) => {
    await endMutation.execute(() => workApi.endWork(payload), {
      endpoint: '/work/end',
      method: 'POST',
      payload
    });
  };

  const handleEndWork = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee || !activeSession) {
      toast.error('يرجى اختيار موظف لديه شفت عمل قائم');
      return;
    }

    const endKmVal = parseFloat(toEnglishDigits(endKm));
    if (isNaN(endKmVal) || endKmVal <= activeSession.start_km) {
      toast.error(
        `عداد النهاية (${endKmVal || 0}) يجب أن يكون أكبر من عداد البداية (${activeSession.start_km})`
      );
      return;
    }

    const payload: EndWorkPayload = {
      employee_id: selectedEmployee.id,
      end_km: endKmVal,
      orders_count: parseInt(toEnglishDigits(ordersCount), 10) || 0,
      fuel_cost: parseFloat(toEnglishDigits(fuelCost)) || 0,
      application_id: applicationId || undefined,
      application_type: applicationType || undefined,
      notes: notes || undefined,
      is_reviewed: true,
      review_notes: 'تم تسجيل وإنهاء ومصادقة الدوام مباشرة عبر لوحة تحكم المشرف'
    };

    // Check if ending a short (< 30 min) shift after midnight (00:00 - 05:59 Asia/Riyadh)
    if (activeSession.start_time) {
      const nowMs = Date.now();
      const riyadhNow = new Date(nowMs + 3 * 60 * 60 * 1000);
      const riyadhHour = riyadhNow.getUTCHours();
      const durationMins = Math.max(
        0,
        Math.round((nowMs - new Date(activeSession.start_time).getTime()) / 60000)
      );
      if (riyadhHour < 6 && durationMins < 30) {
        const yest = new Date(riyadhNow.getTime() - 24 * 60 * 60 * 1000);
        const yDate = `${yest.getUTCFullYear()}-${String(yest.getUTCMonth() + 1).padStart(2, '0')}-${String(yest.getUTCDate()).padStart(2, '0')}`;
        setLateNightDialog({ open: true, yesterdayDate: yDate, payload });
        return;
      }
    }

    await executeEndWorkPayload(payload);
  };

  const startKmNum = activeSession?.start_km || 0;
  const endKmNum = parseFloat(toEnglishDigits(endKm)) || 0;
  const calculatedDistance = endKmNum > startKmNum ? endKmNum - startKmNum : 0;
  const activePlate = (
    activeSession?.motorcycle_number ||
    selectedEmployee?.motorcycle_number ||
    ''
  ).trim();

  let durationString = '—';
  if (activeSession?.start_time) {
    const startDt = new Date(activeSession.start_time);
    const now = new Date();
    const hrs = differenceInHours(now, startDt);
    const mins = differenceInMinutes(now, startDt) % 60;
    durationString = `${hrs} س : ${mins} د`;
  }

  const showForm = Boolean(selectedEmployee && activeSession);

  if (searching) return <WorkSkeleton />;

  return (
    <>
      <div className='flex flex-col gap-4' dir={dir}>
        {!showForm && (
          <WorkEndSearchCard
            searchTerm={searchTerm}
            searching={searching}
            onSearchTermChange={setSearchTerm}
            onSearchSubmit={handleSearch}
            onOpenScanner={() => setScannerOpen(true)}
            t={t}
          />
        )}

        {showForm && selectedEmployee && activeSession && (
          <div className='flex flex-col gap-4'>
            <WorkEndEmployeeHeader
              employee={selectedEmployee}
              activePlate={activePlate}
              workingAction={workingAction}
              onWorkingActionChange={setWorkingAction}
            />

            {workingAction === 'swap' ? (
              <WorkSwapVehicleCard
                employee={selectedEmployee}
                activeSession={activeSession}
                vehicles={allVehicles?.data || []}
                onSwapped={() => {
                  invalidateShiftCaches();
                  resetForm();
                }}
              />
            ) : (
              <WorkEndForm
                selectedEmployee={selectedEmployee}
                activeSession={activeSession}
                activeIdentifierCards={activeIdentifierCards}
                startKmNum={startKmNum}
                durationString={durationString}
                endKm={endKm}
                onEndKmChange={setEndKm}
                ordersCount={ordersCount}
                onOrdersCountChange={setOrdersCount}
                fuelCost={fuelCost}
                onFuelCostChange={setFuelCost}
                calculatedDistance={calculatedDistance}
                notes={notes}
                onNotesChange={setNotes}
                isSubmitting={endMutation.isLoading}
                onSubmit={handleEndWork}
                t={t}
              />
            )}
          </div>
        )}
      </div>

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onSelectEmployee={(emp) => {
          setEndKm('');
          void fetchActiveSession(emp);
        }}
      />

      <WorkEndLateNightDialog
        open={lateNightDialog.open}
        yesterdayDate={lateNightDialog.yesterdayDate}
        onClose={() => setLateNightDialog((prev) => ({ ...prev, open: false }))}
        onRecordYesterday={() => {
          const p = lateNightDialog.payload;
          const yDate = lateNightDialog.yesterdayDate;
          setLateNightDialog({ open: false, yesterdayDate: '', payload: null });
          if (p) void executeEndWorkPayload({ ...p, record_for_date: yDate });
        }}
        onRecordToday={() => {
          const p = lateNightDialog.payload;
          setLateNightDialog({ open: false, yesterdayDate: '', payload: null });
          if (p) void executeEndWorkPayload(p);
        }}
      />
    </>
  );
}
