'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { reportApi, employeeApi, workApi } from '@/lib/aams/services';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { useLocale } from '@/components/layout/locale-provider';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { consumeEmployeeOrdersIntent } from '@/components/aams/dashboard-link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { TableSkeleton } from '@/components/aams/skeletons';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ar } from 'date-fns/locale';
import {
  CheckCircle2,
  Clock,
  Eye,
  Fuel,
  Package,
  RefreshCw,
  Route,
  Target,
  Trophy
} from 'lucide-react';
import type { Employee, PaginatedResponse, WorkSessionDetail } from '@/types/aams';

type PeriodPreset = 'today' | 'week' | 'month' | 'custom';
type ActivityFilter = 'all' | 'target_achieved' | 'with_orders' | 'has_pending' | 'zero_orders';

const DAILY_TARGET_ORDERS = 17;
const MONTHLY_TARGET_ORDERS = 460;

interface EmployeeOrdersRow {
  employee_id: string;
  employee_name: string;
  key_number: string;
  national_id: string;
  phone: string;
  personal_image: string;
  branch_name: string;
  application_type: string;
  application_id: string;
  job_role: string;
  approved_orders: number;
  pending_orders: number;
  total_orders: number;
  working_days_count: number;
  total_distance_km: number;
  total_fuel_cost: number;
  target_percent: number;
  work_status?: string;
  is_archived?: boolean;
  sessions: WorkSessionDetail[];
}

function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getAppVisual(appType?: string, appId?: string) {
  const raw = `${appType || ''} ${appId || ''}`.toLowerCase();
  if (raw.includes('keeta') || raw.includes('كيتا')) {
    return { key: 'KEETA', label: 'كيتا', logo: '/keeta.png' };
  }
  if (raw.includes('ninja') || raw.includes('نينجا')) {
    return { key: 'NINJA', label: 'نينجا', logo: '/ninja.png' };
  }
  if (raw.includes('hunger') || raw.includes('هنجر') || raw.includes('هنقر')) {
    return { key: 'HUNGER', label: 'هنقرستيشن', logo: '/hungerstation.png' };
  }
  if (raw.includes('toyou') || raw.includes('toyo') || raw.includes('تو يو')) {
    return { key: 'TOYOU', label: 'تو يو', logo: '/toyou.png' };
  }
  return { key: 'OTHER', label: appType?.trim() || 'عام', logo: '' };
}

