'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { motion } from 'motion/react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { Skeleton } from '@/components/ui/skeleton';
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
import { CorbelCount } from '@/components/ui/corbel-sales-dashboard';
import {
  CustodyReceiptGalleryGrid,
  CustodyReceiptImage,
  CustodyReceiptLightbox,
  type CustodyReceiptItem
} from '@/components/aams/custody-receipt-gallery';
import { cn } from '@/lib/utils';
import { getAdminUser } from '@/lib/aams/auth';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { smartMatch } from '@/lib/aams/smart-search';
import { custodyApi, branchApi, authApi } from '@/lib/aams/services';
import type { CustodyLog } from '@/types/aams';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  History,
  Image as ImageIcon,
  LayoutGrid,
  Maximize2,
  Receipt,
  RefreshCw,
  Table2,
  Trash2,
  Wallet
} from 'lucide-react';

const CARD_SURFACE =
  'rounded-[22px] border border-border bg-card shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none';

const PAGE_SIZE = 25;

const CATEGORY_NAMES: Record<string, string> = {
  fuel: 'وقود',
  license: 'رخصة',
  spare_parts: 'قطع غيار',
  advance: 'سلفة',
  internet_advance: 'سلفة نت',
  other: 'مصاريف أخرى',
  custody: 'مبلغ عهدة'
};

const ACTION_META: Record<
  string,
  { label: string; pillCls: string; isPositive: boolean; isDelete: boolean }
> = {
  ADD_CUSTODY: {
    label: 'إضافة عهدة',
    pillCls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    isPositive: true,
    isDelete: false
  },
  ADD_EXPENSE: {
    label: 'مصروف',
    pillCls: 'bg-orange-500/12 text-orange-800 dark:text-orange-300',
    isPositive: false,
    isDelete: false
  },
  UPDATE_EXPENSE: {
    label: 'تعديل مصروف',
    pillCls: 'bg-sky-500/12 text-sky-800 dark:text-sky-300',
    isPositive: false,
    isDelete: false
  },
  DELETE_EXPENSE: {
    label: 'حذف مصروف',
    pillCls: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
    isPositive: true,
    isDelete: true
  },
  DELETE_CUSTODY: {
    label: 'حذف عهدة',
    pillCls: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
    isPositive: false,
    isDelete: true
  }
};

function money(n: number): string {
  const num = Number(n || 0);
  return Number.isInteger(num)
    ? num.toLocaleString('en-US')
    : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function errorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: string } }; message?: string };
  return e?.response?.data?.error || e?.message || fallback;
}

