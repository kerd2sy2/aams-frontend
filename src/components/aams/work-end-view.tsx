'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { differenceInMinutes, differenceInHours } from 'date-fns';
import { ar } from 'date-fns/locale';
import { ArrowLeftRight, Square } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Icons } from '@/components/icons';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { WorkSwapVehicleCard } from '@/components/aams/work-swap-vehicle-card';
import { employeeApi, vehicleApi, workApi } from '@/lib/aams/services';
import { targetWebApi } from '@/lib/aams/target-api';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { useOfflineMutation } from '@/hooks/use-offline-mutation';
import { isNetworkError } from '@/lib/aams/network-utils';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import {
  PLATFORM_LOGOS,
  getPlatformColor,
  getPlatformLabelAr,
  normalizeAndFilterIdentifiers,
  normalizePlatformKey,
  parseAssignedAppsMap,
  type DeliveryPlatformKey,
  type NormalizedIdentifier
} from '@/lib/aams/work-identifier-utils';
import { BarcodeScannerModal } from '@/components/aams/barcode-scanner-modal';
import { WorkSkeleton } from '@/components/aams/skeletons';
import { useLocale } from '@/components/layout/locale-provider';
import { cn } from '@/lib/utils';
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
    payload: {
      employee_id: string;
      end_km: number;
      orders_count: number;
      fuel_cost: number;
      application_id?: string;
      application_type?: string;
      notes?: string;
      is_reviewed?: boolean;
      review_notes?: string;
    } | null;
  }>({ open: false, yesterdayDate: '', payload: null });

  const executeEndWorkPayload = async (
    payload: {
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
    }
  ) => {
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

    const payload = {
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
      const durationMins = Math.max(0, Math.round((nowMs - new Date(activeSession.start_time).getTime()) / 60000));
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

  const empImageSrc = selectedEmployee?.personal_image || '';
  const showForm = Boolean(selectedEmployee && activeSession);

  if (searching) return <WorkSkeleton />;

  return (
    <>
      <div className='flex flex-col gap-4' dir={dir}>
        {!showForm && (
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2.5 text-base font-bold'>
                <div className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/25 dark:text-[#f5f5f5]'>
                  <Icons.qrCode className='size-4' />
                </div>
                {t('مسح / اختيار الموظف')}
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
                  <span>{t('مسح كاميرا')}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {showForm && selectedEmployee && activeSession && (
          <div className='flex flex-col gap-4'>
            {/* Selected Working Employee Summary */}
            <Card className='rounded-[20px] border-border/80'>
              <CardContent className='flex flex-wrap items-center justify-between gap-4 p-4'>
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
                        {selectedEmployee.national_id || '—'}
                      </span>
                      <Badge className='rounded-full bg-[#e15200]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'>
                        يعمل الآن
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Current Bike Saudi Plate */}
                {activePlate && <SaudiPlate plate={activePlate} size='sm' />}
              </CardContent>
            </Card>

            {/* Supervisor Action Switcher: End Shift vs Swap Vehicle mid-shift */}
            <div className='grid grid-cols-2 gap-2.5'>
              <button
                type='button'
                onClick={() => setWorkingAction('end')}
                className={cn(
                  'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all active:scale-[0.99]',
                  workingAction === 'end'
                    ? 'border-destructive bg-destructive/10 text-destructive'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                )}
              >
                <Square className='size-4 fill-current' />
                <span>إنهاء الشفت</span>
              </button>
              <button
                type='button'
                onClick={() => setWorkingAction('swap')}
                className={cn(
                  'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all active:scale-[0.99]',
                  workingAction === 'swap'
                    ? 'border-[#e15200] bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                )}
              >
                <ArrowLeftRight className='size-4' />
                <span>تغيير الدباب</span>
              </button>
            </div>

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
              <form onSubmit={handleEndWork} className='flex flex-col gap-4'>
                {/* Active Identifier(s) with Photo + Account Name + App Name */}
                {activeIdentifierCards.length > 0 && (
                  <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3'>
                    {activeIdentifierCards.map((card) => (
                      <div
                        key={`${card.appKey}-${card.code}`}
                        className='flex items-center gap-3 rounded-2xl border border-border/80 bg-card p-3'
                      >
                        <div className='relative shrink-0'>
                          {card.imageUrl ? (
                            <img
                              src={card.imageUrl}
                              alt={card.driverName}
                              className='size-11 rounded-full border border-border object-cover'
                            />
                          ) : (
                            <div className='flex size-11 items-center justify-center rounded-full border border-border bg-muted'>
                              <img
                                src={PLATFORM_LOGOS[card.appKey]}
                                alt={card.appNameAr}
                                className='size-6 rounded-md object-contain'
                              />
                            </div>
                          )}
                          {card.imageUrl && (
                            <img
                              src={PLATFORM_LOGOS[card.appKey]}
                              alt={card.appNameAr}
                              className='absolute -bottom-0.5 -end-0.5 size-4.5 rounded-sm border border-background bg-white object-contain p-0.5'
                            />
                          )}
                        </div>
                        <div className='min-w-0 flex-1'>
                          <p className='truncate text-sm font-extrabold text-foreground'>
                            {card.driverName}
                          </p>
                          <div className='mt-0.5 flex items-center gap-1.5 text-xs'>
                            <span
                              className='font-bold'
                              style={{ color: getPlatformColor(card.appKey) }}
                            >
                              {card.appNameAr}
                            </span>
                            <span className='text-muted-foreground'>·</span>
                            <span className='font-mono font-semibold text-muted-foreground'>
                              {card.code}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <Card className='rounded-[20px] border-border/80'>
                  <CardContent className='flex flex-col gap-5 p-4 sm:p-5'>
                    {/* Info Cards */}
                    <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
                      <div className='flex flex-col items-center gap-1 rounded-xl border bg-muted/50 p-3 text-center'>
                        <Icons.key className='size-4 text-muted-foreground' />
                        <span className='text-[10px] font-medium text-muted-foreground'>
                          {t('رقم المفتاح')}
                        </span>
                        <span className='font-mono text-base font-bold text-foreground'>
                          {selectedEmployee.key_number || '—'}
                        </span>
                      </div>

                      <div className='flex flex-col items-center gap-1 rounded-xl border bg-muted/50 p-3 text-center'>
                        <Icons.clock className='size-4 text-muted-foreground' />
                        <span className='text-[10px] font-medium text-muted-foreground'>
                          مدة العمل
                        </span>
                        <span className='font-mono text-sm font-bold text-foreground'>
                          {durationString}
                        </span>
                      </div>

                      <div className='flex flex-col items-center gap-1 rounded-xl border bg-muted/50 p-3 text-center'>
                        <Icons.gauge className='size-4 text-muted-foreground' />
                        <span className='text-[10px] font-medium text-muted-foreground'>
                          عداد البداية
                        </span>
                        <span className='font-mono text-base font-bold text-foreground'>
                          {startKmNum.toLocaleString('en-US')}
                          <span className='ms-0.5 text-[10px] font-medium text-muted-foreground'>
                            كم
                          </span>
                        </span>
                      </div>

                      <div className='flex flex-col items-center gap-1 rounded-xl border bg-muted/50 p-3 text-center'>
                        <Icons.clock className='size-4 text-muted-foreground' />
                        <span className='text-[10px] font-medium text-muted-foreground'>
                          وقت البداية
                        </span>
                        <span className='font-mono text-xs font-bold text-foreground'>
                          {activeSession.start_time
                            ? formatRiyadh(new Date(activeSession.start_time), 'hh:mm a', {
                                locale: ar
                              })
                            : '—'}
                        </span>
                      </div>
                    </div>

                    {/* End KM + Orders + Fuel + Distance Row */}
                    <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
                      <div className='flex flex-col gap-2'>
                        <label className='text-sm font-bold text-foreground'>
                          قراءة عداد النهاية <span className='text-destructive'>*</span>
                        </label>
                        <div className='relative'>
                          <Input
                            type='text'
                            inputMode='decimal'
                            placeholder={`أكبر من ${activeSession.start_km ?? 0}`}
                            value={endKm}
                            onChange={(e) => {
                              const v = toEnglishDigits(e.target.value).replace(/[^0-9.]/g, '');
                              if ((v.match(/\./g) || []).length <= 1) setEndKm(v);
                            }}
                            required
                            className='h-12 rounded-xl bg-muted pe-14 ps-4 font-mono text-base font-bold md:text-lg'
                          />
                          <span className='absolute top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground end-3'>
                            كم
                          </span>
                        </div>
                      </div>

                      <div className='flex flex-col gap-2'>
                        <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                          <Icons.inventory className='size-4 text-muted-foreground' />
                          عدد الطلبات
                        </label>
                        <Input
                          type='text'
                          inputMode='numeric'
                          value={ordersCount}
                          onChange={(e) => {
                            const v = toEnglishDigits(e.target.value).replace(/[^0-9]/g, '');
                            setOrdersCount(v);
                          }}
                          className='h-12 rounded-xl bg-muted font-mono text-base font-bold md:text-lg'
                        />
                      </div>

                      <div className='flex flex-col gap-2'>
                        <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                          <Icons.fuel className='size-4 text-muted-foreground' />
                          الوقود (ر.س)
                        </label>
                        <Input
                          type='text'
                          inputMode='decimal'
                          value={fuelCost}
                          onChange={(e) => {
                            const v = toEnglishDigits(e.target.value).replace(/[^0-9.]/g, '');
                            if ((v.match(/\./g) || []).length <= 1) setFuelCost(v);
                          }}
                          className='h-12 rounded-xl bg-muted font-mono text-base font-bold md:text-lg'
                        />
                      </div>

                      <div className='flex flex-col gap-2'>
                        <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                          <Icons.route className='size-4 text-muted-foreground' />
                          المسافة المقطوعة
                        </label>
                        <div className='flex h-12 items-center rounded-xl border border-input bg-muted px-4'>
                          <span className='font-mono text-lg font-bold text-foreground'>
                            {calculatedDistance.toFixed(2)}
                            <span className='ms-1 text-sm font-medium text-muted-foreground'>
                              كم
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Notes */}
                    <div className='flex flex-col gap-2'>
                      <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                        <Icons.fileText className='size-4 text-muted-foreground' />
                        ملاحظات الشفت (اختياري)
                      </label>
                      <textarea
                        placeholder='أي ملاحظات إضافية...'
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={3}
                        className='min-h-[80px] w-full resize-none rounded-xl border border-input bg-muted px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring md:text-sm'
                      />
                    </div>

                    {/* Direct Supervisor Certification Notice */}
                    <div className='flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300'>
                      <Icons.check className='size-4 shrink-0 text-emerald-600 dark:text-emerald-400' />
                      <span>
                        {t(
                          'مصادقة معتمدة فورياً: إنهاء الدوام من لوحة تحكم المشرف يُعتمد ويُصدّق مباشرة دون الحاجة لمراجعة لاحقة.'
                        )}
                      </span>
                    </div>

                    {/* Submit */}
                    <LoadingButton
                      type='submit'
                      loading={endMutation.isLoading}
                      loadingLabel={t('جاري إنهاء ومصادقة الشفت...')}
                      size='lg'
                      className='h-12 w-full rounded-xl bg-destructive text-base font-extrabold text-white hover:bg-destructive/90'
                    >
                      <Icons.check className='size-5' />
                      {t('تأكيد وإنهاء الشفت (مصادق فورياً)')}
                    </LoadingButton>
                  </CardContent>
                </Card>
              </form>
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

      <AlertDialog
        open={lateNightDialog.open}
        onOpenChange={(open) => {
          if (!open) setLateNightDialog((prev) => ({ ...prev, open: false }));
        }}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>هل نسيت فتح الوردية أمس؟</AlertDialogTitle>
            <AlertDialogDescription>
              تم فتح وإغلاق هذه الوردية خلال أقل من 30 دقيقة بعد منتصف الليل. هل تريد تسجيل هذه
              الطلبات في يوم أمس ({lateNightDialog.yesterdayDate})؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2 sm:justify-start'>
            <AlertDialogAction
              onClick={() => {
                const p = lateNightDialog.payload;
                const yDate = lateNightDialog.yesterdayDate;
                setLateNightDialog({ open: false, yesterdayDate: '', payload: null });
                if (p) {
                  void executeEndWorkPayload({ ...p, record_for_date: yDate });
                }
              }}
            >
              نعم، سجلها في يوم {lateNightDialog.yesterdayDate}
            </AlertDialogAction>
            <AlertDialogCancel
              onClick={() => {
                const p = lateNightDialog.payload;
                setLateNightDialog({ open: false, yesterdayDate: '', payload: null });
                if (p) {
                  void executeEndWorkPayload(p);
                }
              }}
            >
              لا، سجلها في اليوم الحالي
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
