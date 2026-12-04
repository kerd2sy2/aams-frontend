'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { StatsSkeleton } from '@/components/aams/skeletons';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { attendanceApi } from '@/lib/aams/services';
import type { AttendanceInfo, AttendanceResponse } from '@/types/aams';

type FilterTab = 'all' | 'present' | 'absent';

const STATUS_OPTIONS = [
  { value: 'present', label: 'حاضر', isPresent: true },
  { value: 'absent', label: 'غائب بدون عذر', isPresent: false },
  { value: 'no_shift', label: 'بدون شيفت / راحة', isPresent: false },
  { value: 'sick_with_report', label: 'مرضي بتقرير طبي', isPresent: false },
  { value: 'sick_without_report', label: 'مرضي بدون تقرير', isPresent: false },
  { value: 'doc_issue', label: 'مشكلة أوراق / إقامة', isPresent: false }
] as const;

function getRiyadhToday(): string {
  const now = new Date();
  const riyadh = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return riyadh.toISOString().split('T')[0];
}

function getInitialAttendanceDate(): string {
  const now = new Date();
  const riyadh = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  if (riyadh.getUTCHours() < 10) {
    const yesterday = new Date(riyadh.getTime() - 24 * 60 * 60 * 1000);
    return yesterday.toISOString().split('T')[0];
  }
  return riyadh.toISOString().split('T')[0];
}

function shiftDateStr(dateStr: string, deltaDays: number): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return getRiyadhToday();
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
  return d.toISOString().split('T')[0];
}

function parseKeySortValue(key?: string): { hasKey: boolean; num: number | null; raw: string } {
  const raw = String(key ?? '').trim();
  if (!raw) return { hasKey: false, num: null, raw: '' };
  const digits = raw.replace(/[^\d]/g, '');
  const num = digits ? Number.parseInt(digits, 10) : null;
  return { hasKey: true, num: Number.isNaN(num) ? null : num, raw };
}

function compareByKeyAsc(a: AttendanceInfo, b: AttendanceInfo): number {
  const ka = parseKeySortValue(a.key_number);
  const kb = parseKeySortValue(b.key_number);
  if (ka.hasKey !== kb.hasKey) return ka.hasKey ? -1 : 1;
  if (ka.num !== null && kb.num !== null && ka.num !== kb.num) {
    return ka.num - kb.num;
  }
  if (ka.raw !== kb.raw) {
    return ka.raw.localeCompare(kb.raw, 'ar', { numeric: true });
  }
  return a.employee_name.localeCompare(b.employee_name, 'ar');
}

