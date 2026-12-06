'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { reportApi, employeeApi, workApi } from '@/lib/aams/services';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { useLocale } from '@/components/layout/locale-provider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TableSkeleton } from '@/components/aams/skeletons';
import { Icons } from '@/components/icons';
import { smartMatch } from '@/lib/aams/smart-search';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { Employee, PaginatedResponse, WorkSessionDetail } from '@/types/aams';
import {
  PAGE_SIZE,
  type ReviewFilter,
  downloadExcelFile,
  getErrorMessage,
  toRiyadhISO
} from '@/components/aams/reports-hub/reports-utils';
import { ReportsTable } from '@/components/aams/reports-hub/reports-table';
import { EditShiftSheet } from '@/components/aams/reports-hub/edit-shift-sheet';
import { DeleteShiftDialog } from '@/components/aams/reports-hub/delete-shift-dialog';
import { Clock, FileSpreadsheet, Fuel, Package, RotateCcw, Route } from 'lucide-react';

export default function ReportsPage() {
  const { dir } = useLocale();
  const queryClient = useQueryClient();
  const [searchQuery] = usePageSearch('ابحث باسم المندوب، الفرع، المعرّف، أو الملاحظات...');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('ALL');
  const [page, setPage] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);

  // Edit Side Sheet state
  const [editSession, setEditSession] = useState<WorkSessionDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkSessionDetail | null>(null);
  const [editStartKm, setEditStartKm] = useState('');
  const [editEndKm, setEditEndKm] = useState('');
  const [editOrdersCount, setEditOrdersCount] = useState('');
  const [editFuelCost, setEditFuelCost] = useState('');
  const [editEmployeeId, setEditEmployeeId] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');

  const { data: employeesData } = useOfflineQuery<PaginatedResponse<Employee>>({
    queryKey: ['all-employees-list'],
    queryFn: () => employeeApi.getAll({ limit: 500 }),
    cacheKey: 'employees_list'
  });

  const employees = useMemo(
    () =>
      (employeesData?.data ?? []).filter(
        (e) => (!e.job_role || e.job_role === 'DRIVER') && !isAbscondedOrResigned(e)
      ),
    [employeesData]
  );

  const { data, isLoading } = useOfflineQuery<{
    data: WorkSessionDetail[];
    total: number;
    page: number;
    limit: number;
  }>({
    queryKey: ['reports', startDate, endDate, page],
    queryFn: () =>
      reportApi.getReports({
        start_date: startDate,
        end_date: endDate,
        page,
        limit: PAGE_SIZE
      }),
    cacheKey: `reports_${page}_${startDate}_${endDate}`
  });

  const rawRows = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const rows = useMemo(() => {
    const q = searchQuery.trim();
    return rawRows.filter((row) => {
      if (reviewFilter === 'ACTIVE' && row.status !== 'ACTIVE') return false;
      if (reviewFilter === 'REVIEWED' && !row.is_reviewed) return false;
      if (reviewFilter === 'PENDING' && (row.is_reviewed || row.status === 'ACTIVE')) return false;
      if (q) {
        return smartMatch(q, [row.employee_name, row.branch_name, row.application_id, row.notes]);
      }
      return true;
    });
  }, [rawRows, reviewFilter, searchQuery]);

  const pageSummary = useMemo(() => {
    let orders = 0;
    let km = 0;
    let fuel = 0;
    let pending = 0;
    rows.forEach((r) => {
      orders += Number(r.orders_count || 0);
      km += Number(r.distance || 0);
      fuel += Number(r.fuel_cost || 0);
      if (!r.is_reviewed && r.status !== 'ACTIVE') pending++;
    });
    return { orders, km, fuel, pending };
  }, [rows]);

  const openEditModal = (session: WorkSessionDetail) => {
    setEditSession(session);
    setEditStartKm(String(session.start_km ?? ''));
    setEditEndKm(session.end_km && session.end_km > 0 ? String(session.end_km) : '');
    setEditOrdersCount(String(session.orders_count ?? 0));
    setEditFuelCost(String(session.fuel_cost ?? 0));
    setEditEmployeeId(session.employee_id);
    setEditStartTime(formatRiyadh(new Date(session.start_time), "yyyy-MM-dd'T'HH:mm"));
    setEditEndTime(
      session.end_time ? formatRiyadh(new Date(session.end_time), "yyyy-MM-dd'T'HH:mm") : ''
    );
  };

  const editMutation = useMutation({
    mutationFn: ({
      sessionId,
      payload
    }: {
      sessionId: string;
      payload: Parameters<typeof workApi.updateWorkSession>[1];
    }) => workApi.updateWorkSession(sessionId, payload),
    onSuccess: () => {
      clearOfflineMemoryCache();
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('تم تعديل الشفت بنجاح');
      setEditSession(null);
    },
    onError: (err) => toast.error(getErrorMessage(err, 'حدث خطأ أثناء تعديل الشفت'))
  });

  const reviewMutation = useMutation({
    mutationFn: (sessionId: string) =>
      workApi.reviewWorkSession(sessionId, { is_reviewed: true, review_notes: '' }),
    onSuccess: () => {
      clearOfflineMemoryCache();
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('تم اعتماد الشفت بنجاح');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'فشل في اعتماد الشفت'))
  });

  const deleteMutation = useMutation({
    mutationFn: (sessionId: string) => workApi.deleteWorkSession(sessionId),
    onSuccess: () => {
      clearOfflineMemoryCache();
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-report'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-month'] });
      queryClient.invalidateQueries({ queryKey: ['manual-entry-month-overview'] });
      queryClient.invalidateQueries({ queryKey: ['employee-orders-reports'] });
      queryClient.invalidateQueries({ queryKey: ['employees-working'] });
      toast.success('تم حذف الشفت بنجاح');
      setDeleteTarget(null);
      setEditSession(null);
    },
    onError: (err) => toast.error(getErrorMessage(err, 'فشل في حذف الشفت'))
  });

  const handleEditSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSession) return;

    const startKmVal = editStartKm ? parseFloat(toEnglishDigits(editStartKm)) : 0;
    const endKmVal = parseFloat(toEnglishDigits(editEndKm)) || 0;
    const effectiveStart = startKmVal > 0 ? startKmVal : editSession.start_km;

    if (endKmVal > 0 && endKmVal <= effectiveStart) {
      toast.error(`عداد النهاية يجب أن يكون أكبر من عداد البداية (${effectiveStart})`);
      return;
    }

    if (editStartTime && editEndTime) {
      const sTime = new Date(toRiyadhISO(editStartTime)!).getTime();
      const eTime = new Date(toRiyadhISO(editEndTime)!).getTime();
      if (eTime <= sTime) {
        toast.error('وقت النهاية يجب أن يكون بعد وقت البداية');
        return;
      }
    }

    editMutation.mutate({
      sessionId: editSession.id,
      payload: {
        employee_id:
          editEmployeeId && editEmployeeId !== editSession.employee_id ? editEmployeeId : undefined,
        start_km: startKmVal > 0 ? startKmVal : undefined,
        end_km: endKmVal,
        orders_count: parseInt(toEnglishDigits(editOrdersCount), 10) || 0,
        fuel_cost: parseFloat(toEnglishDigits(editFuelCost)) || 0,
        start_time: editStartTime ? toRiyadhISO(editStartTime) : undefined,
        end_time: editEndTime ? toRiyadhISO(editEndTime) : undefined
      }
    });
  };

  const downloadExcel = async () => {
    if (!rows.length) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }
    setIsDownloading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
      await downloadExcelFile(`/api/v1/reports/export?${params.toString()}`, 'كشف_الشفتات.xlsx');
      toast.success('تم تصدير ملف Excel بنجاح');
    } catch {
      toast.error('تعذر تصدير ملف Excel');
    } finally {
      setIsDownloading(false);
    }
  };

  const hasFilters = Boolean(startDate || endDate || reviewFilter !== 'ALL');

  const resetAllFilters = () => {
    setStartDate('');
    setEndDate('');
    setReviewFilter('ALL');
    setPage(1);
  };

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4' dir={dir}>
        {/* Single-Row Clean Header & Export */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>تقرير الورديات</h1>
            <Badge variant='secondary' className='rounded-full font-mono text-xs font-bold'>
              {total.toLocaleString('en-US')} سجل
            </Badge>
          </div>

          <Button
            type='button'
            onClick={() => void downloadExcel()}
            disabled={isDownloading}
            className='h-10 gap-1.5 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-4 text-xs font-extrabold text-white hover:opacity-95'
          >
            {isDownloading ? (
              <Icons.spinner className='size-4 animate-spin' />
            ) : (
              <FileSpreadsheet className='size-4' />
            )}
            <span>تصدير Excel</span>
          </Button>
        </div>

        {/* Single-Row Inline Filter Toolbar */}
        <div className='flex flex-wrap items-center gap-2 rounded-2xl border border-border/80 bg-card p-3'>
          <div className='flex items-center gap-1.5'>
            <span className='text-[11px] font-bold text-muted-foreground'>من</span>
            <input
              type='date'
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className='h-10 rounded-xl border border-input bg-background px-2.5 font-mono text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring md:text-xs'
            />
          </div>

          <div className='flex items-center gap-1.5'>
            <span className='text-[11px] font-bold text-muted-foreground'>إلى</span>
            <input
              type='date'
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className='h-10 rounded-xl border border-input bg-background px-2.5 font-mono text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring md:text-xs'
            />
          </div>

          <select
            aria-label='حالة الاعتماد'
            value={reviewFilter}
            onChange={(e) => setReviewFilter(e.target.value as ReviewFilter)}
            className='h-10 rounded-xl border border-input bg-background px-3 text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring md:text-xs'
          >
            <option value='ALL'>كل الحالات</option>
            <option value='PENDING'>بانتظار الاعتماد</option>
            <option value='REVIEWED'>معتمد</option>
            <option value='ACTIVE'>قائم الآن</option>
          </select>

          {hasFilters && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={resetAllFilters}
              className='h-10 gap-1 rounded-xl px-3 text-xs font-bold text-destructive hover:bg-destructive/10 hover:text-destructive'
            >
              <RotateCcw className='size-3.5' />
              <span>مسح</span>
            </Button>
          )}
        </div>

        {/* Compact Single-Line Summary Bar */}
        {rows.length > 0 && (
          <div className='flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-border/80 bg-card px-4 py-2.5 text-xs font-bold'>
            <span className='inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400'>
              <Package className='size-3.5' />
              الطلبات: <strong className='font-mono text-sm'>{pageSummary.orders}</strong>
            </span>
            <span className='inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-400'>
              <Route className='size-3.5' />
              المسافة: <strong className='font-mono text-sm'>
                {pageSummary.km.toFixed(1)}
              </strong> كم
            </span>
            <span className='inline-flex items-center gap-1.5 text-[#e15200] dark:text-[#ff8d4c]'>
              <Fuel className='size-3.5' />
              الوقود: <strong className='font-mono text-sm'>
                {pageSummary.fuel.toFixed(1)}
              </strong>{' '}
              ر.س
            </span>
            {pageSummary.pending > 0 && (
              <span className='inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400'>
                <Clock className='size-3.5' />
                بانتظار الاعتماد:{' '}
                <strong className='font-mono text-sm'>{pageSummary.pending}</strong>
              </span>
            )}
          </div>
        )}

        {/* Main Data Section */}
        {isLoading ? (
          <TableSkeleton rows={8} />
        ) : rows.length === 0 ? (
          <div className='flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card py-14 text-center'>
            <Icons.chartBar className='size-9 text-muted-foreground/45' />
            <p className='text-sm font-extrabold text-foreground'>لا توجد شفتات مطابقة</p>
            <p className='text-xs text-muted-foreground'>
              جرّب تغيير التاريخ أو مسح الفلاتر لعرض جميع الشفتات
            </p>
          </div>
        ) : (
          <ReportsTable
            rows={rows}
            page={page}
            totalPages={totalPages}
            isReviewPending={reviewMutation.isPending}
            onPageChange={setPage}
            onReview={(id) => reviewMutation.mutate(id)}
            onEdit={openEditModal}
            onDelete={setDeleteTarget}
          />
        )}
      </div>

      <EditShiftSheet
        editSession={editSession}
        onClose={() => setEditSession(null)}
        employees={employees}
        editEmployeeId={editEmployeeId}
        setEditEmployeeId={setEditEmployeeId}
        editStartKm={editStartKm}
        setEditStartKm={setEditStartKm}
        editEndKm={editEndKm}
        setEditEndKm={setEditEndKm}
        editOrdersCount={editOrdersCount}
        setEditOrdersCount={setEditOrdersCount}
        editFuelCost={editFuelCost}
        setEditFuelCost={setEditFuelCost}
        editStartTime={editStartTime}
        setEditStartTime={setEditStartTime}
        editEndTime={editEndTime}
        setEditEndTime={setEditEndTime}
        isSaving={editMutation.isPending}
        onRequestDelete={setDeleteTarget}
        onSubmit={handleEditSave}
      />

      <DeleteShiftDialog
        deleteTarget={deleteTarget}
        dir={dir}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirmDelete={(id) => deleteMutation.mutate(id)}
      />
    </PageContainer>
  );
}