export default function CustodyLogsPage() {
  const queryClient = useQueryClient();
  const [headerSearch] = usePageSearch('ابحث بالوصف، المستلم، اسم المستخدم، أو المبلغ...');

  const todayStr = useMemo(() => formatRiyadh(new Date(), 'yyyy-MM-dd'), []);
  const yesterdayStr = useMemo(
    () => formatRiyadh(new Date(Date.now() - 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    []
  );

  const [branchId, setBranchId] = useState<string | null>(() => getAdminUser()?.branch_id ?? null);
  const isSuperAdmin = !getAdminUser()?.branch_id;

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [actionType, setActionType] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'table' | 'gallery'>('table');
  const [deleteTarget, setDeleteTarget] = useState<CustodyLog | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setPage(1);
  }, [branchId, selectedDate, actionType]);

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => authApi.me(),
    staleTime: 60_000
  });

  useEffect(() => {
    if (meQuery.data?.branch_id) setBranchId(meQuery.data.branch_id);
  }, [meQuery.data]);

  const branchesQuery = useQuery({
    queryKey: ['branches'],
    queryFn: () => branchApi.getAll(),
    enabled: isSuperAdmin,
    staleTime: 30_000
  });

  const logsQuery = useQuery({
    queryKey: ['custody-logs', branchId, selectedDate, actionType, page],
    queryFn: () =>
      custodyApi.getLogs({
        branch_id: branchId ?? undefined,
        date: selectedDate || undefined,
        action_type: actionType || undefined,
        page,
        limit: PAGE_SIZE
      }),
    placeholderData: keepPreviousData,
    staleTime: 10_000
  });

  const rawLogs: CustodyLog[] = useMemo(() => logsQuery.data?.data ?? [], [logsQuery.data]);
  const totalRecords = logsQuery.data?.total ?? rawLogs.length;
  const totalPages = Math.max(1, logsQuery.data?.total_pages ?? Math.ceil(totalRecords / PAGE_SIZE));

  const filteredLogs = useMemo(() => {
    const q = headerSearch.trim();
    if (!q) return rawLogs;
    return rawLogs.filter((l) =>
      smartMatch(
        q,
        l.description,
        l.recipient_name,
        l.admin_name,
        l.admin_username,
        CATEGORY_NAMES[l.category] || l.category,
        String(l.amount)
      )
    );
  }, [rawLogs, headerSearch]);

  const galleryItems: CustodyReceiptItem[] = useMemo(() => {
    return filteredLogs
      .filter((l) => Boolean(l.image_url?.trim()))
      .map((l) => {
        const meta = ACTION_META[l.action_type] || {
          label: l.action_type,
          pillCls: 'bg-muted text-muted-foreground',
          isPositive: false,
          isDelete: false
        };
        const catLabel = CATEGORY_NAMES[l.category] || l.category || '—';
        const timeFormatted = l.created_at
          ? formatRiyadh(new Date(l.created_at), 'yyyy-MM-dd · HH:mm')
          : l.date;
        const branchLabel = l.branch_name || l.branch?.name || '';
        const title =
          l.recipient_name && l.recipient_name !== '—'
            ? l.recipient_name
            : l.description || catLabel;
        return {
          id: l.id,
          src: l.image_url!,
          title,
          subtitle: [
            meta.label,
            catLabel,
            l.admin_name ? `بواسطة ${l.admin_name}` : '',
            timeFormatted
          ]
            .filter(Boolean)
            .join(' · '),
          amount: Number(l.amount || 0),
          isPositive: l.action_type === 'ADD_CUSTODY',
          isDelete: meta.isDelete,
          categoryLabel: catLabel,
          actionLabel: meta.label,
          actionPillCls: meta.pillCls,
          metaText: [l.admin_name || l.admin_username || 'النظام', branchLabel, timeFormatted]
            .filter(Boolean)
            .join(' · '),
          canDelete: !meta.isDelete,
          onDelete: () => setDeleteTarget(l)
        };
      });
  }, [filteredLogs]);

  const openReceiptById = (logId: string) => {
    const idx = galleryItems.findIndex((item) => item.id === logId);
    if (idx >= 0) setLightboxIndex(idx);
  };

  const deleteLogMut = useMutation({
    mutationFn: (logId: string) => custodyApi.deleteLog(logId),
    onSuccess: (data) => {
      toast.success(data.message || 'تم حذف الحركة بنجاح');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['custody-logs'] });
      queryClient.invalidateQueries({ queryKey: ['custody'] });
    },
    onError: (err) => toast.error(errorMessage(err, 'فشل حذف الحركة'))
  });

  const totalAddedCustody = useMemo(
    () =>
      filteredLogs.reduce(
        (acc, l) => (l.action_type === 'ADD_CUSTODY' ? acc + Number(l.amount || 0) : acc),
        0
      ),
    [filteredLogs]
  );

  const netExpenses = useMemo(
    () =>
      filteredLogs.reduce((acc, l) => {
        if (l.action_type === 'ADD_EXPENSE') return acc + Number(l.amount || 0);
        if (l.action_type === 'DELETE_EXPENSE') return acc - Number(l.amount || 0);
        return acc;
      }, 0),
    [filteredLogs]
  );

  const dateShortcutValue =
    selectedDate === todayStr
      ? 'today'
      : selectedDate === yesterdayStr
        ? 'yesterday'
        : selectedDate === ''
          ? 'all'
          : 'custom';

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col gap-5' dir='rtl'>
        {/* Clean Minimal Header Bar (Matches Main Dashboard Aesthetic) */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <DashboardLink
              href='/dashboard/custody'
              title='العودة للعهدة'
              className='flex size-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted'
            >
              <ArrowRight className='size-4' />
            </DashboardLink>
            <div>
              <h1 className='text-lg font-black tracking-tight text-foreground'>
                سجل حركات العهد
              </h1>
              <p className='text-xs font-medium text-muted-foreground'>
                متابعة الإضافات والمصاريف ومراجعة صور الفواتير
              </p>
            </div>

            {isSuperAdmin && (branchesQuery.data ?? []).length > 0 && (
              <div className='ms-1 inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
                <button
                  type='button'
                  onClick={() => setBranchId(null)}
                  className={cn(
                    'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                    !branchId
                      ? 'text-white dark:text-[#141416]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {!branchId && (
                    <motion.span
                      layoutId='logs-branch-pill'
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                    />
                  )}
                  <span className='relative z-10'>كل الفروع</span>
                </button>
                {(branchesQuery.data ?? []).map((b) => {
                  const active = branchId === b.id;
                  return (
                    <button
                      key={b.id}
                      type='button'
                      onClick={() => setBranchId(b.id)}
                      className={cn(
                        'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                        active
                          ? 'text-white dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId='logs-branch-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                        />
                      )}
                      <span className='relative z-10'>{b.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Date Controls + Refresh */}
          <div className='flex flex-wrap items-center gap-2'>
            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              {(
                [
                  { id: 'today', label: 'اليوم', val: todayStr },
                  { id: 'yesterday', label: 'أمس', val: yesterdayStr },
                  { id: 'all', label: 'الكل', val: '' }
                ] as const
              ).map((opt) => {
                const active = dateShortcutValue === opt.id;
                return (
                  <button
                    key={opt.id}
                    type='button'
                    onClick={() => setSelectedDate(opt.val)}
                    className={cn(
                      'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='logs-date-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                      />
                    )}
                    <span className='relative z-10'>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className='relative flex items-center'>
              <Calendar className='pointer-events-none absolute start-3 size-3.5 text-muted-foreground' />
              <input
                type='date'
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className='h-9 rounded-full border border-border bg-card ps-8 pe-3 font-mono text-xs font-bold text-foreground outline-none focus:border-foreground/40'
              />
            </div>

            <button
              type='button'
              onClick={() => logsQuery.refetch()}
              disabled={logsQuery.isFetching}
              title='تحديث السجل'
              className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:opacity-60'
            >
              <RefreshCw className={cn('size-3.5', logsQuery.isFetching && 'animate-spin')} />
            </button>
          </div>
        </div>

        {/* 3 Clean Corbel Bento KPI Cards */}
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={cn(CARD_SURFACE, 'flex items-center justify-between p-5')}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>
                العهدة المضافة
              </span>
              <div className='mt-1.5 flex items-baseline gap-1.5'>
                <span className='font-mono text-2xl font-black tabular-nums text-emerald-600 dark:text-emerald-400'>
                  +<CorbelCount value={Math.round(totalAddedCustody)} duration={0.45} />
                </span>
                <span className='text-xs font-bold text-muted-foreground'>ر.س</span>
              </div>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
              <Wallet className='size-4' strokeWidth={2.2} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
            className={cn(CARD_SURFACE, 'flex items-center justify-between p-5')}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>صافي المصاريف</span>
              <div className='mt-1.5 flex items-baseline gap-1.5'>
                <span className='font-mono text-2xl font-black tabular-nums text-foreground'>
                  <CorbelCount value={Math.round(netExpenses)} duration={0.45} />
                </span>
                <span className='text-xs font-bold text-muted-foreground'>ر.س</span>
              </div>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Receipt className='size-4' strokeWidth={2.2} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className={cn(CARD_SURFACE, 'flex items-center justify-between p-5')}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>
                الحركات والفواتير
              </span>
              <div className='mt-1.5 flex items-baseline gap-2'>
                <span className='font-mono text-2xl font-black tabular-nums text-foreground'>
                  <CorbelCount value={totalRecords} duration={0.45} />
                </span>
                <span className='text-xs font-bold text-muted-foreground'>
                  إجمالي · {galleryItems.length} فاتورة بالصفحة
                </span>
              </div>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
              <ImageIcon className='size-4' strokeWidth={2.2} />
            </div>
          </motion.div>
        </div>

        {/* Unified Content Card: Integrated Toolbar + Structured Table / Receipts Gallery */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className={cn(CARD_SURFACE, 'flex flex-1 flex-col justify-between overflow-hidden')}
        >
          {/* Single Clean Integrated Card Toolbar */}
          <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5'>
            {/* Action Filter Segmented Pill */}
            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              {(
                [
                  { value: '', label: 'الكل' },
                  { value: 'ADD_CUSTODY', label: 'عهدة' },
                  { value: 'ADD_EXPENSE', label: 'مصاريف' },
                  { value: 'DELETE_EXPENSE', label: 'محذوف' }
                ] as const
              ).map((opt) => {
                const active = actionType === opt.value;
                return (
                  <button
                    key={opt.value || 'all'}
                    type='button'
                    onClick={() => setActionType(opt.value)}
                    className={cn(
                      'relative min-h-7 cursor-pointer rounded-full px-3.5 py-0.5 text-xs font-bold transition-colors',
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='logs-action-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                      />
                    )}
                    <span className='relative z-10'>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* View Mode Toggle: Table vs Receipts Gallery */}
            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              <button
                type='button'
                onClick={() => setViewMode('table')}
                className={cn(
                  'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-0.5 text-xs font-bold transition-colors',
                  viewMode === 'table'
                    ? 'text-white dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {viewMode === 'table' && (
                  <motion.span
                    layoutId='logs-view-pill'
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                  />
                )}
                <Table2 className='relative z-10 size-3.5' />
                <span className='relative z-10'>الجدول</span>
              </button>
              <button
                type='button'
                onClick={() => setViewMode('gallery')}
                className={cn(
                  'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-0.5 text-xs font-bold transition-colors',
                  viewMode === 'gallery'
                    ? 'text-white dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {viewMode === 'gallery' && (
                  <motion.span
                    layoutId='logs-view-pill'
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                  />
                )}
                <LayoutGrid className='relative z-10 size-3.5' />
                <span className='relative z-10'>معرض الفواتير ({galleryItems.length})</span>
              </button>
            </div>
          </div>

          {/* Card Body */}
          {logsQuery.isLoading ? (
            <div className='space-y-3 p-5'>
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className='h-16 w-full rounded-xl' />
              ))}
            </div>
          ) : viewMode === 'gallery' ? (
            <div className='p-5'>
              <CustodyReceiptGalleryGrid
                items={galleryItems}
                onSelectIndex={(idx) => setLightboxIndex(idx)}
                emptyTitle='لا توجد فواتير مصوّرة في هذه الفترة'
                emptySubtitle='جرّب اختيار يوم آخر أو الضغط على «الكل» لمشاهدة جميع الفواتير'
              />
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className='flex flex-col items-center justify-center gap-3 px-5 py-16 text-center'>
              <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/50'>
                <History className='size-6' />
              </div>
              <div>
                <p className='text-sm font-extrabold text-foreground'>لا توجد حركات مطابقة</p>
                <p className='mt-0.5 text-xs text-muted-foreground'>
                  جرّب اختيار يوم آخر أو عرض كل الأيام
                </p>
              </div>
              {selectedDate !== '' && (
                <button
                  type='button'
                  onClick={() => {
                    setSelectedDate('');
                    setActionType('');
                  }}
                  className='h-9 cursor-pointer rounded-full bg-[#212121] px-4 text-xs font-bold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                >
                  عرض جميع الأيام
                </button>
              )}
            </div>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full border-collapse text-right'>
                <thead>
                  <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
                    <th className='w-32 px-5 py-3'>الفاتورة</th>
                    <th className='px-4 py-3'>التفاصيل</th>
                    <th className='px-4 py-3'>النوع والتصنيف</th>
                    <th className='px-4 py-3'>المسؤول والوقت</th>
                    <th className='px-4 py-3 text-left'>المبلغ</th>
                    <th className='w-14 px-4 py-3 text-center'>حذف</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-border/50 text-sm'>
                  {filteredLogs.map((log) => {
                    const meta = ACTION_META[log.action_type] || {
                      label: log.action_type,
                      pillCls: 'bg-muted text-muted-foreground',
                      isPositive: false,
                      isDelete: false
                    };
                    const catLabel = CATEGORY_NAMES[log.category] || log.category || '—';
                    const hasImg = Boolean(log.image_url?.trim());
                    const datePart = log.created_at
                      ? formatRiyadh(new Date(log.created_at), 'yyyy-MM-dd')
                      : log.date;
                    const timePart = log.created_at
                      ? formatRiyadh(new Date(log.created_at), 'HH:mm')
                      : '';
                    const mainTitle =
                      log.recipient_name && log.recipient_name !== '—'
                        ? log.recipient_name
                        : log.description || catLabel;

                    return (
                      <tr
                        key={log.id}
                        className='transition-colors hover:bg-muted/30'
                      >
                        {/* Fixed-Width Receipt Thumbnail Column — Zero Row Zig-Zag */}
                        <td className='px-5 py-3'>
                          {hasImg ? (
                            <button
                              type='button'
                              onClick={() => openReceiptById(log.id)}
                              className='group relative block h-14 w-24 cursor-pointer overflow-hidden rounded-xl border border-border bg-muted transition-all hover:border-[#e15200]'
                              title='اضغط لتكبير الفاتورة'
                            >
                              <CustodyReceiptImage
                                src={log.image_url!}
                                alt={mainTitle}
                                className='size-full transition-transform duration-200 group-hover:scale-105'
                              />
                              <span className='absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100'>
                                <Maximize2 className='size-4' />
                              </span>
                            </button>
                          ) : (
                            <div className='flex h-14 w-24 items-center justify-center rounded-xl border border-dashed border-border/70 bg-muted/30 text-muted-foreground/50'>
                              {meta.isPositive ? (
                                <ArrowDownLeft className='size-4' />
                              ) : (
                                <ArrowUpRight className='size-4' />
                              )}
                            </div>
                          )}
                        </td>

                        {/* Details Column */}
                        <td className='max-w-[260px] px-4 py-3'>
                          <p className='truncate text-sm font-extrabold text-foreground'>
                            {mainTitle}
                          </p>
                          {log.description && log.description !== mainTitle && (
                            <p className='mt-0.5 truncate text-xs text-muted-foreground'>
                              {log.description}
                            </p>
                          )}
                        </td>

                        {/* Action + Category Column */}
                        <td className='px-4 py-3 whitespace-nowrap'>
                          <div className='flex flex-col items-start gap-1'>
                            <span
                              className={cn(
                                'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                                meta.pillCls
                              )}
                            >
                              {meta.label}
                            </span>
                            <span className='text-xs font-semibold text-muted-foreground'>
                              {catLabel}
                            </span>
                          </div>
                        </td>

                        {/* Admin + Branch + Time Column */}
                        <td className='px-4 py-3 whitespace-nowrap'>
                          <p className='text-xs font-bold text-foreground'>
                            {log.admin_name || log.admin_username || 'النظام'}
                            {log.branch_name || log.branch?.name
                              ? ` · ${log.branch_name || log.branch?.name}`
                              : ''}
                          </p>
                          <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                            {datePart}
                            {timePart ? ` · ${timePart}` : ''}
                          </p>
                        </td>

                        {/* Amount Column */}
                        <td className='px-4 py-3 text-left whitespace-nowrap'>
                          <span
                            className={cn(
                              'font-mono text-sm font-black tabular-nums',
                              log.action_type === 'ADD_CUSTODY'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : meta.isDelete
                                  ? 'text-muted-foreground line-through'
                                  : 'text-rose-600 dark:text-rose-400'
                            )}
                          >
                            {log.action_type === 'ADD_CUSTODY' ? '+' : '-'}
                            {money(log.amount)}
                          </span>
                          <span className='ms-1 text-[11px] font-semibold text-muted-foreground'>
                            ر.س
                          </span>
                        </td>

                        {/* Delete Action Column */}
                        <td className='px-4 py-3 text-center'>
                          {!meta.isDelete ? (
                            <button
                              type='button'
                              disabled={deleteLogMut.isPending}
                              onClick={() => setDeleteTarget(log)}
                              title={
                                log.action_type === 'ADD_CUSTODY'
                                  ? 'إلغاء العهدة المضافة'
                                  : 'حذف الحركة'
                              }
                              className='inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                            >
                              <Trash2 className='size-4' />
                            </button>
                          ) : (
                            <span className='text-xs text-muted-foreground/40'>—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Server-Side Pagination Footer */}
          {totalRecords > PAGE_SIZE && (
            <div className='flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-5 py-3.5'>
              <p className='text-xs font-semibold text-muted-foreground'>
                عرض{' '}
                <span className='font-mono font-bold text-foreground'>
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalRecords)}
                </span>{' '}
                من أصل{' '}
                <span className='font-mono font-bold text-foreground'>{totalRecords}</span> حركة
                {logsQuery.isPlaceholderData && ' · جاري التحميل...'}
              </p>

              <div className='flex items-center gap-1.5'>
                <button
                  type='button'
                  disabled={page <= 1 || logsQuery.isFetching}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
                >
                  <ChevronRight className='size-3.5' />
                  <span>السابق</span>
                </button>

                <span className='px-2.5 font-mono text-xs font-extrabold text-foreground'>
                  {page} / {totalPages}
                </span>

                <button
                  type='button'
                  disabled={page >= totalPages || logsQuery.isFetching}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
                >
                  <span>التالي</span>
                  <ChevronLeft className='size-3.5' />
                </button>
              </div>
            </div>
          )}
        </motion.section>
      </div>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف الحركة</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.action_type === 'ADD_CUSTODY'
                ? `هل أنت متأكد من إلغاء العهدة المضافة بقيمة ${money(deleteTarget.amount)} ر.س؟ سيتم خصم المبلغ وإعادة احتساب رصيد العهدة تلقائياً.`
                : `هل أنت متأكد من حذف هذه الحركة بقيمة ${money(deleteTarget?.amount || 0)} ر.س؟`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={deleteLogMut.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteLogMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleteTarget) deleteLogMut.mutate(deleteTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deleteLogMut.isPending ? 'جاري الحذف...' : 'نعم، احذف الحركة'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Full-Featured Album Lightbox (Next/Prev, Keyboard, Zoom, Filmstrip) */}
      <CustodyReceiptLightbox
        items={galleryItems}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </PageContainer>
  );
}
