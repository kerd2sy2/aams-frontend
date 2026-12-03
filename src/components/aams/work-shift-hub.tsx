'use client';

import React, { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Bike, KeyRound, Play, Square, Users } from 'lucide-react';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Icons } from '@/components/icons';
import { WorkStartView } from '@/components/aams/work-start-view';
import { WorkEndView } from '@/components/aams/work-end-view';
import { BarcodeScannerModal } from '@/components/aams/barcode-scanner-modal';
import { WorkSkeleton } from '@/components/aams/skeletons';
import { WorkHubCardsGridSkeleton } from '@/components/aams/dashboard-skeleton';
import { useLocale } from '@/components/layout/locale-provider';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { employeeApi, workApi } from '@/lib/aams/services';
import { isNetworkError } from '@/lib/aams/network-utils';
import { getAdminUser } from '@/lib/aams/auth';
import { hasPermission, isExecutiveAdmin } from '@/lib/aams/permissions';
import { smartMatch } from '@/lib/aams/smart-search';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import { cn } from '@/lib/utils';
import type { Employee, PaginatedResponse, WorkSession } from '@/types/aams';

type DetectedState =
  | { mode: 'idle' }
  | { mode: 'start'; employee: Employee }
  | { mode: 'end'; employee: Employee; session: WorkSession };

type StatusFilter = 'all' | 'working' | 'available';

function extractKeySortValue(keyNum?: string): number {
  const digits = toEnglishDigits(keyNum || '').replace(/\D/g, '');
  if (!digits) return Number.MAX_SAFE_INTEGER;
  const n = parseInt(digits, 10);
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
}

