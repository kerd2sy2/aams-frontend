'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { reportApi, employeeApi, workApi } from '@/lib/aams/services';
import { useLocale } from '@/components/layout/locale-provider';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { consumeEmployeeOrdersIntent } from '@/components/aams/dashboard-link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TableSkeleton } from '@/components/aams/skeletons';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Clock, Fuel, Package, RefreshCw, Route, Target, Trophy } from 'lucide-react';
import type { Employee, PaginatedResponse, WorkSessionDetail } from '@/types/aams';
import {
  type ActivityFilter,
  type PeriodPreset,
  aggregateEmployeeOrders,
  computePeriodRange,
  formatDateInput,
  getAppVisual
} from '@/components/aams/employee-orders/employee-orders-utils';
import { EmployeeOrdersTable } from '@/components/aams/employee-orders/employee-orders-table';
import { EmployeeDetailsSheet } from '@/components/aams/employee-orders/employee-details-sheet';

export default function EmployeeTotalOrdersPage() {
  const { dir } = useLocale();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = usePageSearch(
    'ابحث باسم المندوب، رقم المفتاح، الفرع، أو التطبيق...'
  );

  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('month');
  const [todayStr, setTodayStr] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');

  const [selectedApp, setSelectedApp] = useState<string>('ALL');
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    const today = formatDateInput(now);
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    setTodayStr(today);
    setSelectedMonth(month);
    setCustomStartDate(today);
    setCustomEndDate(today);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const intent = consumeEmployeeOrdersIntent();
    const params = new URLSearchParams(window.location.search);
    const empId = intent?.employeeId || params.get('employeeId');
    const q = intent?.search || params.get('search');
    if (empId) setSelectedEmployeeId(empId);
    if (q) setSearchQuery(q);
  }, [setSearchQuery]);

  const { start_date, end_date, periodTarget, periodTargetLabel } = useMemo(
    () => computePeriodRange(periodPreset, selectedMonth, customStartDate, customEndDate, todayStr),
    [periodPreset, selectedMonth, customStartDate, customEndDate, todayStr]
  );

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
    enabled: Boolean(start_date && end_date),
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

  const aggregatedRows = useMemo(
    () => aggregateEmployeeOrders(employeesRes?.data ?? [], reportsRes?.data ?? [], periodTarget),
    [employeesRes, reportsRes, periodTarget]
  );

  const rows = useMemo(() => {
    const q = searchQuery.trim();
    return aggregatedRows.filter((row) => {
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

  const isLoading = loadingEmps || loadingReports || !todayStr;

  return (
    <PageContainer>
      <div className='flex flex-col gap-4' dir={dir}>
        {/* Single-Row Clean Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>
              ملخص طلبات المناديب
            </h1>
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
            <strong className='font-mono text-sm text-foreground'>
              {totals.fuel.toFixed(0)}
            </strong>{' '}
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
          <EmployeeOrdersTable
            rows={rows}
            periodTarget={periodTarget}
            totals={totals}
            onSelectEmployee={setSelectedEmployeeId}
          />
        )}
      </div>

      <EmployeeDetailsSheet
        selectedRow={selectedRow}
        periodTarget={periodTarget}
        isReviewPending={reviewMutation.isPending}
        onClose={() => setSelectedEmployeeId(null)}
        onReviewSession={(id) => reviewMutation.mutate(id)}
      />
    </PageContainer>
  );
}
