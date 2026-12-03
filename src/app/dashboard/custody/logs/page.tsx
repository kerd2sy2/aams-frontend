'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  ExternalLink,
  History,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  X
} from 'lucide-react';

const CARD_SURFACE =
  'rounded-[22px] border border-border bg-card shadow-[0_2px_12px_-4px_rgba(20,20,22,0.06)] dark:shadow-none';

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
  { label: string; pillCls: string; iconBg: string; isPositive: boolean; isDelete: boolean }
> = {
  ADD_CUSTODY: {
    label: 'إضافة عهدة',
    pillCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    iconBg: 'bg-[#dcfce7] dark:bg-emerald-500/20',
    isPositive: true,
    isDelete: false
  },
  ADD_EXPENSE: {
    label: 'إضافة مصروف',
    pillCls: 'bg-orange-500/15 text-orange-800 dark:text-orange-300',
    iconBg: 'bg-[#ffe2ce] dark:bg-[#e15200]/20',
    isPositive: false,
    isDelete: false
  },
  DELETE_EXPENSE: {
    label: 'حذف مصروف',
    pillCls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    iconBg: 'bg-[#ffe4e6] dark:bg-rose-500/20',
    isPositive: true,
    isDelete: true
  },
  DELETE_CUSTODY: {
    label: 'حذف عهدة',
    pillCls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    iconBg: 'bg-[#ffe4e6] dark:bg-rose-500/20',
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

function resolveCustodyImageUrl(rawUrl?: string, useDirectBackend = false): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;

  const backendBase = (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'https://api.kerd2sy.com'
  ).replace(/\/+$/, '');

  const uploadsMatch = trimmed.match(/(?:\/api\/v1)?(\/uploads\/[^\s?#]+)/i);
  if (uploadsMatch && uploadsMatch[1]) {
    const cleanPath = uploadsMatch[1];
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }
  if (trimmed.startsWith('uploads/')) {
    const cleanPath = `/${trimmed}`;
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }
  return trimmed;
}

function ReceiptThumb({
  src,
  alt,
  className
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [useDirectBackend, setUseDirectBackend] = useState(false);
  const [failed, setFailed] = useState(false);
  const resolved = resolveCustodyImageUrl(src, useDirectBackend);

  if (failed || !resolved) {
    return (
      <div className={cn('flex items-center justify-center bg-muted text-muted-foreground', className)}>
        <ImageIcon className='size-4 opacity-50' />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved}
      alt={alt}
      referrerPolicy='no-referrer'
      onError={() => {
        if (!useDirectBackend) setUseDirectBackend(true);
        else setFailed(true);
      }}
      className={className}
    />
  );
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
  const [onlyWithImages, setOnlyWithImages] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CustodyLog | null>(null);
  const [lightbox, setLightbox] = useState<{
    src: string;
    title: string;
    subtitle?: string;
  } | null>(null);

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
    queryKey: ['custody-logs', branchId, selectedDate, actionType],
    queryFn: () =>
      custodyApi.getLogs({
        branch_id: branchId ?? undefined,
        date: selectedDate || undefined,
        action_type: actionType || undefined,
        limit: 300
      }),
    staleTime: 5000
  });

  const rawLogs: CustodyLog[] = useMemo(() => logsQuery.data?.data ?? [], [logsQuery.data]);

  const filteredLogs = useMemo(() => {
    const q = headerSearch.trim();
    return rawLogs.filter((l) => {
      if (onlyWithImages && !l.image_url?.trim()) return false;
      if (q) {
        return smartMatch(
          q,
          l.description,
          l.recipient_name,
          l.admin_name,
          l.admin_username,
          CATEGORY_NAMES[l.category] || l.category,
          String(l.amount)
        );
      }
      return true;
    });
  }, [rawLogs, onlyWithImages, headerSearch]);

  const imagesCount = useMemo(
    () => rawLogs.filter((l) => Boolean(l.image_url?.trim())).length,
    [rawLogs]
  );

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
      <div className='flex w-full flex-col gap-4 pb-10' dir='rtl'>
        {/* Brand-Orange Gradient Hero Card */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={cn(CARD_SURFACE, 'overflow-hidden border-0')}
        >
          <div className='relative overflow-hidden bg-gradient-to-br from-[#ff7a29] via-[#e15200] to-[#b53d00] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-6 sm:pb-7'>
            <div
              className='pointer-events-none absolute inset-0 opacity-[0.1]'
              style={{
                backgroundImage:
                  'radial-gradient(circle at 15% 20%, #ffffff 1px, transparent 1px), radial-gradient(circle at 85% 75%, #ffffff 1px, transparent 1px)',
                backgroundSize: '28px 28px'
              }}
            />

            {/* Top Bar */}
            <div className='relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3'>
              <div className='flex flex-wrap items-center gap-2.5'>
                <Link
                  href='/dashboard/custody'
                  title='العودة للعهدة'
                  className='flex size-9 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition-colors hover:bg-white/25'
                >
                  <ArrowRight className='size-4' />
                </Link>
                <div className='flex size-9 items-center justify-center rounded-xl bg-white/15'>
                  <History className='size-4 text-white' strokeWidth={2.2} />
                </div>
                <h1 className='text-base font-black text-white sm:text-lg'>سجل حركة العهدة</h1>

                {isSuperAdmin && (branchesQuery.data ?? []).length > 0 && (
                  <div className='inline-flex items-center gap-0.5 rounded-full bg-black/15 p-1'>
                    <button
                      type='button'
                      onClick={() => setBranchId(null)}
                      className={cn(
                        'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                        !branchId ? 'text-[#c94700]' : 'text-white/85 hover:text-white'
                      )}
                    >
                      {!branchId && (
                        <motion.span
                          layoutId='custody-logs-branch-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-white'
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
                            active ? 'text-[#c94700]' : 'text-white/85 hover:text-white'
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId='custody-logs-branch-pill'
                              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                              className='absolute inset-0 rounded-full bg-white'
                            />
                          )}
                          <span className='relative z-10'>{b.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type='button'
                onClick={() => logsQuery.refetch()}
                disabled={logsQuery.isFetching}
                className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#c94700] transition-colors hover:bg-white/90 disabled:opacity-70'
              >
                <RefreshCw className={cn('size-3.5', logsQuery.isFetching && 'animate-spin')} />
                <span>تحديث</span>
              </button>
            </div>

            {/* 3 Animated KPIs */}
            <div className='relative z-10 grid grid-cols-3 gap-4 border-t border-white/20 pt-4'>
              <div>
                <span className='block text-[11px] font-semibold text-white/75'>
                  المبالغ المضافة
                </span>
                <span className='font-mono text-lg font-black tabular-nums text-white sm:text-2xl'>
                  +<CorbelCount value={Math.round(totalAddedCustody)} duration={0.45} />{' '}
                  <span className='font-sans text-xs font-semibold text-white/80'>ر.س</span>
                </span>
              </div>
              <div>
                <span className='block text-[11px] font-semibold text-white/75'>
                  صافي المصاريف
                </span>
                <span className='font-mono text-lg font-black tabular-nums text-white sm:text-2xl'>
                  <CorbelCount value={Math.round(netExpenses)} duration={0.45} />{' '}
                  <span className='font-sans text-xs font-semibold text-white/80'>ر.س</span>
                </span>
              </div>
              <div>
                <span className='block text-[11px] font-semibold text-white/75'>
                  الحركات والفواتير
                </span>
                <span className='font-mono text-lg font-black tabular-nums text-white sm:text-2xl'>
                  <CorbelCount value={filteredLogs.length} duration={0.45} />{' '}
                  <span className='font-sans text-xs font-semibold text-white/80'>
                    حركة{imagesCount > 0 ? ` · ${imagesCount} فاتورة` : ''}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Minimal Single-Row Filter Strip (Zero bulky cards or native selects) */}
        <div className='flex flex-wrap items-center justify-between gap-2.5'>
          {/* Date Shortcuts + Custom Date */}
          <div className='flex flex-wrap items-center gap-2'>
            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              {(
                [
                  { id: 'today', label: 'اليوم', val: todayStr },
                  { id: 'yesterday', label: 'أمس', val: yesterdayStr },
                  { id: 'all', label: 'كل الأيام', val: '' }
                ] as const
              ).map((opt) => {
                const active = dateShortcutValue === opt.id;
                return (
                  <button
                    key={opt.id}
                    type='button'
                    onClick={() => setSelectedDate(opt.val)}
                    className={cn(
                      'relative min-h-8 cursor-pointer rounded-full px-3.5 py-1 text-xs font-bold transition-colors',
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='custody-logs-date-pill'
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
          </div>

          {/* Action Type Pills + With Photos Filter */}
          <div className='flex flex-wrap items-center gap-1.5'>
            {(
              [
                { value: '', label: 'الكل' },
                { value: 'ADD_CUSTODY', label: 'إضافة عهدة' },
                { value: 'ADD_EXPENSE', label: 'مصروف' },
                { value: 'DELETE_EXPENSE', label: 'حذف مصروف' }
              ] as const
            ).map((opt) => {
              const active = actionType === opt.value;
              return (
                <button
                  key={opt.value || 'all'}
                  type='button'
                  onClick={() => setActionType(opt.value)}
                  className={cn(
                    'h-8 cursor-pointer rounded-full px-3 text-xs font-bold transition-colors',
                    active
                      ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                      : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}

            {imagesCount > 0 && (
              <button
                type='button'
                onClick={() => setOnlyWithImages((v) => !v)}
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                  onlyWithImages
                    ? 'bg-[#e15200] text-white'
                    : 'bg-[#ffe2ce]/70 text-[#c94700] hover:bg-[#ffe2ce] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'
                )}
              >
                <ImageIcon className='size-3.5' />
                <span>فواتير ({imagesCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Chronological Movements Feed */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className={cn(CARD_SURFACE, 'p-5')}
        >
          {logsQuery.isLoading ? (
            <div className='space-y-3'>
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className='h-16 w-full rounded-2xl' />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className='flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/80 bg-muted/20 py-14 text-center'>
              <History className='size-8 text-muted-foreground/40' />
              <div>
                <p className='text-sm font-bold text-foreground'>لا توجد حركات مطابقة</p>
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
                    setOnlyWithImages(false);
                  }}
                  className='h-9 cursor-pointer rounded-full bg-[#212121] px-4 text-xs font-bold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                >
                  عرض جميع الأيام
                </button>
              )}
            </div>
          ) : (
            <div className='divide-y divide-border/50'>
              <AnimatePresence initial={false}>
                {filteredLogs.map((log, idx) => {
                  const meta = ACTION_META[log.action_type] || {
                    label: log.action_type,
                    pillCls: 'bg-muted text-muted-foreground',
                    iconBg: 'bg-muted',
                    isPositive: false,
                    isDelete: false
                  };
                  const catLabel = CATEGORY_NAMES[log.category] || log.category || '—';
                  const hasImg = Boolean(log.image_url?.trim());
                  const timeFormatted = log.created_at
                    ? formatRiyadh(new Date(log.created_at), 'yyyy-MM-dd · HH:mm')
                    : log.date;

                  return (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{
                        duration: 0.24,
                        delay: Math.min(idx * 0.025, 0.22),
                        ease: [0.22, 1, 0.36, 1]
                      }}
                      className='flex items-center justify-between gap-3 py-3.5'
                    >
                      <div className='flex min-w-0 items-center gap-3.5'>
                        {/* Invoice/Receipt Photo Thumbnail OR Action Direction Icon */}
                        {hasImg ? (
                          <button
                            type='button'
                            onClick={() =>
                              setLightbox({
                                src: log.image_url!,
                                title: `${meta.label} · ${catLabel} — ${money(log.amount)} ر.س`,
                                subtitle: [
                                  log.recipient_name && log.recipient_name !== '—'
                                    ? log.recipient_name
                                    : log.description,
                                  log.admin_name ? `بواسطة ${log.admin_name}` : '',
                                  timeFormatted
                                ]
                                  .filter(Boolean)
                                  .join(' · ')
                              })
                            }
                            className='group relative size-13 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-border/80 bg-muted'
                            title='اضغط لعرض صورة الفاتورة'
                          >
                            <ReceiptThumb
                              src={log.image_url!}
                              alt={log.description || catLabel}
                              className='size-full object-cover transition-transform duration-200 group-hover:scale-110'
                            />
                            <span className='absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100'>
                              <ExternalLink className='size-3.5' />
                            </span>
                          </button>
                        ) : (
                          <div
                            className={cn(
                              'flex size-11 shrink-0 items-center justify-center rounded-xl text-[#212121] dark:text-[#f5f5f5]',
                              meta.iconBg
                            )}
                          >
                            {meta.isPositive ? (
                              <ArrowDownLeft className='size-4' strokeWidth={2.2} />
                            ) : (
                              <ArrowUpRight className='size-4' strokeWidth={2.2} />
                            )}
                          </div>
                        )}

                        <div className='min-w-0'>
                          <div className='flex flex-wrap items-center gap-1.5'>
                            <span className='truncate text-sm font-extrabold text-foreground'>
                              {log.recipient_name && log.recipient_name !== '—'
                                ? log.recipient_name
                                : log.description || catLabel}
                            </span>
                            <span
                              className={cn(
                                'rounded-full px-2 py-0.5 text-[10px] font-bold',
                                meta.pillCls
                              )}
                            >
                              {meta.label}
                            </span>
                            <span className='rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground'>
                              {catLabel}
                            </span>
                            {hasImg && (
                              <span className='inline-flex items-center gap-0.5 rounded-full bg-[#ffe2ce]/70 px-2 py-0.5 text-[10px] font-bold text-[#c94700] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'>
                                <ImageIcon className='size-2.5' />
                                فاتورة
                              </span>
                            )}
                          </div>

                          <p className='mt-0.5 truncate text-[11px] font-medium text-muted-foreground'>
                            {log.admin_name || log.admin_username || 'النظام'}
                            {log.branch_name || log.branch?.name
                              ? ` · ${log.branch_name || log.branch?.name}`
                              : ''}
                            {` · ${timeFormatted}`}
                          </p>
                        </div>
                      </div>

                      <div className='flex shrink-0 items-center gap-2.5'>
                        <div className='text-left'>
                          <span
                            className={cn(
                              'block font-mono text-sm font-black tabular-nums',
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
                          <span className='block text-[10px] font-semibold text-muted-foreground'>
                            ر.س
                          </span>
                        </div>

                        {!meta.isDelete && (
                          <button
                            type='button'
                            disabled={deleteLogMut.isPending}
                            onClick={() => setDeleteTarget(log)}
                            title={
                              log.action_type === 'ADD_CUSTODY'
                                ? 'إلغاء العهدة المضافة'
                                : 'حذف الحركة'
                            }
                            className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                          >
                            <Trash2 className='size-3.5' />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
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

      {/* Animated Invoice Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setLightbox(null)}
            className='fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs'
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className='relative max-h-[90vh] max-w-3xl overflow-hidden rounded-[22px] bg-card p-3'
              dir='rtl'
            >
              <div className='mb-2.5 flex items-center justify-between gap-4 px-1'>
                <div className='min-w-0'>
                  <p className='truncate text-sm font-extrabold text-foreground'>
                    {lightbox.title}
                  </p>
                  {lightbox.subtitle && (
                    <p className='truncate text-xs text-muted-foreground'>{lightbox.subtitle}</p>
                  )}
                </div>
                <button
                  type='button'
                  onClick={() => setLightbox(null)}
                  className='flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80'
                >
                  <X className='size-4' />
                </button>
              </div>
              <ReceiptThumb
                src={lightbox.src}
                alt={lightbox.title}
                className='max-h-[76vh] w-auto rounded-xl object-contain'
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageContainer>
  );
}