export function WorkShiftHub({ initialTab: _initialTab }: { initialTab?: 'start' | 'end' } = {}) {
  const { t, locale, dir } = useLocale();
  const isAr = locale !== 'en';
  const [admin] = useState(() => getAdminUser());

  const canStart = !admin || isExecutiveAdmin(admin) || hasPermission('work.start', admin);
  const canEnd = !admin || isExecutiveAdmin(admin) || hasPermission('work.end', admin);

  const [state, setState] = useState<DetectedState>({ mode: 'idle' });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [checking, setChecking] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const { data: allEmployees, isLoading: isLoadingEmployees } = useOfflineQuery<
    PaginatedResponse<Employee>
  >({
    queryKey: ['all-employees-cache'],
    queryFn: () => employeeApi.getAll({ limit: 500 }),
    cacheKey: 'employees_all',
    staleTime: 1000 * 60 * 5
  });

  const { data: workingData, isLoading: isLoadingWorking } = useOfflineQuery<{
    data: Employee[];
    total: number;
  }>({
    queryKey: ['employees-working'],
    queryFn: () => employeeApi.getWorking(),
    cacheKey: 'employees_working',
    staleTime: 1000 * 30,
    refetchOnMount: true
  });

  const isLoadingDrivers = isLoadingEmployees || isLoadingWorking;

  const workingSet = useMemo(() => {
    const s = new Set<string>();
    (workingData?.data || []).forEach((w) => {
      if (w?.id) s.add(String(w.id));
    });
    return s;
  }, [workingData]);

  const allDrivers = useMemo(() => {
    const list = (allEmployees?.data || []).filter((emp) => {
      if (emp.job_role && emp.job_role !== 'DRIVER') return false;
      const ws = String((emp as { work_status?: string }).work_status || 'ACTIVE').toUpperCase();
      const isCurrentlyWorking =
        workingSet.has(String(emp.id)) || Boolean(emp.is_working || emp.is_shift_active);
      // Exclude sick / doc-issue drivers from field dispatch list unless they already have an active shift
      if (ws !== '' && ws !== 'ACTIVE' && !isCurrentlyWorking) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const ka = extractKeySortValue(a.key_number);
      const kb = extractKeySortValue(b.key_number);
      if (ka !== kb) return ka - kb;
      return (a.name || '').localeCompare(b.name || '', 'ar');
    });
  }, [allEmployees, workingSet]);

  const counts = useMemo(() => {
    let working = 0;
    allDrivers.forEach((d) => {
      if (workingSet.has(String(d.id)) || d.is_working || d.is_shift_active) working++;
    });
    return {
      all: allDrivers.length,
      working,
      available: Math.max(0, allDrivers.length - working)
    };
  }, [allDrivers, workingSet]);

  const visibleDrivers = useMemo(() => {
    const q = searchTerm.trim();
    return allDrivers.filter((emp) => {
      const isWorking = workingSet.has(String(emp.id)) || Boolean(emp.is_working || emp.is_shift_active);
      if (statusFilter === 'working' && !isWorking) return false;
      if (statusFilter === 'available' && isWorking) return false;
      if (!q) return true;
      return smartMatch(q, [
        emp.name,
        emp.national_id,
        emp.key_number,
        emp.motorcycle_number,
        emp.phone,
        emp.application_id
      ]);
    });
  }, [allDrivers, workingSet, statusFilter, searchTerm]);

  const handleReset = () => {
    setState({ mode: 'idle' });
    setSearchTerm('');
  };

  const resolveEmployeeShift = async (emp: Employee) => {
    if (emp.job_role && emp.job_role !== 'DRIVER') {
      const roleLabel =
        emp.job_role === 'SUPERVISOR' ? 'مشرف' : emp.job_role === 'MANAGEMENT' ? 'إدارة' : 'عامل';
      toast.error(
        `الموظف «${emp.name}» مسجل بوظيفة (${roleLabel}). إدارة الشفتات مخصصة لمناديب التوصيل فقط.`
      );
      return;
    }

    setChecking(true);
    try {
      const activeSession = await workApi.getActiveSession(emp.id);
      if (activeSession && activeSession.id) {
        if (!canEnd) {
          toast.error('ليس لديك صلاحية إنهاء الدوام لهذا المندوب');
          return;
        }
        setState({ mode: 'end', employee: emp, session: activeSession });
        toast.info(`المندوب ${emp.name} لديه شفت قائم — تم فتح إدارة الشفت`);
        return;
      }
    } catch {
      // No active session (404) → proceed directly to Start Work
    } finally {
      setChecking(false);
    }

    if (!canStart) {
      toast.error('ليس لديك صلاحية بدء الدوام لهذا المندوب');
      return;
    }
    setState({ mode: 'start', employee: emp });
    toast.success(`لا يوجد شفت قائم للمندوب ${emp.name} — تم فتح بدء الدوام`);
  };

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;

    if (visibleDrivers.length === 1) {
      await resolveEmployeeShift(visibleDrivers[0]);
      return;
    }

    setChecking(true);
    try {
      const results = await employeeApi.search(q);
      if (results && results.length > 0) {
        await resolveEmployeeShift(results[0]);
      } else if (visibleDrivers.length > 0) {
        await resolveEmployeeShift(visibleDrivers[0]);
      } else {
        toast.error('لم يتم العثور على أي موظف بهذا الاسم أو الكود');
      }
    } catch (err) {
      if (isNetworkError(err) && visibleDrivers.length > 0) {
        await resolveEmployeeShift(visibleDrivers[0]);
      } else {
        toast.error('حدث خطأ أثناء البحث عن الموظف');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <PageContainer>
      <div className='flex flex-col gap-4' dir={dir}>
        {/* Smart Single-Line Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>
              {isAr ? 'البدء والإنهاء' : 'Start & End Work'}
            </h1>
            {state.mode === 'start' && (
              <Badge className='gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'>
                <Play className='size-3 fill-current' />
                {isAr ? 'بدء الدوام' : 'Start Shift'}
              </Badge>
            )}
            {state.mode === 'end' && (
              <Badge className='gap-1.5 rounded-full bg-[#e15200]/15 px-3 py-1 text-xs font-bold text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'>
                <Square className='size-3 fill-current' />
                {isAr ? 'إدارة الشفت القائم' : 'Active Shift'}
              </Badge>
            )}
          </div>

          {state.mode !== 'idle' && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={handleReset}
              className='min-h-10 gap-1.5 rounded-full px-4 font-bold'
            >
              <span>{isAr ? 'تغيير الموظف' : 'Change Employee'}</span>
              <ArrowLeft className='size-3.5 ltr:rotate-180' />
            </Button>
          )}
        </div>

        {/* Checking Shift Status Skeleton */}
        {checking ? (
          <WorkSkeleton />
        ) : (
          <AnimatePresence mode='wait' initial={false}>
            {state.mode === 'idle' && (
              <motion.div
                key='idle'
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className='flex flex-col gap-4'
              >
                {/* Search + Barcode + Status Filter Bar */}
                <Card className='rounded-[20px]'>
                  <CardContent className='flex flex-col gap-3 p-4'>
                    <div className='flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center'>
                      <form onSubmit={handleSearchSubmit} className='relative flex-1'>
                        <Icons.search className='pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3' />
                        <Input
                          type='text'
                          autoFocus
                          placeholder={t(
                            'ابحث بالاسم، رقم المفتاح، اللوحة، الهوية، أو امسح الباركود...'
                          )}
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className='h-11 rounded-xl ps-9 pe-24 text-base md:text-sm'
                        />
                        <Button
                          type='submit'
                          disabled={checking || !searchTerm.trim()}
                          size='sm'
                          className='absolute end-1.5 top-1/2 h-8 -translate-y-1/2 rounded-lg px-3 font-bold'
                        >
                          {t('Search')}
                        </Button>
                      </form>

                      <Button
                        type='button'
                        onClick={() => setScannerOpen(true)}
                        variant='outline'
                        className='h-11 gap-2 rounded-xl font-bold'
                      >
                        <Icons.qrCode className='size-4' />
                        <span>{t('مسح كاميرا')}</span>
                      </Button>
                    </div>

                    {/* Filter Pills (All / Working Now / Available) */}
                    <div className='flex flex-wrap items-center gap-2'>
                      {(
                        [
                          { key: 'all', label: `الكل (${counts.all})` },
                          { key: 'available', label: `متاح للبدء (${counts.available})` },
                          { key: 'working', label: `يعمل الآن (${counts.working})` }
                        ] as const
                      ).map((tab) => {
                        const active = statusFilter === tab.key;
                        return (
                          <button
                            key={tab.key}
                            type='button'
                            onClick={() => setStatusFilter(tab.key)}
                            className={cn(
                              'min-h-9 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all active:scale-[0.98]',
                              active
                                ? 'border-[#e15200] bg-[#e15200] text-white'
                                : 'border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground'
                            )}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* Supervisor Quick-Pick Drivers Grid */}
                {isLoadingDrivers ? (
                  <WorkHubCardsGridSkeleton count={15} />
                ) : visibleDrivers.length === 0 ? (
                  <Card className='rounded-[20px] border-dashed'>
                    <CardContent className='flex flex-col items-center justify-center gap-2 py-12 text-center'>
                      <Users className='size-8 text-muted-foreground/60' />
                      <p className='text-sm font-bold text-muted-foreground'>
                        لا يوجد مناديب مطابقون للبحث
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3'>
                    {visibleDrivers.slice(0, 60).map((emp) => {
                      const isWorking =
                        workingSet.has(String(emp.id)) ||
                        Boolean(emp.is_working || emp.is_shift_active);
                      const initials = emp.name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((w) => w.charAt(0))
                        .join('');
                      return (
                        <button
                          key={emp.id}
                          type='button'
                          onClick={() => void resolveEmployeeShift(emp)}
                          className='flex min-h-[74px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-3 text-start transition-all hover:border-[#e15200]/45 hover:bg-muted/35 active:scale-[0.99]'
                        >
                          <div className='flex min-w-0 items-center gap-3'>
                            <Avatar className='size-11 shrink-0 border border-border'>
                              {emp.personal_image ? (
                                <AvatarImage src={emp.personal_image} alt={emp.name} />
                              ) : null}
                              <AvatarFallback className='bg-[#212121] text-xs font-bold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'>
                                {initials || 'م'}
                              </AvatarFallback>
                            </Avatar>
                            <div className='min-w-0'>
                              <p className='truncate text-sm font-extrabold text-foreground'>
                                {emp.name}
                              </p>
                              <div className='mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
                                {emp.key_number && (
                                  <span className='inline-flex items-center gap-1 font-mono font-semibold'>
                                    <KeyRound className='size-3' />
                                    {emp.key_number}
                                  </span>
                                )}
                                {emp.motorcycle_number && (
                                  <span className='inline-flex items-center gap-1 font-mono font-semibold'>
                                    <Bike className='size-3' />
                                    {emp.motorcycle_number}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <Badge
                            className={cn(
                              'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold',
                              isWorking
                                ? 'bg-[#e15200]/15 text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'
                                : 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
                            )}
                          >
                            {isWorking ? 'يعمل الآن' : 'متاح'}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {state.mode === 'start' && (
              <motion.div
                key={`start-${state.employee.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <WorkStartView initialEmployee={state.employee} onReset={handleReset} />
              </motion.div>
            )}

            {state.mode === 'end' && (
              <motion.div
                key={`end-${state.employee.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <WorkEndView
                  initialEmployee={state.employee}
                  initialActiveSession={state.session}
                  onReset={handleReset}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onSelectEmployee={(emp) => {
          void resolveEmployeeShift(emp);
        }}
      />
    </PageContainer>
  );
}