function formatArabicDateLabel(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('ar-SA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function formatRiyadhTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ar-SA', {
    timeZone: 'Asia/Riyadh',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getStatusMeta(status: string): { label: string; isPresent: boolean; className: string } {
  switch (status) {
    case 'present':
      return {
        label: 'حاضر',
        isPresent: true,
        className:
          'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
      };
    case 'no_shift':
      return {
        label: 'بدون شيفت',
        isPresent: false,
        className:
          'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300'
      };
    case 'sick_with_report':
      return {
        label: 'مرضي بتقرير',
        isPresent: false,
        className:
          'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
      };
    case 'sick_without_report':
      return {
        label: 'مرضي بدون تقرير',
        isPresent: false,
        className:
          'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300'
      };
    case 'doc_issue':
      return {
        label: 'مشكلة أوراق',
        isPresent: false,
        className:
          'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300'
      };
    default:
      return {
        label: 'غائب',
        isPresent: false,
        className:
          'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
      };
  }
}

function ActivityBadge({ emp }: { emp: AttendanceInfo }) {
  if (emp.has_work_session) {
    if (emp.session_status === 'ACTIVE') {
      const startTxt = formatRiyadhTime(emp.start_time);
      return (
        <span className='inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'>
          <span className='size-1.5 animate-pulse rounded-full bg-emerald-500' />
          <span>في الوردية</span>
          {startTxt ? <span className='text-[11px] opacity-80'>· {startTxt}</span> : null}
        </span>
      );
    }

    if (emp.is_manual_entry) {
      return (
        <span className='inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300'>
          <Icons.fileText className='size-3' />
          <span>طلبات يدوية</span>
          {typeof emp.orders_count === 'number' && emp.orders_count > 0 ? (
            <span className='tabular-nums font-semibold'>({emp.orders_count})</span>
          ) : null}
        </span>
      );
    }

    return (
      <span className='inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300'>
        <Icons.bike className='size-3' />
        <span>خرج للعمل</span>
        {typeof emp.orders_count === 'number' && emp.orders_count > 0 ? (
          <span className='tabular-nums font-semibold'>({emp.orders_count} طلب)</span>
        ) : null}
      </span>
    );
  }

  if (emp.is_manual_status && emp.status === 'present') {
    return (
      <span className='inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground'>
        <Icons.userCheck className='size-3' />
        <span>تحضير يدوي</span>
      </span>
    );
  }

  return (
    <span className='text-muted-foreground/70 text-xs'>لم يخرج اليوم</span>
  );
}

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const todayStr = useMemo(() => getRiyadhToday(), []);
  const [selectedDate, setSelectedDate] = useState<string>(() => getInitialAttendanceDate());
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery] = usePageSearch('ابحث في حضور المناديب بالاسم أو الهوية أو الفرع...');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Left-sliding Sheet for editing status / absence reason & note
  const [editingEmp, setEditingEmp] = useState<AttendanceInfo | null>(null);
  const [editStatus, setEditStatus] = useState<string>('absent');
  const [editNote, setEditNote] = useState<string>('');

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['attendance', selectedDate],
    queryFn: () => attendanceApi.getAttendance(selectedDate),
    staleTime: 5 * 1000,
    refetchInterval: 15 * 1000,
    refetchOnWindowFocus: true
  });

  const toggleMutation = useMutation({
    mutationFn: ({
      employeeId,
      newStatus,
      note
    }: {
      employeeId: string;
      newStatus: string;
      note?: string;
    }) => attendanceApi.toggle(employeeId, selectedDate, newStatus, note),
    onMutate: async ({ employeeId, newStatus, note }) => {
      setTogglingId(employeeId);
      await queryClient.cancelQueries({ queryKey: ['attendance', selectedDate] });
      const previous = queryClient.getQueryData<AttendanceResponse>(['attendance', selectedDate]);
      if (previous) {
        queryClient.setQueryData<AttendanceResponse>(['attendance', selectedDate], {
          ...previous,
          data: previous.data.map((e) =>
            e.employee_id === employeeId
              ? {
                  ...e,
                  status: newStatus,
                  note: note !== undefined ? note : e.note,
                  is_manual_status: true
                }
              : e
          )
        });
      }
      return { previous };
    },
    onSuccess: (_res, vars) => {
      const meta = getStatusMeta(vars.newStatus);
      toast.success(`تم تحديث الحالة إلى: ${meta.label}`);
      if (editingEmp && editingEmp.employee_id === vars.employeeId) {
        setEditingEmp(null);
      }
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['attendance', selectedDate], context.previous);
      }
      const message =
        (error as { response?: { data?: { error?: string } } }).response?.data?.error ??
        'فشل حفظ حالة الحضور';
      toast.error(message);
    },
    onSettled: () => {
      setTogglingId(null);
      queryClient.invalidateQueries({ queryKey: ['attendance', selectedDate] });
    }
  });

  const allDrivers = useMemo(() => data?.data ?? [], [data]);

  const stats = useMemo(() => {
    const total = allDrivers.length;
    const present = allDrivers.filter((e) => e.status === 'present').length;
    const absent = total - present;
    const autoActive = allDrivers.filter((e) => e.status === 'present' && e.has_work_session).length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, absent, autoActive, rate };
  }, [allDrivers]);

  const filteredDrivers = useMemo(() => {
    let list = allDrivers;

    if (activeTab === 'present') {
      list = list.filter((e) => e.status === 'present');
    } else if (activeTab === 'absent') {
      list = list.filter((e) => e.status !== 'present');
    }

    if (searchQuery.trim()) {
      list = list.filter((e) =>
        smartMatch(searchQuery, e.employee_name, e.key_number, e.national_id, e.branch_name, e.note)
      );
    }

    // Sort by key_number ascending (numeric order)
    return [...list].sort(compareByKeyAsc);
  }, [allDrivers, activeTab, searchQuery]);

  const handleQuickToggle = (emp: AttendanceInfo) => {
    const nextStatus = emp.status === 'present' ? 'absent' : 'present';
    toggleMutation.mutate({
      employeeId: emp.employee_id,
      newStatus: nextStatus,
      note: nextStatus === 'present' ? '' : emp.note
    });
  };

  const openReasonSheet = (emp: AttendanceInfo) => {
    setEditingEmp(emp);
    setEditStatus(emp.status || 'absent');
    setEditNote(emp.note || '');
  };

  const handleSaveSheet = () => {
    if (!editingEmp) return;
    toggleMutation.mutate({
      employeeId: editingEmp.employee_id,
      newStatus: editStatus,
      note: editNote.trim()
    });
  };

  return (
    <PageContainer
      pageTitle='حضور المناديب'
      pageDescription={formatArabicDateLabel(selectedDate)}
      pageHeaderAction={
        <div className='flex items-center gap-1.5'>
          <Button
            type='button'
            variant='outline'
            size='icon'
            className='size-9 shrink-0'
            onClick={() => setSelectedDate((d) => shiftDateStr(d, -1))}
            title='اليوم السابق'
          >
            <Icons.chevronRight className='size-4' />
          </Button>
          <Input
            type='date'
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className='h-9 w-[142px] text-base font-medium md:w-[152px] md:text-sm'
          />
          <Button
            type='button'
            variant='outline'
            size='icon'
            className='size-9 shrink-0'
            onClick={() => setSelectedDate((d) => shiftDateStr(d, 1))}
            disabled={selectedDate >= todayStr}
            title='اليوم التالي'
          >
            <Icons.chevronLeft className='size-4' />
          </Button>
          {selectedDate !== todayStr ? (
            <Button
              type='button'
              variant='secondary'
              size='sm'
              className='h-9 px-3 text-xs font-semibold'
              onClick={() => setSelectedDate(todayStr)}
            >
              اليوم
            </Button>
          ) : null}
        </div>
      }
    >
      {isLoading ? (
        <StatsSkeleton />
      ) : (
        <div className='space-y-4'>
          {/* Compact 4-metric Summary Strip */}
          <div className='grid grid-cols-2 gap-2.5 lg:grid-cols-4'>
            <div className='rounded-xl border border-border/70 bg-card px-4 py-3'>
              <p className='text-muted-foreground text-xs'>إجمالي المناديب</p>
              <div className='mt-1 flex items-baseline justify-between'>
                <span className='tabular-nums text-2xl font-bold'>{stats.total}</span>
                <Icons.user className='text-muted-foreground/60 size-4' />
              </div>
            </div>

            <div className='rounded-xl border border-emerald-200/70 bg-emerald-50/40 px-4 py-3 dark:border-emerald-900/40 dark:bg-emerald-950/20'>
              <p className='text-emerald-700 dark:text-emerald-400 text-xs font-medium'>الحضور</p>
              <div className='mt-1 flex items-baseline justify-between'>
                <span className='tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-300'>
                  {stats.present}
                </span>
                <span className='tabular-nums rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'>
                  {stats.rate}%
                </span>
              </div>
            </div>

            <div className='rounded-xl border border-rose-200/70 bg-rose-50/40 px-4 py-3 dark:border-rose-900/40 dark:bg-rose-950/20'>
              <p className='text-rose-700 dark:text-rose-400 text-xs font-medium'>الغياب</p>
              <div className='mt-1 flex items-baseline justify-between'>
                <span className='tabular-nums text-2xl font-bold text-rose-700 dark:text-rose-300'>
                  {stats.absent}
                </span>
                <Icons.circleX className='size-4 text-rose-500/70' />
              </div>
            </div>

            <div className='rounded-xl border border-border/70 bg-card px-4 py-3'>
              <p className='text-muted-foreground text-xs'>خرجوا / طلبات يدوية</p>
              <div className='mt-1 flex items-baseline justify-between'>
                <span className='tabular-nums text-2xl font-bold'>{stats.autoActive}</span>
                <Icons.bike className='text-muted-foreground/60 size-4' />
              </div>
            </div>
          </div>

          {/* Single-row Filter Bar */}
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='inline-flex rounded-xl border border-border/70 bg-muted/40 p-1'>
              {(
                [
                  { id: 'all', label: 'الكل', count: stats.total },
                  { id: 'present', label: 'الحضور', count: stats.present },
                  { id: 'absent', label: 'الغياب', count: stats.absent }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type='button'
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-all md:text-sm',
                    activeTab === tab.id
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'tabular-nums rounded-md px-1.5 py-0.5 text-[11px]',
                      activeTab === tab.id
                        ? 'bg-muted text-foreground'
                        : 'bg-background/60 text-muted-foreground'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className='text-muted-foreground flex items-center gap-2 text-xs'>
              {isFetching ? <Icons.spinner className='size-3.5 animate-spin' /> : null}
              <span>
                يُسجَّل المندوب حاضراً تلقائياً عند الخروج للوردية أو إضافة طلبات يدوية، إلا إذا سُجّل غياباً يدوياً.
              </span>
            </div>
          </div>

          {/* Empty State */}
          {filteredDrivers.length === 0 ? (
            <div className='flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-14 text-center'>
              <Icons.user className='text-muted-foreground/40 mb-2 size-8' />
              <p className='text-muted-foreground text-sm font-medium'>لا يوجد مناديب مطابقون للفلتر</p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className='hidden overflow-hidden rounded-xl border border-border/70 bg-card md:block'>
                <div className='overflow-x-auto'>
                  <table className='w-full text-right text-sm'>
                    <thead>
                      <tr className='border-b border-border/70 bg-muted/40 text-xs font-semibold text-muted-foreground'>
                        <th className='px-4 py-3'>المندوب</th>
                        <th className='px-4 py-3'>النشاط اليومي</th>
                        <th className='px-4 py-3'>الحالة</th>
                        <th className='px-4 py-3 text-left'>إجراء</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-border/50'>
                      {filteredDrivers.map((emp) => {
                        const statusMeta = getStatusMeta(emp.status);
                        const isBusy = togglingId === emp.employee_id;

                        return (
                          <tr
                            key={emp.employee_id}
                            className='transition-colors hover:bg-muted/30'
                          >
                            <td className='px-4 py-3'>
                              <div className='flex items-center gap-3'>
                                <div
                                  className={cn(
                                    'tabular-nums flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold',
                                    statusMeta.isPresent
                                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                      : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                                  )}
                                  title={emp.key_number ? `مفتاح ${emp.key_number}` : undefined}
                                >
                                  {emp.key_number ? emp.key_number : emp.employee_name.charAt(0)}
                                </div>
                                <div className='min-w-0'>
                                  <p className='truncate font-semibold text-foreground'>
                                    {emp.employee_name}
                                  </p>
                                  <p className='text-muted-foreground truncate text-xs'>
                                    <span className='tabular-nums'>{emp.national_id}</span>
                                    {emp.branch_name ? ` · ${emp.branch_name}` : ''}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className='px-4 py-3'>
                              <ActivityBadge emp={emp} />
                            </td>

                            <td className='px-4 py-3'>
                              <div className='flex flex-col items-start gap-1'>
                                <span
                                  className={cn(
                                    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                                    statusMeta.className
                                  )}
                                >
                                  {statusMeta.label}
                                </span>
                                {emp.is_manual_status && emp.has_work_session && !statusMeta.isPresent ? (
                                  <span className='text-[11px] font-medium text-rose-600 dark:text-rose-400'>
                                    تم تسجيل غياب يدوياً
                                  </span>
                                ) : null}
                                {emp.note ? (
                                  <span className='text-muted-foreground max-w-[220px] truncate text-[11px]'>
                                    {emp.note}
                                  </span>
                                ) : null}
                              </div>
                            </td>

                            <td className='px-4 py-3'>
                              <div className='flex items-center justify-end gap-2'>
                                <Button
                                  type='button'
                                  variant='outline'
                                  size='sm'
                                  className='h-9 px-3 text-xs'
                                  onClick={() => openReasonSheet(emp)}
                                  disabled={isBusy}
                                >
                                  <Icons.edit className='me-1.5 size-3.5' />
                                  تعديل
                                </Button>
                                <Button
                                  type='button'
                                  size='sm'
                                  disabled={isBusy}
                                  onClick={() => handleQuickToggle(emp)}
                                  className={cn(
                                    'h-9 min-w-[92px] text-xs font-semibold',
                                    statusMeta.isPresent
                                      ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70'
                                      : 'border border-emerald-200 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-800'
                                  )}
                                >
                                  {isBusy ? (
                                    <Icons.spinner className='size-3.5 animate-spin' />
                                  ) : statusMeta.isPresent ? (
                                    <>
                                      <Icons.close className='me-1 size-3.5' />
                                      تسجيل غياب
                                    </>
                                  ) : (
                                    <>
                                      <Icons.check className='me-1 size-3.5' />
                                      تحضير
                                    </>
                                  )}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Cards */}
              <div className='space-y-2.5 md:hidden'>
                {filteredDrivers.map((emp) => {
                  const statusMeta = getStatusMeta(emp.status);
                  const isBusy = togglingId === emp.employee_id;

                  return (
                    <div
                      key={emp.employee_id}
                      className='rounded-xl border border-border/70 bg-card p-3.5'
                    >
                      <div className='flex items-start justify-between gap-2'>
                        <div className='flex min-w-0 items-center gap-2.5'>
                          <div
                            className={cn(
                              'tabular-nums flex size-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold',
                              statusMeta.isPresent
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                            )}
                          >
                            {emp.key_number ? emp.key_number : emp.employee_name.charAt(0)}
                          </div>
                          <div className='min-w-0'>
                            <p className='truncate text-sm font-semibold'>{emp.employee_name}</p>
                            <p className='text-muted-foreground truncate text-xs'>
                              <span className='tabular-nums'>{emp.national_id}</span>
                              {emp.branch_name ? ` · ${emp.branch_name}` : ''}
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            'shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                            statusMeta.className
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className='mt-2.5 flex flex-wrap items-center gap-2'>
                        <ActivityBadge emp={emp} />
                        {emp.is_manual_status && emp.has_work_session && !statusMeta.isPresent ? (
                          <span className='text-[11px] font-medium text-rose-600 dark:text-rose-400'>
                            تم تسجيل غياب يدوياً
                          </span>
                        ) : null}
                      </div>

                      {emp.note ? (
                        <p className='text-muted-foreground mt-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-xs'>
                          {emp.note}
                        </p>
                      ) : null}

                      <div className='mt-3 grid grid-cols-2 gap-2'>
                        <Button
                          type='button'
                          variant='outline'
                          className='min-h-11 text-xs font-semibold'
                          onClick={() => openReasonSheet(emp)}
                          disabled={isBusy}
                        >
                          <Icons.edit className='me-1.5 size-3.5' />
                          سبب / تعديل
                        </Button>
                        <Button
                          type='button'
                          disabled={isBusy}
                          onClick={() => handleQuickToggle(emp)}
                          className={cn(
                            'min-h-11 text-xs font-semibold',
                            statusMeta.isPresent
                              ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          )}
                        >
                          {isBusy ? (
                            <Icons.spinner className='size-4 animate-spin' />
                          ) : statusMeta.isPresent ? (
                            'تسجيل غياب'
                          ) : (
                            'تحضير'
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* Left-sliding Sheet for detailed status & absence reason */}
      <Sheet open={!!editingEmp} onOpenChange={(open) => !open && setEditingEmp(null)}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>{editingEmp?.employee_name}</SheetTitle>
            <SheetDescription>
              تحديد حالة الحضور أو سبب الغياب ليوم {selectedDate}
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-5 overflow-y-auto py-5'>
            <div className='space-y-2'>
              <Label className='text-xs font-semibold text-muted-foreground'>الحالة</Label>
              <div className='grid grid-cols-1 gap-2'>
                {STATUS_OPTIONS.map((opt) => {
                  const selected = editStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type='button'
                      onClick={() => setEditStatus(opt.value)}
                      className={cn(
                        'flex min-h-11 cursor-pointer items-center justify-between rounded-xl border px-3.5 text-sm font-medium transition-all',
                        selected
                          ? opt.isPresent
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                            : 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                          : 'border-border bg-card text-foreground hover:bg-muted/40'
                      )}
                    >
                      <span>{opt.label}</span>
                      {selected ? <Icons.check className='size-4' /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='attendance-note' className='text-xs font-semibold text-muted-foreground'>
                ملاحظة (اختياري)
              </Label>
              <Textarea
                id='attendance-note'
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder='اكتب سبب الغياب أو أي ملاحظة إضافية...'
                rows={3}
                className='text-base md:text-sm'
              />
            </div>
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1'
              onClick={() => setEditingEmp(null)}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              className='min-h-11 flex-1'
              onClick={handleSaveSheet}
              disabled={toggleMutation.isPending}
            >
              {toggleMutation.isPending ? (
                <Icons.spinner className='me-1.5 size-4 animate-spin' />
              ) : null}
              حفظ
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </PageContainer>
  );
}
