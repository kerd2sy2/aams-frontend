'use client';

import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportApi, workApi } from '@/lib/aams/services';
import type { WorkSessionDetail } from '@/types/aams';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { TableSkeleton } from '@/components/aams/skeletons';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useLocale } from '@/components/layout/locale-provider';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import {
  IconGauge,
  IconCheck,
  IconClock,
  IconSearch,
  IconPhoto,
  IconCalendar,
  IconArrowsDiff,
  IconRefresh,
  IconEdit
} from '@tabler/icons-react';

export default function OdometerAuditView() {
  const queryClient = useQueryClient();
  const { dir } = useLocale();

  const backendBaseUrl = (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'https://api.kerd2sy.com'
  ).replace(/\/+$/, '');

  function resolveAuditImageUrl(rawUrl?: string, useDirectBackend = false): string {
    if (!rawUrl) return '';
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
      return trimmed;
    }

    const uploadsMatch = trimmed.match(/(?:\/api\/v1)?(\/uploads\/[^\s?#]+)/i);
    if (uploadsMatch && uploadsMatch[1]) {
      const cleanUploadsPath = uploadsMatch[1];
      return useDirectBackend ? `${backendBaseUrl}${cleanUploadsPath}` : cleanUploadsPath;
    }

    if (trimmed.startsWith('uploads/')) {
      const cleanUploadsPath = `/${trimmed}`;
      return useDirectBackend ? `${backendBaseUrl}${cleanUploadsPath}` : cleanUploadsPath;
    }

    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }

    const normalizedPath = trimmed.startsWith('/')
      ? trimmed.replace(/^\/api\/v1(\/uploads\/)/i, '$1')
      : `/uploads/${trimmed}`;
    return useDirectBackend ? `${backendBaseUrl}${normalizedPath}` : normalizedPath;
  }

  // Filters State - Default to 'pending' to load uncertified requests first and immediately
  const [search] = usePageSearch('ابحث في الموافقات بالاسم، الهوية، أو الدباب...');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'reviewed'>('pending');
  const [editedOnly, setEditedOnly] = useState(false);
  const [dateFilter, setDateFilter] = useState<'today' | '7days' | 'month' | 'all'>('all');

  // Dialog State for Single Image Preview
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    title: string;
    reading: number;
    employeeName: string;
  } | null>(null);

  // Dialog State for Side-by-Side Comparison
  const [comparisonSession, setComparisonSession] = useState<WorkSessionDetail | null>(null);

  // Side Sheet State for Review / Audit Action & Editing
  const [reviewModalSession, setReviewModalSession] = useState<WorkSessionDetail | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [editOrdersCount, setEditOrdersCount] = useState<number>(0);
  const [editStartKM, setEditStartKM] = useState<number>(0);
  const [editEndKM, setEditEndKM] = useState<number>(0);
  const [editFuelCost, setEditFuelCost] = useState<number>(0);

  // Fetch sessions - prioritized by pending status
  const {
    data: reportsData,
    isLoading,
    refetch
  } = useQuery({
    queryKey: ['odometer-audits', dateFilter, statusFilter],
    queryFn: async () => {
      let startDate: string | undefined;
      let endDate: string | undefined;
      const now = new Date();

      if (dateFilter === 'today') {
        const todayStr = now.toISOString().split('T')[0];
        startDate = todayStr;
        endDate = todayStr;
      } else if (dateFilter === '7days') {
        const last7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        startDate = last7.toISOString().split('T')[0];
        endDate = now.toISOString().split('T')[0];
      } else if (dateFilter === 'month') {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        startDate = firstDay.toISOString().split('T')[0];
        endDate = now.toISOString().split('T')[0];
      }

      const res = await reportApi.getReports({
        start_date: startDate,
        end_date: endDate,
        status: 'COMPLETED',
        is_reviewed:
          statusFilter === 'pending' ? false : statusFilter === 'reviewed' ? true : undefined,
        limit: statusFilter === 'pending' ? 100 : 50
      });
      return res?.data || [];
    }
  });

  const sessions: WorkSessionDetail[] = useMemo(() => {
    const raw = Array.isArray(reportsData) ? reportsData : [];
    // Only display completed sessions that have ended and have final readings
    return raw.filter(
      (s) => s.status === 'COMPLETED' || (Boolean(s.end_time) && s.status !== 'ACTIVE')
    );
  }, [reportsData]);

  // Review & Edit mutation
  const reviewMutation = useMutation({
    mutationFn: async ({
      sessionId,
      isReviewed,
      notes,
      ordersCount,
      startKM,
      endKM,
      fuelCost
    }: {
      sessionId: string;
      isReviewed: boolean;
      notes?: string;
      ordersCount?: number;
      startKM?: number;
      endKM?: number;
      fuelCost?: number;
    }) => {
      return workApi.reviewWorkSession(sessionId, {
        is_reviewed: isReviewed,
        review_notes: notes,
        orders_count: ordersCount,
        start_km: startKM,
        end_km: endKM,
        fuel_cost: fuelCost
      });
    },
    onSuccess: () => {
      toast.success('تمت مصادقة وحفظ تعديلات الشفت بنجاح');
      queryClient.invalidateQueries({ queryKey: ['odometer-audits'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setReviewModalSession(null);
      setReviewNotes('');
    },
    onError: (err: any) => {
      toast.error(err?.message || 'تعذر تصديق الشفت');
    }
  });

  // Calculate statistics
  const stats = useMemo(() => {
    const total = sessions.length;
    const reviewed = sessions.filter((s) => s.is_reviewed).length;
    const pending = total - reviewed;
    const edited = sessions.filter((s) => s.is_edited_by_supervisor).length;

    return { total, reviewed, pending, edited };
  }, [sessions]);

  // Filtered sessions
  const filteredSessions = useMemo(() => {
    const list = sessions.filter((s) => {
      // Smart Arabic & typo-tolerant search match
      if (search.trim()) {
        if (
          !smartMatch(
            search,
            s.employee_name || s.employee?.name,
            s.national_id || s.employee?.national_id,
            s.motorcycle_number
          )
        ) {
          return false;
        }
      }

      // Status filter
      if (statusFilter === 'pending' && s.is_reviewed) return false;
      if (statusFilter === 'reviewed' && !s.is_reviewed) return false;

      // Edited filter
      if (editedOnly && !s.is_edited_by_supervisor) return false;

      return true;
    });

    // Sort uncertified (pending review) first, then by start time descending
    return list.sort((a, b) => {
      if (!a.is_reviewed && b.is_reviewed) return -1;
      if (a.is_reviewed && !b.is_reviewed) return 1;
      return new Date(b.start_time).getTime() - new Date(a.start_time).getTime();
    });
  }, [sessions, search, statusFilter, editedOnly]);

  const handleOpenReview = (session: WorkSessionDetail) => {
    setReviewModalSession(session);
    setReviewNotes(session.review_notes || '');
    setEditOrdersCount(session.orders_count || 0);
    setEditStartKM(session.start_km || 0);
    setEditEndKM(session.end_km || 0);
    setEditFuelCost(session.fuel_cost || 0);
  };

  const handleConfirmReview = (isReviewed: boolean) => {
    if (!reviewModalSession) return;
    reviewMutation.mutate({
      sessionId: reviewModalSession.id,
      isReviewed,
      notes: reviewNotes,
      ordersCount: Number(editOrdersCount),
      startKM: Number(editStartKM),
      endKM: Number(editEndKM),
      fuelCost: Number(editFuelCost)
    });
  };

  return (
    <div className='flex flex-1 flex-col gap-4' dir='rtl'>
      {/* Clean Minimal Single-Row Header */}
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h1 className='text-lg font-black tracking-tight text-foreground'>
            الموافقات وتدقيق العدادات
          </h1>
          <p className='text-xs font-medium text-muted-foreground'>
            مراجعة صور العدادات، مطابقة المسافات والطلبات، ومصادقة الشفتات المكتملة
          </p>
        </div>

        {/* Sleek Controls */}
        <div className='flex flex-wrap items-center gap-2'>
          {/* Date Period Pills */}
          <div className='inline-flex items-center rounded-xl border border-border bg-card p-1'>
            {(
              [
                { key: 'all', label: 'الكل' },
                { key: 'today', label: 'اليوم' },
                { key: '7days', label: '7 أيام' },
                { key: 'month', label: 'الشهر' }
              ] as const
            ).map((d) => (
              <button
                key={d.key}
                type='button'
                onClick={() => setDateFilter(d.key)}
                className={cn(
                  'h-7 cursor-pointer rounded-lg px-2.5 text-xs font-bold transition-all',
                  dateFilter === d.key
                    ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {d.label}
              </button>
            ))}
          </div>

          <Button
            variant={editedOnly ? 'default' : 'outline'}
            size='sm'
            onClick={() => setEditedOnly(!editedOnly)}
            className={cn(
              'h-9 gap-1.5 rounded-xl text-xs font-bold',
              editedOnly && 'bg-[#e15200] text-white hover:bg-[#c84800]'
            )}
          >
            <IconEdit className='size-3.5' />
            <span>المعدّل فقط</span>
          </Button>

          <Button
            variant='outline'
            size='icon'
            onClick={() => refetch()}
            disabled={isLoading}
            className='size-9 rounded-xl bg-card'
            title='تحديث'
          >
            <IconRefresh className={cn('size-4', isLoading && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {/* Unified Corbel Bento Metric Strip (Clickable Status Filter) */}
      <div className='grid grid-cols-2 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)] lg:grid-cols-4 lg:divide-x lg:divide-x-reverse lg:divide-border/60'>
        {[
          {
            key: 'pending' as const,
            label: 'بانتظار المصادقة',
            sub: 'تحتاج مراجعة المشرف',
            value: stats.pending,
            dot: 'bg-[#e15200]',
            valueCls: 'text-[#e15200] dark:text-[#ff8d4c]',
            icon: IconClock
          },
          {
            key: 'reviewed' as const,
            label: 'مصادق عليه',
            sub: 'معتمد ومحفوظ',
            value: stats.reviewed,
            dot: 'bg-emerald-500',
            valueCls: 'text-emerald-600 dark:text-emerald-400',
            icon: IconCheck
          },
          {
            key: 'all' as const,
            label: 'إجمالي الشفتات',
            sub: 'ضمن الفترة المختارة',
            value: stats.total,
            dot: 'bg-sky-500',
            valueCls: 'text-foreground',
            icon: IconGauge
          },
          {
            key: 'edited' as const,
            label: 'معدّل من المشرف',
            sub: 'تم تصحيح قراءاته',
            value: stats.edited,
            dot: 'bg-violet-500',
            valueCls: 'text-violet-600 dark:text-violet-400',
            icon: IconEdit
          }
        ].map((item) => {
          const active =
            item.key === 'edited' ? editedOnly : !editedOnly && statusFilter === item.key;
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type='button'
              onClick={() => {
                if (item.key === 'edited') {
                  setEditedOnly((prev) => !prev);
                } else {
                  setEditedOnly(false);
                  setStatusFilter(item.key);
                }
              }}
              className={cn(
                'group relative flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-start transition-colors hover:bg-muted/35',
                active && 'bg-muted/30'
              )}
            >
              {active && <span className='absolute inset-x-0 bottom-0 h-0.5 bg-[#e15200]' />}
              <div className='min-w-0'>
                <div className='flex items-center gap-1.5'>
                  <span className={cn('size-2 shrink-0 rounded-full', item.dot)} />
                  <span className='truncate text-xs font-bold text-muted-foreground'>
                    {item.label}
                  </span>
                </div>
                <div className='mt-1 flex items-baseline gap-2'>
                  <span
                    className={cn(
                      'font-mono text-2xl font-black leading-none tabular-nums',
                      item.valueCls
                    )}
                  >
                    {item.value}
                  </span>
                  <span className='truncate text-[11px] font-medium text-muted-foreground/80'>
                    {item.sub}
                  </span>
                </div>
              </div>
              <Icon className='size-4 shrink-0 text-muted-foreground/45 transition-colors group-hover:text-foreground/70' />
            </button>
          );
        })}
      </div>

      {/* Main Content: Skeleton / Lottie Empty State / Crisp Table */}
      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : filteredSessions.length === 0 ? (
        <div className='flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-border/80 bg-card px-6 py-14 text-center shadow-[0_1px_3px_rgba(0,0,0,0.03)]'>
          <div className='size-52'>
            <DotLottieReact src='/animations/empty_invoices.lottie' loop autoplay />
          </div>
          <div className='space-y-1'>
            <p className='text-base font-extrabold text-foreground'>
              {statusFilter === 'pending' && !editedOnly && !search.trim()
                ? 'لا توجد موافقات معلّقة حالياً'
                : 'لا توجد شفتات مطابقة للفلتر الحالي'}
            </p>
            <p className='text-xs font-medium text-muted-foreground'>
              {statusFilter === 'pending' && !editedOnly && !search.trim()
                ? 'رائع! جميع شفتات المناديب المكتملة تمت مراجعتها والمصادقة عليها'
                : 'جرّب تغيير الفترة الزمنية أو عرض كل الحالات لعرض الشفتات السابقة'}
            </p>
          </div>
          {(statusFilter !== 'all' || editedOnly || dateFilter !== 'all') && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => {
                setStatusFilter('all');
                setEditedOnly(false);
                setDateFilter('all');
              }}
              className='mt-1 h-9 rounded-xl px-4 text-xs font-bold'
            >
              عرض كل الشفتات
            </Button>
          )}
        </div>
      ) : (
        <div className='flex-1 overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)]'>
          <Table>
            <TableHeader>
              <TableRow className='border-b border-border/70 bg-muted/30 hover:bg-muted/30'>
                <TableHead className='py-3 text-right text-xs font-extrabold'>المندوب والفرع</TableHead>
                <TableHead className='py-3 text-right text-xs font-extrabold'>الدباب</TableHead>
                <TableHead className='py-3 text-center text-xs font-extrabold'>عداد البداية</TableHead>
                <TableHead className='py-3 text-center text-xs font-extrabold'>عداد النهاية</TableHead>
                <TableHead className='py-3 text-center text-xs font-extrabold'>المسافة والطلبات</TableHead>
                <TableHead className='py-3 text-center text-xs font-extrabold'>الحالة</TableHead>
                <TableHead className='py-3 text-center text-xs font-extrabold'>الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSessions.map((session) => {
                const empName = session.employee_name || session.employee?.name || 'مندوب غير محدد';
                return (
                  <TableRow
                    key={session.id}
                    className='border-b border-border/50 transition-colors hover:bg-muted/30'
                  >
                    {/* Employee & Branch */}
                    <TableCell className='py-3.5'>
                      <div className='flex items-center gap-2.5'>
                        <Avatar className='size-9 shrink-0 border border-border'>
                          <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                            {empName.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div className='min-w-0'>
                          <div className='flex items-center gap-1.5'>
                            <span className='truncate text-sm font-extrabold text-foreground'>
                              {empName}
                            </span>
                            {(session.branch_name || session.employee?.branch?.name) && (
                              <Badge variant='outline' className='px-1.5 py-0 text-[10px] font-semibold'>
                                {session.branch_name || session.employee?.branch?.name}
                              </Badge>
                            )}
                          </div>
                          <div className='mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                            <IconCalendar className='size-3 shrink-0' />
                            <span>
                              {new Date(session.start_time).toLocaleDateString('ar-SA')}{' '}
                              {new Date(session.start_time).toLocaleTimeString('ar-SA', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    {/* Motorcycle */}
                    <TableCell className='py-3.5'>
                      <Badge variant='secondary' className='font-mono text-xs font-bold'>
                        {session.motorcycle_number || session.employee?.motorcycle_number || '—'}
                      </Badge>
                    </TableCell>

                    {/* Start KM & Photo */}
                    <TableCell className='py-3.5 text-center'>
                      <div className='font-mono text-sm font-bold text-foreground'>
                        {session.start_km.toLocaleString()} <span className='text-[11px] font-normal text-muted-foreground'>كم</span>
                      </div>
                      {session.original_start_km &&
                        session.original_start_km !== session.start_km && (
                          <span className='block text-[10px] text-muted-foreground line-through'>
                            الأصل: {session.original_start_km}
                          </span>
                        )}
                      {session.start_km_image ? (
                        <Button
                          variant='outline'
                          size='xs'
                          onClick={() =>
                            setPreviewImage({
                              url: session.start_km_image!,
                              title: 'صورة عداد البداية',
                              reading: session.start_km,
                              employeeName: empName
                            })
                          }
                          className='mt-1.5 gap-1 rounded-lg border-sky-200 text-xs text-sky-700 hover:bg-sky-50 dark:border-sky-900 dark:text-sky-300'
                        >
                          <IconPhoto className='size-3.5' />
                          الصورة
                        </Button>
                      ) : (
                        <span className='mt-1 block text-[11px] text-muted-foreground'>بدون صورة</span>
                      )}
                    </TableCell>

                    {/* End KM & Photo */}
                    <TableCell className='py-3.5 text-center'>
                      {session.status === 'COMPLETED' || Boolean(session.end_time) ? (
                        <>
                          <div className='font-mono text-sm font-bold text-foreground'>
                            {session.end_km.toLocaleString()} <span className='text-[11px] font-normal text-muted-foreground'>كم</span>
                          </div>
                          {session.original_end_km &&
                            session.original_end_km !== session.end_km && (
                              <span className='block text-[10px] text-muted-foreground line-through'>
                                الأصل: {session.original_end_km}
                              </span>
                            )}
                          {session.end_km_image ? (
                            <Button
                              variant='outline'
                              size='xs'
                              onClick={() =>
                                setPreviewImage({
                                  url: session.end_km_image!,
                                  title: 'صورة عداد النهاية',
                                  reading: session.end_km,
                                  employeeName: empName
                                })
                              }
                              className='mt-1.5 gap-1 rounded-lg border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300'
                            >
                              <IconPhoto className='size-3.5' />
                              الصورة
                            </Button>
                          ) : (
                            <span className='mt-1 block text-[11px] text-muted-foreground'>بدون صورة</span>
                          )}
                        </>
                      ) : (
                        <Badge
                          variant='outline'
                          className='border-amber-500/30 text-xs text-amber-600'
                        >
                          الشفت قائم الآن
                        </Badge>
                      )}
                    </TableCell>

                    {/* Distance & Orders */}
                    <TableCell className='py-3.5 text-center'>
                      <div className='font-mono text-sm font-black text-[#e15200] dark:text-[#ff8d4c]'>
                        {session.distance > 0 ? `${session.distance.toFixed(1)} كم` : '—'}
                      </div>
                      <div className='mt-0.5 text-xs font-semibold text-foreground'>
                        {session.orders_count} طلب · {session.fuel_cost} ر.س
                      </div>
                      {session.original_orders_count &&
                        session.original_orders_count !== session.orders_count && (
                          <div className='text-[10px] text-muted-foreground line-through'>
                            الأصل: {session.original_orders_count}
                          </div>
                        )}
                    </TableCell>

                    {/* Review Status & Supervisor Edit Badges */}
                    <TableCell className='py-3.5 text-center'>
                      <div className='flex flex-col items-center gap-1'>
                        {session.is_reviewed ? (
                          <Badge
                            variant='outline'
                            className='gap-1 border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                          >
                            <IconCheck className='size-3' />
                            مصادق عليه
                          </Badge>
                        ) : (
                          <Badge
                            variant='outline'
                            className='gap-1 border-amber-200 bg-amber-50 text-xs font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
                          >
                            <IconClock className='size-3' />
                            بانتظار المصادقة
                          </Badge>
                        )}

                        {session.is_edited_by_supervisor && (
                          <Badge
                            variant='secondary'
                            className='gap-1 border-violet-200 bg-violet-50 text-[10px] text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300'
                          >
                            <IconEdit className='size-2.5' />
                            عُدّل بواسطة {session.edited_by_name || 'المشرف'}
                          </Badge>
                        )}

                        {session.review_notes && (
                          <span className='line-clamp-1 max-w-[140px] text-[10px] italic text-muted-foreground'>
                            &quot;{session.review_notes}&quot;
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className='py-3.5 text-center'>
                      <div className='flex items-center justify-center gap-1.5'>
                        {(session.start_km_image || session.end_km_image) && (
                          <Button
                            variant='outline'
                            size='xs'
                            onClick={() => setComparisonSession(session)}
                            title='مقارنة الصورتين جنباً إلى جنب'
                            className='h-8 gap-1 rounded-lg px-2.5 text-xs font-bold'
                          >
                            <IconArrowsDiff className='size-3.5 text-sky-600' />
                            مقارنة
                          </Button>
                        )}

                        <Button
                          variant={session.is_reviewed ? 'outline' : 'default'}
                          size='xs'
                          onClick={() => handleOpenReview(session)}
                          className={cn(
                            'h-8 gap-1 rounded-lg px-3 text-xs font-bold',
                            !session.is_reviewed &&
                              'bg-[#e15200] text-white hover:bg-[#c84800]'
                          )}
                        >
                          <IconEdit className='size-3.5' />
                          {session.is_reviewed ? 'تعديل' : 'مصادقة'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* ================= DIALOG 1: SINGLE IMAGE PREVIEW ================= */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className='max-w-xl' dir='rtl'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2'>
              <IconPhoto className='h-5 w-5 text-primary' />
              {previewImage?.title} — {previewImage?.employeeName}
            </DialogTitle>
            <DialogDescription>
              قراءة العداد المسجلة بالنظام:{' '}
              <span className='font-bold text-foreground font-mono'>
                {previewImage?.reading} كم
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className='rounded-xl overflow-hidden border border-border/60 bg-black/5 flex items-center justify-center my-2 max-h-[450px]'>
            {previewImage?.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolveAuditImageUrl(previewImage.url)}
                alt={previewImage.title}
                referrerPolicy='no-referrer'
                onError={(e) => {
                  const target = e.currentTarget;
                  const directUrl = resolveAuditImageUrl(previewImage.url, true);
                  if (target.src !== directUrl) {
                    target.src = directUrl;
                  }
                }}
                className='w-full h-auto max-h-[440px] object-contain rounded-lg'
              />
            ) : (
              <div className='p-12 text-muted-foreground text-sm'>لا توجد صورة متوفرة</div>
            )}
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={() => setPreviewImage(null)}>
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= DIALOG 2: SIDE-BY-SIDE COMPARISON ================= */}
      <Dialog open={!!comparisonSession} onOpenChange={() => setComparisonSession(null)}>
        <DialogContent className='max-w-4xl' dir='rtl'>
          <DialogHeader>
            <DialogTitle className='flex items-center justify-between'>
              <span className='flex items-center gap-2'>
                <IconArrowsDiff className='h-5 w-5 text-primary' />
                مقارنة وتدقيق عدادات الشفت —{' '}
                {comparisonSession?.employee_name || comparisonSession?.employee?.name}
              </span>
              <Badge variant='secondary' className='font-mono text-xs'>
                المسافة: {comparisonSession?.distance.toFixed(1)} كم
              </Badge>
            </DialogTitle>
            <DialogDescription>
              تدقيق بصري لصور عداد البداية وعداد النهاية لمطابقة القراءات المدخلة من المندوب
            </DialogDescription>
          </DialogHeader>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-4 my-2'>
            {/* Start Odometer Box */}
            <div className='border border-border/60 rounded-xl p-3 bg-muted/10 flex flex-col'>
              <div className='flex items-center justify-between mb-2'>
                <span className='font-bold text-sm text-foreground flex items-center gap-1.5'>
                  <span className='h-2.5 w-2.5 rounded-full bg-blue-500 inline-block' />
                  عداد البداية (Start KM)
                </span>
                <Badge variant='outline' className='font-mono font-bold'>
                  {comparisonSession?.start_km} كم
                </Badge>
              </div>
              <div className='rounded-lg overflow-hidden border border-border/40 bg-black/5 flex-1 flex items-center justify-center min-h-[260px] max-h-[300px]'>
                {comparisonSession?.start_km_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveAuditImageUrl(comparisonSession.start_km_image)}
                    alt='Start KM'
                    referrerPolicy='no-referrer'
                    onError={(e) => {
                      const target = e.currentTarget;
                      const directUrl = resolveAuditImageUrl(
                        comparisonSession.start_km_image,
                        true
                      );
                      if (target.src !== directUrl) {
                        target.src = directUrl;
                      }
                    }}
                    className='w-full h-full object-contain'
                  />
                ) : (
                  <div className='text-xs text-muted-foreground p-6'>
                    لم يتم رفع صورة لعداد البداية
                  </div>
                )}
              </div>
            </div>

            {/* End Odometer Box */}
            <div className='border border-border/60 rounded-xl p-3 bg-muted/10 flex flex-col'>
              <div className='flex items-center justify-between mb-2'>
                <span className='font-bold text-sm text-foreground flex items-center gap-1.5'>
                  <span className='h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block' />
                  عداد النهاية (End KM)
                </span>
                <Badge variant='outline' className='font-mono font-bold'>
                  {comparisonSession?.end_km} كم
                </Badge>
              </div>
              <div className='rounded-lg overflow-hidden border border-border/40 bg-black/5 flex-1 flex items-center justify-center min-h-[260px] max-h-[300px]'>
                {comparisonSession?.end_km_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveAuditImageUrl(comparisonSession.end_km_image)}
                    alt='End KM'
                    referrerPolicy='no-referrer'
                    onError={(e) => {
                      const target = e.currentTarget;
                      const directUrl = resolveAuditImageUrl(comparisonSession.end_km_image, true);
                      if (target.src !== directUrl) {
                        target.src = directUrl;
                      }
                    }}
                    className='w-full h-full object-contain'
                  />
                ) : (
                  <div className='text-xs text-muted-foreground p-6'>
                    لم يتم رفع صورة لعداد النهاية
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Shift Details Footer Banner */}
          <div className='bg-muted/30 border border-border/40 rounded-lg p-3 text-xs flex flex-wrap items-center justify-between gap-2'>
            <span>
              <strong>رقم الدباب:</strong> {comparisonSession?.motorcycle_number || '—'}
            </span>
            <span>
              <strong>الطلبات المنجزة:</strong> {comparisonSession?.orders_count}
            </span>
            <span>
              <strong>تكلفة الوقود:</strong> {comparisonSession?.fuel_cost} ر.س
            </span>
          </div>

          <DialogFooter className='gap-2'>
            <Button variant='outline' onClick={() => setComparisonSession(null)}>
              إغلاق
            </Button>
            <Button
              variant='default'
              onClick={() => {
                const s = comparisonSession;
                setComparisonSession(null);
                if (s) handleOpenReview(s);
              }}
              className='gap-1.5'
            >
              <IconCheck className='h-4 w-4' />
              مصادقة وتعديل الشفت
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= SHEET 3: REVIEW & SUPERVISOR EDIT SIDE DRAWER ================= */}
      <Sheet
        open={!!reviewModalSession}
        onOpenChange={(open) => !open && setReviewModalSession(null)}
      >
        <SheetContent
          side={dir === 'rtl' ? 'left' : 'right'}
          className='w-full sm:max-w-lg p-0 flex flex-col h-full max-h-screen overflow-hidden'
          dir='rtl'
        >
          <SheetHeader className='p-6 pb-4 border-b bg-muted/30 text-right'>
            <SheetTitle className='text-lg font-bold flex items-center gap-2'>
              <IconCheck className='h-5 w-5 text-emerald-500' />
              مراجعة وتعديل ومصادقة شفت المندوب
            </SheetTitle>
            <SheetDescription className='text-xs flex flex-wrap items-center gap-2 mt-1'>
              <span className='font-semibold text-foreground'>
                {reviewModalSession?.employee_name || reviewModalSession?.employee?.name}
              </span>
              <span>•</span>
              <span className='font-mono'>
                دباب: {reviewModalSession?.motorcycle_number || '—'}
              </span>
              {reviewModalSession?.start_time && (
                <>
                  <span>•</span>
                  <span>{new Date(reviewModalSession.start_time).toLocaleDateString('ar-SA')}</span>
                </>
              )}
            </SheetDescription>
          </SheetHeader>

          {/* Scrollable Body */}
          <div className='flex-1 overflow-y-auto px-6 py-5 space-y-5'>
            {/* Odometer Photos Side-by-Side Preview Cards */}
            {(reviewModalSession?.start_km_image || reviewModalSession?.end_km_image) && (
              <div className='space-y-2'>
                <label className='text-xs font-semibold text-foreground block'>
                  صور العدادات المرفقة (اضغط على الصورة للتكبير)
                </label>
                <div className='grid grid-cols-2 gap-3'>
                  {/* Start KM Photo */}
                  <div className='rounded-xl border border-border/60 bg-muted/20 p-2.5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between text-xs'>
                      <span className='font-semibold text-muted-foreground'>عداد البداية</span>
                      <Badge variant='outline' className='font-mono text-[11px]'>
                        {reviewModalSession?.start_km} كم
                      </Badge>
                    </div>
                    {reviewModalSession?.start_km_image ? (
                      <button
                        type='button'
                        onClick={() =>
                          setPreviewImage({
                            url: reviewModalSession.start_km_image!,
                            title: 'صورة عداد البداية',
                            reading: reviewModalSession.start_km,
                            employeeName:
                              reviewModalSession.employee_name ||
                              reviewModalSession.employee?.name ||
                              ''
                          })
                        }
                        className='relative group rounded-lg overflow-hidden border border-border/40 bg-black/5 h-32 w-full flex items-center justify-center'
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveAuditImageUrl(reviewModalSession.start_km_image)}
                          alt='Start KM'
                          referrerPolicy='no-referrer'
                          onError={(e) => {
                            const target = e.currentTarget;
                            const directUrl = resolveAuditImageUrl(
                              reviewModalSession.start_km_image,
                              true
                            );
                            if (target.src !== directUrl) {
                              target.src = directUrl;
                            }
                          }}
                          className='h-full w-full object-cover transition-transform group-hover:scale-105'
                        />
                      </button>
                    ) : (
                      <div className='h-32 rounded-lg border border-dashed flex items-center justify-center text-[11px] text-muted-foreground'>
                        لا توجد صورة بداية
                      </div>
                    )}
                  </div>

                  {/* End KM Photo */}
                  <div className='rounded-xl border border-border/60 bg-muted/20 p-2.5 flex flex-col gap-2'>
                    <div className='flex items-center justify-between text-xs'>
                      <span className='font-semibold text-muted-foreground'>عداد النهاية</span>
                      <Badge variant='outline' className='font-mono text-[11px]'>
                        {reviewModalSession?.end_km} كم
                      </Badge>
                    </div>
                    {reviewModalSession?.end_km_image ? (
                      <button
                        type='button'
                        onClick={() =>
                          setPreviewImage({
                            url: reviewModalSession.end_km_image!,
                            title: 'صورة عداد النهاية',
                            reading: reviewModalSession.end_km,
                            employeeName:
                              reviewModalSession.employee_name ||
                              reviewModalSession.employee?.name ||
                              ''
                          })
                        }
                        className='relative group rounded-lg overflow-hidden border border-border/40 bg-black/5 h-32 w-full flex items-center justify-center'
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveAuditImageUrl(reviewModalSession.end_km_image)}
                          alt='End KM'
                          referrerPolicy='no-referrer'
                          onError={(e) => {
                            const target = e.currentTarget;
                            const directUrl = resolveAuditImageUrl(
                              reviewModalSession.end_km_image,
                              true
                            );
                            if (target.src !== directUrl) {
                              target.src = directUrl;
                            }
                          }}
                          className='h-full w-full object-cover transition-transform group-hover:scale-105'
                        />
                      </button>
                    ) : (
                      <div className='h-32 rounded-lg border border-dashed flex items-center justify-center text-[11px] text-muted-foreground'>
                        لا توجد صورة نهاية
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Editable Fields Grid */}
            <div className='grid grid-cols-2 gap-3.5'>
              <div className='space-y-1'>
                <label className='text-xs font-semibold text-foreground block'>
                  عدد الطلبات المنجزة
                </label>
                <Input
                  type='number'
                  value={editOrdersCount}
                  onChange={(e) => setEditOrdersCount(Number(e.target.value))}
                  className='font-mono text-sm'
                />
                {reviewModalSession?.original_orders_count ? (
                  <span className='text-[10px] text-muted-foreground block'>
                    المدخل الأصلي: {reviewModalSession.original_orders_count}
                  </span>
                ) : null}
              </div>

              <div className='space-y-1'>
                <label className='text-xs font-semibold text-foreground block'>
                  تكلفة الوقود (ر.س)
                </label>
                <Input
                  type='number'
                  step='0.1'
                  value={editFuelCost}
                  onChange={(e) => setEditFuelCost(Number(e.target.value))}
                  className='font-mono text-sm'
                />
              </div>

              <div className='space-y-1'>
                <label className='text-xs font-semibold text-foreground block'>
                  قراءة عداد البداية (كم)
                </label>
                <Input
                  type='number'
                  value={editStartKM}
                  onChange={(e) => setEditStartKM(Number(e.target.value))}
                  className='font-mono text-sm'
                />
              </div>

              <div className='space-y-1'>
                <label className='text-xs font-semibold text-foreground block'>
                  قراءة عداد النهاية (كم)
                </label>
                <Input
                  type='number'
                  value={editEndKM}
                  onChange={(e) => setEditEndKM(Number(e.target.value))}
                  className='font-mono text-sm'
                />
              </div>
            </div>

            {/* Calculated Distance Feedback */}
            <div className='bg-primary/5 border border-primary/20 rounded-xl p-3.5 flex items-center justify-between text-xs'>
              <span className='text-muted-foreground font-medium'>
                المسافة المحسوبة بعد التدقيق:
              </span>
              <span className='font-bold text-primary font-mono text-base'>
                {editEndKM > editStartKM ? `${(editEndKM - editStartKM).toFixed(1)} كم` : '0 كم'}
              </span>
            </div>

            <div className='space-y-1.5'>
              <label className='text-xs font-semibold text-foreground block'>
                ملاحظات المشرف على المصادقة / سبب التعديل (اختياري)
              </label>
              <Textarea
                placeholder='أدخل أي ملاحظات حول قراءة العدادات أو سبب تعديل الطلبات...'
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                rows={3}
                className='text-sm'
              />
            </div>
          </div>

          <SheetFooter className='p-4 border-t bg-muted/20 flex items-center justify-end gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => handleConfirmReview(false)}
              disabled={reviewMutation.isPending}
              className='text-rose-500 hover:text-rose-600'
            >
              تعيين كـ غير مصادق
            </Button>
            <Button
              type='button'
              variant='default'
              onClick={() => handleConfirmReview(true)}
              disabled={reviewMutation.isPending}
              className='gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white'
            >
              <IconCheck className='h-4 w-4' />
              {reviewMutation.isPending
                ? 'جاري الحفظ والمصادقة...'
                : 'مصادقة واعتماد وتثبيت التعديلات'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
