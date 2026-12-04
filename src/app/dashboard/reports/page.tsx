'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { reportApi, employeeApi, workApi } from '@/lib/aams/services';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { ar } from 'date-fns/locale';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { useLocale } from '@/components/layout/locale-provider';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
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
import { TableSkeleton } from '@/components/aams/skeletons';
import { Icons } from '@/components/icons';
import { smartMatch } from '@/lib/aams/smart-search';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { Employee, PaginatedResponse, WorkSessionDetail } from '@/types/aams';
import {
  Building2,
  CheckCircle2,
  Clock,
  Edit2,
  FileSpreadsheet,
  Fuel,
  Package,
  RotateCcw,
  Route,
  Trash2
} from 'lucide-react';

const PAGE_SIZE = 20;

type ReviewFilter = 'ALL' | 'PENDING' | 'REVIEWED' | 'ACTIVE';

function getWorkingDuration(row: WorkSessionDetail): string {
  if (row.working_duration && row.working_duration.trim() && row.working_duration !== '—') {
    return row.working_duration;
  }
  if (!row.start_time) return '—';
  const start = new Date(row.start_time);
  if (isNaN(start.getTime())) return '—';
  if (!row.end_time || row.status === 'ACTIVE') return 'قائم الآن';

  const end = new Date(row.end_time);
  if (isNaN(end.getTime())) return '—';
  const diffMs = end.getTime() - start.getTime();
  if (diffMs <= 0) return '0 د';

  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours} س ${minutes} د`;
  if (hours > 0) return `${hours} س`;
  return `${minutes} د`;
}

function getErrorMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: { error?: string; message?: string }; status?: number };
    message?: string;
  };
  return (
    e?.response?.data?.error ||
    e?.response?.data?.message ||
    (e?.response?.status ? `خطأ في الخادم (${e.response.status})` : '') ||
    e?.message ||
    fallback
  );
}

async function downloadExcelFile(url: string, filename: string): Promise<void> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });
  if (!res.ok) throw new Error('فشل التحميل');
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(objectUrl);
}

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
        return smartMatch(q, [
          row.employee_name,
          row.branch_name,
          row.application_id,
          row.notes
        ]);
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

  const toRiyadhISO = (localDatetimeStr: string): string | undefined => {
    if (!localDatetimeStr) return undefined;
    if (localDatetimeStr.includes('Z') || localDatetimeStr.includes('+')) {
      return new Date(localDatetimeStr).toISOString();
    }
    const withSec = localDatetimeStr.length === 16 ? `${localDatetimeStr}:00` : localDatetimeStr;
    return new Date(`${withSec}+03:00`).toISOString();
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
          editEmployeeId && editEmployeeId !== editSession.employee_id
            ? editEmployeeId
            : undefined,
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
              المسافة: <strong className='font-mono text-sm'>{pageSummary.km.toFixed(1)}</strong> كم
            </span>
            <span className='inline-flex items-center gap-1.5 text-[#e15200] dark:text-[#ff8d4c]'>
              <Fuel className='size-3.5' />
              الوقود: <strong className='font-mono text-sm'>{pageSummary.fuel.toFixed(1)}</strong>{' '}
              ر.س
            </span>
            {pageSummary.pending > 0 && (
              <span className='inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400'>
                <Clock className='size-3.5' />
                بانتظار الاعتماد: <strong className='font-mono text-sm'>{pageSummary.pending}</strong>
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
          <>
            {/* Desktop Clean Table */}
            <div className='hidden flex-1 overflow-x-auto rounded-2xl border border-border/80 bg-card md:block'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/40 hover:bg-muted/40'>
                    <TableHead className='text-xs font-bold'>المندوب</TableHead>
                    <TableHead className='text-xs font-bold'>الوقت والمدة</TableHead>
                    <TableHead className='text-center text-xs font-bold'>العداد والمسافة</TableHead>
                    <TableHead className='text-center text-xs font-bold'>الطلبات</TableHead>
                    <TableHead className='text-center text-xs font-bold'>الوقود</TableHead>
                    <TableHead className='text-center text-xs font-bold'>الحالة</TableHead>
                    <TableHead className='text-end text-xs font-bold'>إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const isPending = !row.is_reviewed && row.status !== 'ACTIVE';
                    return (
                      <TableRow
                        key={row.id}
                        className={cn(
                          'transition-colors hover:bg-muted/30',
                          isPending && 'bg-amber-500/[0.04]'
                        )}
                      >
                        <TableCell>
                          <div className='flex items-center gap-2.5'>
                            <Avatar className='size-9 shrink-0 border border-border'>
                              <AvatarFallback className='bg-muted text-xs font-extrabold text-foreground'>
                                {(row.employee_name || 'م').slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <div className='min-w-0'>
                              <p className='truncate text-sm font-extrabold text-foreground'>
                                {row.employee_name}
                              </p>
                              <div className='mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground'>
                                {row.branch_name && (
                                  <span className='inline-flex items-center gap-0.5'>
                                    <Building2 className='size-3' />
                                    {row.branch_name}
                                  </span>
                                )}
                                {row.application_id && (
                                  <span className='font-mono'>· {row.application_id}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className='font-mono text-xs font-bold text-foreground'>
                            {formatRiyadh(new Date(row.start_time), 'yyyy-MM-dd')}
                          </div>
                          <div className='mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                            <span className='font-mono'>
                              {formatRiyadh(new Date(row.start_time), 'hh:mm a', { locale: ar })}
                            </span>
                            <span>←</span>
                            <span className='font-mono'>
                              {row.end_time
                                ? formatRiyadh(new Date(row.end_time), 'hh:mm a', { locale: ar })
                                : 'قائم'}
                            </span>
                            <Badge variant='secondary' className='rounded-full px-1.5 py-0 text-[10px] font-bold'>
                              {getWorkingDuration(row)}
                            </Badge>
                          </div>
                        </TableCell>

                        <TableCell className='text-center'>
                          <div className='font-mono text-sm font-black text-sky-600 dark:text-sky-400'>
                            {Number(row.distance || 0).toFixed(1)} كم
                          </div>
                          <div className='font-mono text-[10px] text-muted-foreground'>
                            {row.start_km} ← {row.end_km || '—'}
                          </div>
                        </TableCell>

                        <TableCell className='text-center'>
                          <span className='inline-flex min-w-[44px] items-center justify-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-sm font-black text-emerald-700 dark:text-emerald-300'>
                            {row.orders_count ?? 0}
                          </span>
                        </TableCell>

                        <TableCell className='text-center font-mono text-sm font-bold text-foreground'>
                          {Number(row.fuel_cost || 0).toFixed(1)}{' '}
                          <span className='text-[10px] text-muted-foreground'>ر.س</span>
                        </TableCell>

                        <TableCell className='text-center'>
                          {row.status === 'ACTIVE' ? (
                            <Badge className='rounded-full bg-[#e15200]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'>
                              قائم الآن
                            </Badge>
                          ) : row.is_reviewed ? (
                            <Badge className='rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'>
                              معتمد
                            </Badge>
                          ) : (
                            <Badge className='rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 hover:bg-amber-500/15 dark:text-amber-300'>
                              بانتظار الاعتماد
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className='text-end'>
                          <div className='inline-flex items-center justify-end gap-1.5'>
                            {isPending && (
                              <Button
                                type='button'
                                size='sm'
                                disabled={reviewMutation.isPending}
                                onClick={() => reviewMutation.mutate(row.id)}
                                className='h-8 gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700'
                              >
                                <CheckCircle2 className='size-3.5' />
                                <span>اعتماد</span>
                              </Button>
                            )}
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              onClick={() => openEditModal(row)}
                              className='h-8 gap-1 rounded-lg px-2.5 text-xs font-bold'
                            >
                              <Edit2 className='size-3.5' />
                              <span>تعديل</span>
                            </Button>
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              onClick={() => setDeleteTarget(row)}
                              title='حذف الشفت'
                              className='h-8 rounded-lg border-rose-200 px-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40'
                            >
                              <Trash2 className='size-3.5' />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View (< md) */}
            <div className='flex flex-col gap-2.5 md:hidden'>
              {rows.map((row) => {
                const isPending = !row.is_reviewed && row.status !== 'ACTIVE';
                return (
                  <div
                    key={`m-${row.id}`}
                    className={cn(
                      'flex flex-col gap-3 rounded-2xl border bg-card p-3.5',
                      isPending ? 'border-amber-500/45' : 'border-border/80'
                    )}
                  >
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-extrabold text-foreground'>
                          {row.employee_name}
                        </p>
                        <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                          {formatRiyadh(new Date(row.start_time), 'yyyy-MM-dd · hh:mm a', {
                            locale: ar
                          })}
                        </p>
                      </div>
                      {row.status === 'ACTIVE' ? (
                        <Badge className='rounded-full bg-[#e15200]/15 text-[11px] font-bold text-[#e15200]'>
                          قائم الآن
                        </Badge>
                      ) : row.is_reviewed ? (
                        <Badge className='rounded-full bg-emerald-500/15 text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                          معتمد
                        </Badge>
                      ) : (
                        <Badge className='rounded-full bg-amber-500/15 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                          بانتظار الاعتماد
                        </Badge>
                      )}
                    </div>

                    <div className='grid grid-cols-3 gap-2 rounded-xl bg-muted/40 px-3 py-2 text-center text-xs'>
                      <div>
                        <span className='block text-[10px] text-muted-foreground'>الطلبات</span>
                        <span className='font-mono text-sm font-black text-emerald-600 dark:text-emerald-400'>
                          {row.orders_count ?? 0}
                        </span>
                      </div>
                      <div>
                        <span className='block text-[10px] text-muted-foreground'>المسافة</span>
                        <span className='font-mono font-bold text-foreground'>
                          {Number(row.distance || 0).toFixed(1)} كم
                        </span>
                      </div>
                      <div>
                        <span className='block text-[10px] text-muted-foreground'>الوقود</span>
                        <span className='font-mono font-bold text-foreground'>
                          {Number(row.fuel_cost || 0).toFixed(1)} ر.س
                        </span>
                      </div>
                    </div>

                    <div className='flex items-center gap-2'>
                      {isPending && (
                        <Button
                          type='button'
                          disabled={reviewMutation.isPending}
                          onClick={() => reviewMutation.mutate(row.id)}
                          className='h-11 flex-1 gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700'
                        >
                          <CheckCircle2 className='size-4' />
                          <span>اعتماد الشفت</span>
                        </Button>
                      )}
                      <Button
                        type='button'
                        variant='outline'
                        onClick={() => openEditModal(row)}
                        className='h-11 flex-1 gap-1.5 rounded-xl text-xs font-bold'
                      >
                        <Edit2 className='size-4' />
                        <span>تعديل</span>
                      </Button>
                      <Button
                        type='button'
                        variant='outline'
                        onClick={() => setDeleteTarget(row)}
                        title='حذف الشفت'
                        className='h-11 rounded-xl border-rose-200 px-3.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40'
                      >
                        <Trash2 className='size-4' />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Clean Pagination Bar */}
            {totalPages > 1 && (
              <div className='flex items-center justify-between rounded-2xl border border-border/80 bg-card px-4 py-2.5 text-xs font-bold'>
                <span className='text-muted-foreground'>
                  صفحة <strong className='font-mono text-foreground'>{page}</strong> من{' '}
                  <strong className='font-mono text-foreground'>{totalPages}</strong>
                </span>
                <div className='flex items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className='h-9 rounded-xl px-3 font-bold'
                  >
                    السابق
                  </Button>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className='h-9 rounded-xl px-3 font-bold'
                  >
                    التالي
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Edit Shift Side Sheet (Slides from Left) */}
      <Sheet
        open={Boolean(editSession)}
        onOpenChange={(open) => {
          if (!open) setEditSession(null);
        }}
      >
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex h-full flex-col gap-4 overflow-y-auto p-5 sm:max-w-md'
        >
          <SheetHeader className='p-0'>
            <SheetTitle className='text-base font-extrabold'>
              تعديل بيانات الشفت — {editSession?.employee_name}
            </SheetTitle>
          </SheetHeader>

          <form onSubmit={handleEditSave} className='flex flex-col gap-4'>
            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>المندوب</label>
              <select
                value={editEmployeeId}
                onChange={(e) => setEditEmployeeId(e.target.value)}
                className='h-11 rounded-xl border border-input bg-background px-3 text-base font-bold text-foreground md:text-sm'
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.key_number ? `#${emp.key_number} — ` : ''}
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div className='flex flex-col gap-1.5'>
                <label className='text-xs font-bold text-foreground'>عداد البداية</label>
                <Input
                  type='text'
                  inputMode='decimal'
                  value={editStartKm}
                  onChange={(e) => setEditStartKm(toEnglishDigits(e.target.value))}
                  className='h-11 rounded-xl font-mono text-base font-bold md:text-sm'
                />
              </div>
              <div className='flex flex-col gap-1.5'>
                <label className='text-xs font-bold text-foreground'>عداد النهاية</label>
                <Input
                  type='text'
                  inputMode='decimal'
                  value={editEndKm}
                  onChange={(e) => setEditEndKm(toEnglishDigits(e.target.value))}
                  className='h-11 rounded-xl font-mono text-base font-bold md:text-sm'
                />
              </div>
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div className='flex flex-col gap-1.5'>
                <label className='text-xs font-bold text-foreground'>عدد الطلبات</label>
                <Input
                  type='text'
                  inputMode='numeric'
                  value={editOrdersCount}
                  onChange={(e) => setEditOrdersCount(toEnglishDigits(e.target.value))}
                  className='h-11 rounded-xl font-mono text-base font-bold md:text-sm'
                />
              </div>
              <div className='flex flex-col gap-1.5'>
                <label className='text-xs font-bold text-foreground'>الوقود (ر.س)</label>
                <Input
                  type='text'
                  inputMode='decimal'
                  value={editFuelCost}
                  onChange={(e) => setEditFuelCost(toEnglishDigits(e.target.value))}
                  className='h-11 rounded-xl font-mono text-base font-bold md:text-sm'
                />
              </div>
            </div>

            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>وقت البداية</label>
              <Input
                type='datetime-local'
                value={editStartTime}
                onChange={(e) => setEditStartTime(e.target.value)}
                className='h-11 rounded-xl font-mono text-base md:text-sm'
              />
            </div>

            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>وقت النهاية</label>
              <Input
                type='datetime-local'
                value={editEndTime}
                onChange={(e) => setEditEndTime(e.target.value)}
                className='h-11 rounded-xl font-mono text-base md:text-sm'
              />
            </div>

            <div className='flex items-center justify-between gap-2 pt-2'>
              {editSession && (
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setDeleteTarget(editSession)}
                  className='h-11 gap-1.5 rounded-xl border-rose-200 px-3.5 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40'
                >
                  <Trash2 className='size-4' />
                  <span>حذف الشفت</span>
                </Button>
              )}
              <div className='flex items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setEditSession(null)}
                  className='h-11 rounded-xl px-4 font-bold'
                >
                  إلغاء
                </Button>
                <LoadingButton
                  type='submit'
                  loading={editMutation.isPending}
                  loadingLabel='جاري الحفظ...'
                  className='h-11 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-5 font-extrabold text-white'
                >
                  حفظ التعديلات
                </LoadingButton>
              </div>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Delete Shift Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent dir={dir}>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف الشفت</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف شفت المندوب{' '}
              <strong className='text-foreground'>{deleteTarget?.employee_name}</strong>
              {deleteTarget?.start_time ? (
                <>
                  {' '}
                  بتاريخ{' '}
                  <strong className='font-mono text-foreground'>
                    {formatRiyadh(new Date(deleteTarget.start_time), 'yyyy-MM-dd · hh:mm a', {
                      locale: ar
                    })}
                  </strong>
                </>
              ) : null}{' '}
              ({deleteTarget?.orders_count ?? 0} طلب)؟ سيتم إزالته من كشف الشفتات والتقارير والحضور.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={deleteMutation.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deleteMutation.isPending ? 'جاري الحذف...' : 'نعم، احذف الشفت'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