export default function EmployeeTotalOrdersPage() {
  const { dir } = useLocale();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = usePageSearch(
    'ابحث باسم المندوب، رقم المفتاح، الفرع، أو التطبيق...'
  );

  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('month');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [customStartDate, setCustomStartDate] = useState<string>(() => formatDateInput(new Date()));
  const [customEndDate, setCustomEndDate] = useState<string>(() => formatDateInput(new Date()));

  const [selectedApp, setSelectedApp] = useState<string>('ALL');
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const intent = consumeEmployeeOrdersIntent();
    const params = new URLSearchParams(window.location.search);
    const empId = intent?.employeeId || params.get('employeeId');
    const q = intent?.search || params.get('search');
    if (empId) setSelectedEmployeeId(empId);
    if (q) setSearchQuery(q);
  }, [setSearchQuery]);

  // Compute date range + accurate dynamic target for the selected period
  const { start_date, end_date, periodTarget, periodTargetLabel } = useMemo(() => {
    const now = new Date();
    const todayStr = formatDateInput(now);

    if (periodPreset === 'today') {
      return {
        start_date: todayStr,
        end_date: todayStr,
        periodTarget: DAILY_TARGET_ORDERS,
        periodTargetLabel: `تارجت اليوم (${DAILY_TARGET_ORDERS} طلب)`
      };
    }

    if (periodPreset === 'week') {
      // Fixed monthly weeks: 1–7, 8–14, 15–21, 22–28, 29–end of month (never spills into previous month)
      const year = now.getFullYear();
      const monthIdx = now.getMonth();
      const dayOfMonth = now.getDate();
      const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
      const weekIndex = Math.floor((dayOfMonth - 1) / 7);
      const startDay = weekIndex * 7 + 1;
      const endDay = Math.min(daysInMonth, startDay + 6);
      const startD = new Date(year, monthIdx, startDay);
      const endD = new Date(year, monthIdx, endDay);
      const elapsedDaysInWeek = Math.max(1, dayOfMonth - startDay + 1);
      const target = Math.min(MONTHLY_TARGET_ORDERS, elapsedDaysInWeek * DAILY_TARGET_ORDERS);
      return {
        start_date: formatDateInput(startD),
        end_date: formatDateInput(endD),
        periodTarget: target,
        periodTargetLabel: `الأسبوع ${weekIndex + 1} (${startDay}–${endDay}) · التارجت ${target} طلب`
      };
    }

    if (periodPreset === 'custom') {
      const sStr = customStartDate || todayStr;
      const eStr = customEndDate || sStr;
      const sDt = new Date(sStr + 'T00:00:00');
      const eDt = new Date(eStr + 'T00:00:00');
      const diffDays = Math.max(
        1,
        Math.round(Math.abs(eDt.getTime() - sDt.getTime()) / (1000 * 60 * 60 * 24)) + 1
      );
      const target =
        diffDays >= 27
          ? MONTHLY_TARGET_ORDERS
          : Math.min(MONTHLY_TARGET_ORDERS, diffDays * DAILY_TARGET_ORDERS);
      return {
        start_date: sStr,
        end_date: eStr,
        periodTarget: target,
        periodTargetLabel:
          diffDays === 1
            ? `تارجت اليوم (${DAILY_TARGET_ORDERS} طلب)`
            : `تارجت ${diffDays} أيام (${target} طلب)`
      };
    }

    // Default: full month
    const [y, m] = selectedMonth.split('-').map(Number);
    const startStr = `${y}-${String(m).padStart(2, '0')}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const endStr = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return {
      start_date: startStr,
      end_date: endStr,
      periodTarget: MONTHLY_TARGET_ORDERS,
      periodTargetLabel: `تارجت الشهر (${MONTHLY_TARGET_ORDERS} طلب)`
    };
  }, [periodPreset, selectedMonth, customStartDate, customEndDate]);

  const { data: employeesRes, isLoading: loadingEmps } = useOfflineQuery<
    PaginatedResponse<Employee>
  >({
    queryKey: ['all-employees-for-orders-summary'],
    queryFn: () => employeeApi.getAll({ limit: 1000 }),
    cacheKey: 'all_employees_orders_summary'
  });

  const {
    data: reportsRes,
    isLoading: loadingReports,
    isFetching,
    refetch
  } = useOfflineQuery<{
    data: WorkSessionDetail[];
    total: number;
    page: number;
    limit: number;
  }>({
    queryKey: ['employee-orders-reports', start_date, end_date],
    queryFn: () =>
      reportApi.getReports({
        start_date,
        end_date,
        page: 1,
        limit: 5000
      }),
    cacheKey: `employee_orders_reports_${start_date}_${end_date}`
  });

  const reviewMutation = useMutation({
    mutationFn: (sessionId: string) =>
      workApi.reviewWorkSession(sessionId, { is_reviewed: true, review_notes: '' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-orders-reports'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('تم اعتماد الشفت بنجاح');
    },
    onError: () => toast.error('فشل اعتماد الشفت')
  });

  const aggregatedRows = useMemo<EmployeeOrdersRow[]>(() => {
    const employees = employeesRes?.data ?? [];
    const sessions = reportsRes?.data ?? [];
    const empWorkStatusMap = new Map<string, string>();
    const map = new Map<string, EmployeeOrdersRow>();
    const daysMap = new Map<string, Set<string>>();

    for (const emp of employees) {
      const ws = (emp as { work_status?: string }).work_status;
      if (emp.id && ws) empWorkStatusMap.set(emp.id, ws);
      map.set(emp.id, {
        employee_id: emp.id,
        employee_name: emp.name || 'مندوب',
        key_number: emp.key_number || '',
        national_id: emp.national_id || '',
        phone: emp.phone || '',
        personal_image: emp.personal_image || '',
        branch_name: emp.branch?.name || '',
        application_type: emp.application_type || '',
        application_id: emp.application_id || '',
        job_role: emp.job_role || 'DRIVER',
        work_status: ws,
        approved_orders: 0,
        pending_orders: 0,
        total_orders: 0,
        working_days_count: 0,
        total_distance_km: 0,
        total_fuel_cost: 0,
        target_percent: 0,
        sessions: []
      });
      daysMap.set(emp.id, new Set<string>());
    }

    for (const s of sessions) {
      const empId = s.employee_id || s.employee?.id;
      if (!empId) continue;
      const rawSession = s as WorkSessionDetail & {
        key_number?: string;
        national_id?: string;
        employee_phone?: string;
        employee_image?: string;
        employee_archived?: boolean;
      };
      let row = map.get(empId);
      if (!row) {
        row = {
          employee_id: empId,
          employee_name: s.employee_name || s.employee?.name || 'مندوب',
          key_number: rawSession.key_number || s.employee?.key_number || '',
          national_id: rawSession.national_id || s.employee?.national_id || '',
          phone: rawSession.employee_phone || s.employee?.phone || '',
          personal_image: rawSession.employee_image || s.employee?.personal_image || '',
          branch_name: s.branch_name || '',
          application_type: s.application_type || '',
          application_id: s.application_id || '',
          job_role: 'DRIVER',
          work_status: empWorkStatusMap.get(empId),
          approved_orders: 0,
          pending_orders: 0,
          total_orders: 0,
          working_days_count: 0,
          total_distance_km: 0,
          total_fuel_cost: 0,
          target_percent: 0,
          is_archived: rawSession.employee_archived ?? true,
          sessions: []
        };
        map.set(empId, row);
        daysMap.set(empId, new Set<string>());
      }

      const orders = Number(s.orders_count || 0);
      row.total_orders += orders;
      if (s.is_reviewed) row.approved_orders += orders;
      else if (s.status !== 'ACTIVE') row.pending_orders += orders;

      row.total_distance_km += Number(s.distance || 0);
      row.total_fuel_cost += Number(s.fuel_cost || 0);
      if (s.start_time) daysMap.get(empId)?.add(String(s.start_time).slice(0, 10));
      row.sessions.push(s);
    }

    const result: EmployeeOrdersRow[] = [];
    map.forEach((row, empId) => {
      const hasRecordedData =
        row.sessions.length > 0 ||
        row.total_orders > 0 ||
        row.total_distance_km > 0 ||
        row.total_fuel_cost > 0;
      if (isAbscondedOrResigned({ work_status: row.work_status }) && !hasRecordedData) {
        return;
      }
      row.working_days_count = daysMap.get(empId)?.size || 0;
      row.target_percent =
        periodTarget > 0 ? Math.min(100, Math.round((row.total_orders / periodTarget) * 100)) : 0;
      row.sessions.sort(
        (a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
      );
      result.push(row);
    });

    return result.sort((a, b) => b.total_orders - a.total_orders);
  }, [employeesRes, reportsRes, periodTarget]);

  const rows = useMemo(() => {
    const q = searchQuery.trim();
    return aggregatedRows.filter((row) => {
      // Hide non-drivers unless searching or they actually have orders
      const role = String(row.job_role || '').toUpperCase();
      if (!q && role && role !== 'DRIVER' && row.total_orders === 0) return false;

      if (selectedApp !== 'ALL') {
        const vis = getAppVisual(row.application_type, row.application_id);
        if (vis.key !== selectedApp) return false;
      }

      if (activityFilter === 'target_achieved' && row.total_orders < periodTarget) return false;
      if (activityFilter === 'with_orders' && row.total_orders <= 0) return false;
      if (activityFilter === 'has_pending' && row.pending_orders <= 0) return false;
      if (activityFilter === 'zero_orders' && row.total_orders > 0) return false;

      if (q) {
        const vis = getAppVisual(row.application_type, row.application_id);
        return smartMatch(q, [
          row.employee_name,
          row.key_number,
          row.national_id,
          row.branch_name,
          vis.label
        ]);
      }
      return true;
    });
  }, [aggregatedRows, searchQuery, selectedApp, activityFilter, periodTarget]);

  const totals = useMemo(() => {
    let orders = 0;
    let pending = 0;
    let achieved = 0;
    let km = 0;
    let fuel = 0;
    rows.forEach((r) => {
      orders += r.total_orders;
      pending += r.pending_orders;
      if (r.total_orders >= periodTarget) achieved++;
      km += r.total_distance_km;
      fuel += r.total_fuel_cost;
    });
    return { orders, pending, achieved, km, fuel };
  }, [rows, periodTarget]);

  const selectedRow = useMemo(
    () => aggregatedRows.find((r) => r.employee_id === selectedEmployeeId) || null,
    [aggregatedRows, selectedEmployeeId]
  );

  const isLoading = loadingEmps || loadingReports;

  return (
    <PageContainer>
      <div className='flex flex-col gap-4' dir={dir}>
        {/* Single-Row Clean Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>ملخص طلبات المناديب</h1>
            <Badge className='gap-1 rounded-full bg-[#e15200]/15 px-3 py-1 text-xs font-extrabold text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'>
              <Target className='size-3.5' />
              <span>{periodTargetLabel}</span>
            </Badge>
          </div>

          <Button
            type='button'
            variant='outline'
            size='icon'
            onClick={() => void refetch()}
            disabled={isFetching}
            className='size-10 rounded-xl'
            aria-label='تحديث'
          >
            <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />
          </Button>
        </div>

        {/* Single-Row Period + Filters Toolbar */}
        <div className='flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border/80 bg-card p-3'>
          <div className='flex flex-wrap items-center gap-1.5'>
            {(
              [
                { key: 'today', label: 'اليوم' },
                { key: 'week', label: 'الأسبوع' },
                { key: 'month', label: 'الشهر' },
                { key: 'custom', label: 'فترة مخصصة' }
              ] as const
            ).map((p) => {
              const active = periodPreset === p.key;
              return (
                <button
                  key={p.key}
                  type='button'
                  onClick={() => setPeriodPreset(p.key)}
                  className={cn(
                    'min-h-9 cursor-pointer rounded-full border px-3.5 py-1 text-xs font-extrabold transition-all',
                    active
                      ? 'border-[#e15200] bg-[#e15200] text-white'
                      : 'border-border bg-muted/40 text-foreground hover:bg-muted'
                  )}
                >
                  {p.label}
                </button>
              );
            })}

            {periodPreset === 'month' && (
              <input
                type='month'
                value={selectedMonth}
                onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                className='h-9 rounded-xl border border-input bg-background px-2.5 font-mono text-base font-bold text-foreground md:text-xs'
              />
            )}

            {periodPreset === 'custom' && (
              <div className='flex flex-wrap items-center gap-1.5'>
                <input
                  type='date'
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className='h-9 rounded-xl border border-input bg-background px-2 font-mono text-base font-bold text-foreground md:text-xs'
                />
                <span className='text-xs text-muted-foreground'>←</span>
                <input
                  type='date'
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className='h-9 rounded-xl border border-input bg-background px-2 font-mono text-base font-bold text-foreground md:text-xs'
                />
              </div>
            )}
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <select
              aria-label='التطبيق'
              value={selectedApp}
              onChange={(e) => setSelectedApp(e.target.value)}
              className='h-9 rounded-xl border border-input bg-background px-3 text-base font-bold text-foreground md:text-xs'
            >
              <option value='ALL'>كل التطبيقات</option>
              <option value='KEETA'>كيتا</option>
              <option value='NINJA'>نينجا</option>
              <option value='HUNGER'>هنقرستيشن</option>
              <option value='TOYOU'>تو يو</option>
            </select>

            <select
              aria-label='الفلتر'
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value as ActivityFilter)}
              className='h-9 rounded-xl border border-input bg-background px-3 text-base font-bold text-foreground md:text-xs'
            >
              <option value='all'>الكل ({rows.length})</option>
              <option value='target_achieved'>حقق التارجت</option>
              <option value='with_orders'>لديه طلبات</option>
              <option value='has_pending'>بانتظار اعتماد</option>
              <option value='zero_orders'>بدون طلبات (0)</option>
            </select>
          </div>
        </div>

        {/* Compact Single-Line Summary Strip */}
        <div className='flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-border/80 bg-card px-4 py-2.5 text-xs font-bold'>
          <span className='inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400'>
            <Package className='size-4' />
            إجمالي الطلبات:{' '}
            <strong className='font-mono text-sm'>{totals.orders.toLocaleString('en-US')}</strong>
          </span>
          <span className='inline-flex items-center gap-1.5 text-[#e15200] dark:text-[#ff8d4c]'>
            <Trophy className='size-4' />
            حققوا التارجت: <strong className='font-mono text-sm'>{totals.achieved}</strong>
          </span>
          {totals.pending > 0 && (
            <span className='inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400'>
              <Clock className='size-4' />
              بانتظار الاعتماد: <strong className='font-mono text-sm'>{totals.pending}</strong>
            </span>
          )}
          <span className='inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-400'>
            <Route className='size-4' />
            المسافة: <strong className='font-mono text-sm'>{totals.km.toFixed(0)}</strong> كم
          </span>
          <span className='inline-flex items-center gap-1.5 text-muted-foreground'>
            <Fuel className='size-4' />
            الوقود:{' '}
            <strong className='font-mono text-sm text-foreground'>{totals.fuel.toFixed(0)}</strong>{' '}
            ر.س
          </span>
        </div>

        {/* Clean Uncluttered Table (Desktop) + Cards (Mobile) */}
        {isLoading ? (
          <TableSkeleton rows={8} />
        ) : rows.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card py-14 text-center'>
            <Package className='size-8 text-muted-foreground/50' />
            <p className='text-sm font-bold text-muted-foreground'>لا توجد بيانات مطابقة للفلتر</p>
          </div>
        ) : (
          <>
            {/* Desktop Table — ONLY 6 clean columns */}
            <div className='hidden overflow-x-auto rounded-2xl border border-border/80 bg-card md:block'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/40 hover:bg-muted/40'>
                    <TableHead className='w-[50px] text-center font-mono text-xs'>#</TableHead>
                    <TableHead className='text-xs font-bold'>المندوب</TableHead>
                    <TableHead className='text-center text-xs font-bold'>الطلبات</TableHead>
                    <TableHead className='min-w-[200px] text-xs font-bold'>
                      التارجت ({periodTarget})
                    </TableHead>
                    <TableHead className='text-center text-xs font-bold'>المسافة والوقود</TableHead>
                    <TableHead className='w-[90px] text-end text-xs font-bold'>تفاصيل</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, idx) => {
                    const vis = getAppVisual(row.application_type, row.application_id);
                    const achieved = row.total_orders >= periodTarget;
                    const remaining = Math.max(0, periodTarget - row.total_orders);
                    return (
                      <TableRow
                        key={row.employee_id}
                        className='cursor-pointer transition-colors hover:bg-muted/35'
                        onClick={() => setSelectedEmployeeId(row.employee_id)}
                      >
                        <TableCell className='text-center'>
                          <span
                            className={cn(
                              'inline-flex size-7 items-center justify-center rounded-full font-mono text-xs font-black',
                              idx === 0 && row.total_orders > 0
                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                : idx === 1 && row.total_orders > 0
                                  ? 'bg-slate-400/20 text-slate-700 dark:text-slate-300'
                                  : idx === 2 && row.total_orders > 0
                                    ? 'bg-orange-500/20 text-orange-700 dark:text-orange-300'
                                    : 'text-muted-foreground'
                            )}
                          >
                            {idx + 1}
                          </span>
                        </TableCell>

                        <TableCell>
                          <div className='flex items-center gap-2.5'>
                            <Avatar className='size-9 shrink-0 border border-border'>
                              {row.personal_image ? (
                                <AvatarImage src={row.personal_image} alt={row.employee_name} />
                              ) : null}
                              <AvatarFallback className='bg-muted text-xs font-extrabold'>
                                {row.employee_name.slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <div className='min-w-0'>
                              <div className='flex items-center gap-1.5'>
                                <p className='truncate text-sm font-extrabold text-foreground'>
                                  {row.employee_name}
                                </p>
                                {row.key_number && (
                                  <span className='rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground'>
                                    #{row.key_number}
                                  </span>
                                )}
                                {row.is_archived && (
                                  <span className='rounded-md border border-amber-300/70 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'>
                                    مؤرشف
                                  </span>
                                )}
                              </div>
                              <div className='mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                                {vis.logo && (
                                  <img
                                    src={vis.logo}
                                    alt={vis.label}
                                    className='size-3.5 rounded-sm bg-white object-contain'
                                  />
                                )}
                                <span className='font-semibold'>{vis.label}</span>
                                {row.branch_name && (
                                  <>
                                    <span>·</span>
                                    <span>{row.branch_name}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className='text-center'>
                          <div className='flex flex-col items-center gap-0.5'>
                            <span
                              className={cn(
                                'inline-flex min-w-[48px] items-center justify-center rounded-full px-2.5 py-0.5 font-mono text-sm font-black',
                                achieved
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : row.total_orders > 0
                                    ? 'bg-muted text-foreground'
                                    : 'bg-red-500/10 text-red-600 dark:text-red-400'
                              )}
                            >
                              {row.total_orders}
                            </span>
                            {row.pending_orders > 0 && (
                              <span className='font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400'>
                                +{row.pending_orders} معلق
                              </span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className='flex flex-col gap-1.5'>
                            <div className='flex items-center justify-between text-[11px] font-bold'>
                              <span
                                className={
                                  achieved
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-muted-foreground'
                                }
                              >
                                {achieved ? 'حقق التارجت ✓' : `متبقي ${remaining}`}
                              </span>
                              <span className='font-mono text-foreground'>
                                {row.target_percent}%
                              </span>
                            </div>
                            <div className='h-2 w-full overflow-hidden rounded-full bg-muted'>
                              <div
                                className={cn(
                                  'h-full rounded-full transition-all',
                                  achieved
                                    ? 'bg-emerald-500'
                                    : row.target_percent >= 60
                                      ? 'bg-[#e15200]'
                                      : 'bg-amber-500'
                                )}
                                style={{ width: `${row.target_percent}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className='text-center'>
                          <div className='font-mono text-xs font-bold text-foreground'>
                            {row.total_distance_km.toFixed(0)} كم · {row.total_fuel_cost.toFixed(0)}{' '}
                            ر.س
                          </div>
                          <div className='text-[10px] text-muted-foreground'>
                            {row.working_days_count} {row.working_days_count === 1 ? 'يوم' : 'أيام'}{' '}
                            عمل
                          </div>
                        </TableCell>

                        <TableCell className='text-end'>
                          <Button
                            type='button'
                            variant='ghost'
                            size='sm'
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEmployeeId(row.employee_id);
                            }}
                            className='h-8 gap-1 rounded-lg px-2.5 text-xs font-bold'
                          >
                            <Eye className='size-3.5' />
                            <span>عرض</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                <TableFooter>
                  <TableRow className='bg-muted/50 font-extrabold'>
                    <TableCell colSpan={2} className='text-xs'>
                      الإجمالي ({rows.length} مندوب)
                    </TableCell>
                    <TableCell className='text-center font-mono text-sm text-emerald-600 dark:text-emerald-400'>
                      {totals.orders.toLocaleString('en-US')}
                    </TableCell>
                    <TableCell className='text-xs text-muted-foreground'>
                      حقق التارجت: <strong className='text-foreground'>{totals.achieved}</strong>
                    </TableCell>
                    <TableCell className='text-center font-mono text-xs'>
                      {totals.km.toFixed(0)} كم · {totals.fuel.toFixed(0)} ر.س
                    </TableCell>
                    <TableCell />
                  </TableRow>
                </TableFooter>
              </Table>
            </div>

            {/* Mobile Card View (< md) */}
            <div className='flex flex-col gap-2.5 md:hidden'>
              {rows.map((row, idx) => {
                const achieved = row.total_orders >= periodTarget;
                const remaining = Math.max(0, periodTarget - row.total_orders);
                return (
                  <button
                    key={`m-${row.employee_id}`}
                    type='button'
                    onClick={() => setSelectedEmployeeId(row.employee_id)}
                    className='flex w-full cursor-pointer flex-col gap-2.5 rounded-2xl border border-border/80 bg-card p-3.5 text-start'
                  >
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex min-w-0 items-center gap-2.5'>
                        <span className='inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-black'>
                          {idx + 1}
                        </span>
                        <div className='min-w-0'>
                          <p className='truncate text-sm font-extrabold text-foreground'>
                            {row.employee_name}
                          </p>
                          <p className='text-[11px] text-muted-foreground'>
                            {row.working_days_count} أيام · {row.total_distance_km.toFixed(0)} كم
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-3 py-1 font-mono text-sm font-black',
                          achieved
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-muted text-foreground'
                        )}
                      >
                        {row.total_orders} / {periodTarget}
                      </span>
                    </div>

                    <div className='h-2 w-full overflow-hidden rounded-full bg-muted'>
                      <div
                        className={cn(
                          'h-full rounded-full',
                          achieved ? 'bg-emerald-500' : 'bg-[#e15200]'
                        )}
                        style={{ width: `${row.target_percent}%` }}
                      />
                    </div>

                    <div className='flex items-center justify-between text-[11px] font-bold text-muted-foreground'>
                      <span>{achieved ? 'حقق التارجت ✓' : `متبقي ${remaining} طلب`}</span>
                      <span className='font-mono'>{row.target_percent}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Delegate Details Side Sheet (Slides from Left) */}
      <Sheet
        open={Boolean(selectedRow)}
        onOpenChange={(open) => {
          if (!open) setSelectedEmployeeId(null);
        }}
      >
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex h-full flex-col gap-4 overflow-y-auto p-5 sm:max-w-md'
        >
          <SheetHeader className='p-0'>
            <SheetTitle className='text-base font-extrabold'>
              {selectedRow?.employee_name}
            </SheetTitle>
          </SheetHeader>

          {selectedRow && (
            <div className='flex flex-col gap-4'>
              <div className='grid grid-cols-3 gap-2 rounded-2xl border border-border bg-muted/35 p-3 text-center'>
                <div>
                  <span className='block text-[10px] font-bold text-muted-foreground'>الطلبات</span>
                  <span className='font-mono text-lg font-black text-emerald-600 dark:text-emerald-400'>
                    {selectedRow.total_orders}
                  </span>
                </div>
                <div>
                  <span className='block text-[10px] font-bold text-muted-foreground'>
                    التارجت
                  </span>
                  <span className='font-mono text-lg font-black text-[#e15200]'>
                    {periodTarget}
                  </span>
                </div>
                <div>
                  <span className='block text-[10px] font-bold text-muted-foreground'>المسافة</span>
                  <span className='font-mono text-lg font-black text-foreground'>
                    {selectedRow.total_distance_km.toFixed(0)}
                  </span>
                </div>
              </div>

              <div className='flex flex-col gap-2'>
                <h4 className='text-xs font-extrabold text-muted-foreground'>
                  الشفتات المسجلة ({selectedRow.sessions.length})
                </h4>
                {selectedRow.sessions.length === 0 ? (
                  <p className='rounded-xl border border-dashed py-8 text-center text-xs text-muted-foreground'>
                    لا توجد شفتات في هذه الفترة
                  </p>
                ) : (
                  selectedRow.sessions.map((s) => (
                    <div
                      key={s.id}
                      className='flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3'
                    >
                      <div className='min-w-0'>
                        <p className='font-mono text-xs font-bold text-foreground'>
                          {formatRiyadh(new Date(s.start_time), 'yyyy-MM-dd · hh:mm a', {
                            locale: ar
                          })}
                        </p>
                        <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                          {Number(s.distance || 0).toFixed(1)} كم ·{' '}
                          {Number(s.fuel_cost || 0).toFixed(1)} ر.س
                        </p>
                      </div>
                      <div className='flex shrink-0 items-center gap-2'>
                        <span className='rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-black text-emerald-700 dark:text-emerald-300'>
                          {s.orders_count ?? 0} طلب
                        </span>
                        {!s.is_reviewed && s.status !== 'ACTIVE' && (
                          <Button
                            type='button'
                            size='sm'
                            onClick={() => reviewMutation.mutate(s.id)}
                            disabled={reviewMutation.isPending}
                            className='h-8 gap-1 rounded-lg bg-emerald-600 px-2 text-[11px] font-bold text-white hover:bg-emerald-700'
                          >
                            <CheckCircle2 className='size-3.5' />
                            <span>اعتماد</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </PageContainer>
  );
}
