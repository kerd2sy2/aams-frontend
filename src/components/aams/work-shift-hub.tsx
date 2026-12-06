'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, LayoutGrid, Play, Square, Table2, Users } from 'lucide-react';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { WorkStartView } from '@/components/aams/work-start-view';
import { WorkEndView } from '@/components/aams/work-end-view';
import { WorkShiftHubCardsGrid, WorkShiftHubTable } from '@/components/aams/work-shift-hub-views';
import { TableSkeleton, WorkSkeleton } from '@/components/aams/skeletons';
import { WorkHubCardsGridSkeleton } from '@/components/aams/dashboard-skeleton';
import { useLocale } from '@/components/layout/locale-provider';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { employeeApi, workApi } from '@/lib/aams/services';
import { getAdminUser } from '@/lib/aams/auth';
import { hasPermission, isExecutiveAdmin } from '@/lib/aams/permissions';
import { smartMatch } from '@/lib/aams/smart-search';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { Employee, PaginatedResponse, WorkSession } from '@/types/aams';

type DetectedState =
  | { mode: 'idle' }
  | { mode: 'start'; employee: Employee }
  | { mode: 'end'; employee: Employee; session: WorkSession };

type StatusFilter = 'all' | 'working' | 'available';
type ViewMode = 'cards' | 'table';

function extractKeySortValue(keyNum?: string): number {
  const digits = toEnglishDigits(keyNum || '').replace(/\D/g, '');
  if (!digits) return Number.MAX_SAFE_INTEGER;
  const n = parseInt(digits, 10);
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
}

export function WorkShiftHub({ initialTab: _initialTab }: { initialTab?: 'start' | 'end' } = {}) {
  const { locale, dir } = useLocale();
  const isAr = locale !== 'en';
  const [admin] = useState(() => getAdminUser());

  const canStart = !admin || isExecutiveAdmin(admin) || hasPermission('work.start', admin);
  const canEnd = !admin || isExecutiveAdmin(admin) || hasPermission('work.end', admin);

  const [state, setState] = useState<DetectedState>({ mode: 'idle' });
  const [searchTerm, setSearchTerm] = usePageSearch(
    isAr
      ? 'ابحث بالاسم، رقم المفتاح، اللوحة، أو الهوية...'
      : 'Search by name, key number, plate, or ID...'
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [checking, setChecking] = useState(false);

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
      const isWorking =
        workingSet.has(String(emp.id)) || Boolean(emp.is_working || emp.is_shift_active);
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

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4' dir={dir}>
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
              <motion.section
                key='idle'
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className={cn(CARD_SURFACE, 'flex flex-1 flex-col overflow-hidden')}
              >
                {/* Integrated Unified Toolbar: Status Pills + Cards/Table Switcher */}
                <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5'>
                  <div className='inline-flex flex-wrap items-center gap-0.5 rounded-full bg-muted p-1'>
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
                            'relative min-h-7 cursor-pointer rounded-full px-3.5 py-0.5 text-xs font-bold transition-colors',
                            active
                              ? 'text-white dark:text-[#141416]'
                              : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId='work-status-pill'
                              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                              className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                            />
                          )}
                          <span className='relative z-10'>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
                    <button
                      type='button'
                      onClick={() => setViewMode('cards')}
                      className={cn(
                        'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                        viewMode === 'cards'
                          ? 'text-white dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {viewMode === 'cards' && (
                        <motion.span
                          layoutId='work-view-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                        />
                      )}
                      <LayoutGrid className='relative z-10 size-3.5' />
                      <span className='relative z-10'>بطاقات</span>
                    </button>

                    <button
                      type='button'
                      onClick={() => setViewMode('table')}
                      className={cn(
                        'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                        viewMode === 'table'
                          ? 'text-white dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {viewMode === 'table' && (
                        <motion.span
                          layoutId='work-view-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                        />
                      )}
                      <Table2 className='relative z-10 size-3.5' />
                      <span className='relative z-10'>جدول</span>
                    </button>
                  </div>
                </div>

                {/* Unified Card Body: Loading / Empty / Cards Grid / Table */}
                {isLoadingDrivers ? (
                  viewMode === 'table' ? (
                    <div className='p-5'>
                      <TableSkeleton rows={8} />
                    </div>
                  ) : (
                    <div className='p-5'>
                      <WorkHubCardsGridSkeleton count={15} />
                    </div>
                  )
                ) : visibleDrivers.length === 0 ? (
                  <div className='flex flex-1 flex-col items-center justify-center gap-2 px-5 py-16 text-center'>
                    <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/50'>
                      <Users className='size-6' />
                    </div>
                    <p className='text-sm font-extrabold text-foreground'>
                      لا يوجد مناديب مطابقون للبحث
                    </p>
                    <p className='text-xs text-muted-foreground'>
                      جرّب تغيير الفلتر أو البحث بالاسم، المفتاح، أو رقم اللوحة في الأعلى
                    </p>
                  </div>
                ) : viewMode === 'cards' ? (
                  <WorkShiftHubCardsGrid
                    drivers={visibleDrivers}
                    workingSet={workingSet}
                    onSelectDriver={(emp) => void resolveEmployeeShift(emp)}
                  />
                ) : (
                  <WorkShiftHubTable
                    drivers={visibleDrivers}
                    workingSet={workingSet}
                    onSelectDriver={(emp) => void resolveEmployeeShift(emp)}
                  />
                )}
              </motion.section>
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
    </PageContainer>
  );
}
