'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Bike, KeyRound, LayoutGrid, Play, Square, Table2, Users } from 'lucide-react';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { WorkStartView } from '@/components/aams/work-start-view';
import { WorkEndView } from '@/components/aams/work-end-view';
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
import { cn } from '@/lib/utils';
import type { Employee, PaginatedResponse, WorkSession } from '@/types/aams';

type DetectedState =
  | { mode: 'idle' }
  | { mode: 'start'; employee: Employee }
  | { mode: 'end'; employee: Employee; session: WorkSession };

type StatusFilter = 'all' | 'working' | 'available';
type ViewMode = 'cards' | 'table';

const CARD_SURFACE =
  'rounded-[22px] border border-border bg-card shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none';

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
                  <div className='grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2 xl:grid-cols-3'>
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
                          className={cn(
                            'group flex w-full cursor-pointer flex-col justify-between gap-3 rounded-2xl border border-border/80 border-s-4 bg-card p-4 text-start shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all hover:-translate-y-0.5 hover:border-[#e15200]/50 hover:shadow-md active:translate-y-0 active:scale-[0.99]',
                            isWorking ? 'border-s-[#e15200]' : 'border-s-emerald-500'
                          )}
                        >
                          {/* Row 1: Identity + Status */}
                          <div className='flex items-start justify-between gap-2.5'>
                            <div className='flex min-w-0 items-center gap-3'>
                              <Avatar
                                className={cn(
                                  'size-11 shrink-0 border border-border ring-2',
                                  isWorking
                                    ? 'ring-[#e15200]/20'
                                    : 'ring-emerald-500/20'
                                )}
                              >
                                {emp.personal_image ? (
                                  <AvatarImage src={emp.personal_image} alt={emp.name} />
                                ) : null}
                                <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                                  {initials || 'م'}
                                </AvatarFallback>
                              </Avatar>
                              <div className='min-w-0'>
                                <div className='flex items-center gap-1.5'>
                                  <p className='truncate text-sm font-extrabold text-foreground transition-colors group-hover:text-[#e15200]'>
                                    {emp.name}
                                  </p>
                                  {emp.key_number && (
                                    <span className='shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-foreground/80'>
                                      #{emp.key_number}
                                    </span>
                                  )}
                                </div>
                                <p className='mt-0.5 truncate font-mono text-[11px] text-muted-foreground'>
                                  {emp.phone || emp.national_id || 'مندوب توصيل'}
                                </p>
                              </div>
                            </div>

                            <Badge
                              variant='outline'
                              className={cn(
                                'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                                isWorking
                                  ? 'border-[#e15200]/30 bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              )}
                            >
                              <span
                                className={cn(
                                  'me-1.5 size-1.5 rounded-full',
                                  isWorking ? 'animate-pulse bg-[#e15200]' : 'bg-emerald-500'
                                )}
                              />
                              {isWorking ? 'يعمل الآن' : 'متاح'}
                            </Badge>
                          </div>

                          {/* Row 2: Vehicle & Identifier Info Strip */}
                          <div className='flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/35 px-3 py-2 text-xs'>
                            <span className='inline-flex items-center gap-1.5 font-mono font-bold text-foreground/85'>
                              <Bike className='size-3.5 text-[#e15200]' />
                              {emp.motorcycle_number || 'بدون مركبة'}
                            </span>
                            {emp.application_id ? (
                              <span className='inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-muted-foreground'>
                                ID: {emp.application_id}
                              </span>
                            ) : emp.key_number ? (
                              <span className='inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-muted-foreground'>
                                <KeyRound className='size-3' />
                                مفتاح {emp.key_number}
                              </span>
                            ) : null}
                          </div>

                          {/* Row 3: Clean Action Footer */}
                          <div className='flex items-center justify-between gap-2 border-t border-border/60 pt-2.5'>
                            <span className='text-[11px] font-semibold text-muted-foreground'>
                              {isWorking ? 'شفت قائم حالياً' : 'جاهز لبدء الوردية'}
                            </span>
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-colors',
                                isWorking
                                  ? 'border border-[#e15200]/35 bg-[#e15200]/8 text-[#e15200] group-hover:bg-[#e15200] group-hover:text-white dark:text-[#ff8d4c]'
                                  : 'bg-[#212121] text-white group-hover:bg-[#e15200] dark:bg-muted dark:text-foreground dark:group-hover:bg-[#e15200] dark:group-hover:text-white'
                              )}
                            >
                              {isWorking ? (
                                <>
                                  <Square className='size-2.5 fill-current' />
                                  <span>إدارة الشفت</span>
                                </>
                              ) : (
                                <>
                                  <Play className='size-2.5 fill-current' />
                                  <span>بدء الدوام</span>
                                </>
                              )}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className='flex-1 overflow-x-auto'>
                    <Table>
                      <TableHeader>
                        <TableRow className='border-b border-border/70 bg-muted/35 hover:bg-muted/35'>
                          <TableHead className='px-5 py-3 text-right text-xs font-extrabold'>
                            المندوب
                          </TableHead>
                          <TableHead className='py-3 text-center text-xs font-extrabold'>
                            المفتاح
                          </TableHead>
                          <TableHead className='py-3 text-center text-xs font-extrabold'>
                            الدباب
                          </TableHead>
                          <TableHead className='py-3 text-center text-xs font-extrabold'>
                            المعرف
                          </TableHead>
                          <TableHead className='py-3 text-center text-xs font-extrabold'>
                            الحالة
                          </TableHead>
                          <TableHead className='px-5 py-3 text-center text-xs font-extrabold'>
                            الإجراء
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visibleDrivers.slice(0, 100).map((emp) => {
                          const isWorking =
                            workingSet.has(String(emp.id)) ||
                            Boolean(emp.is_working || emp.is_shift_active);
                          const initials = emp.name
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((w) => w.charAt(0))
                            .join('');
                          return (
                            <TableRow
                              key={emp.id}
                              onClick={() => void resolveEmployeeShift(emp)}
                              className='cursor-pointer border-b border-border/50 transition-colors hover:bg-muted/30'
                            >
                              <TableCell className='px-5 py-3'>
                                <div className='flex items-center gap-3'>
                                  <Avatar className='size-9 shrink-0 border border-border'>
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
                                    {(emp.phone || emp.national_id) && (
                                      <p className='font-mono text-[11px] text-muted-foreground'>
                                        {emp.phone || emp.national_id}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className='py-3 text-center'>
                                {emp.key_number ? (
                                  <span className='inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-bold text-foreground'>
                                    <KeyRound className='size-3 text-[#e15200]' />
                                    {emp.key_number}
                                  </span>
                                ) : (
                                  <span className='text-xs text-muted-foreground'>—</span>
                                )}
                              </TableCell>
                              <TableCell className='py-3 text-center font-mono text-xs font-bold text-foreground'>
                                {emp.motorcycle_number || '—'}
                              </TableCell>
                              <TableCell className='py-3 text-center font-mono text-xs text-muted-foreground'>
                                {emp.application_id || '—'}
                              </TableCell>
                              <TableCell className='py-3 text-center'>
                                <Badge
                                  className={cn(
                                    'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                                    isWorking
                                      ? 'bg-[#e15200]/15 text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'
                                      : 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
                                  )}
                                >
                                  {isWorking ? 'يعمل الآن' : 'متاح'}
                                </Badge>
                              </TableCell>
                              <TableCell className='px-5 py-3 text-center'>
                                <Button
                                  type='button'
                                  size='sm'
                                  variant={isWorking ? 'outline' : 'default'}
                                  className={cn(
                                    'h-8 rounded-full px-3.5 text-xs font-bold',
                                    isWorking
                                      ? 'border-[#e15200]/40 text-[#e15200] hover:bg-[#e15200]/10 dark:text-[#ff8d4c]'
                                      : 'bg-[#212121] text-white hover:bg-[#e15200] dark:bg-[#f5f5f5] dark:text-[#141416] dark:hover:bg-[#e15200] dark:hover:text-white'
                                  )}
                                >
                                  {isWorking ? 'إدارة الشفت' : 'بدء الدوام'}
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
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
