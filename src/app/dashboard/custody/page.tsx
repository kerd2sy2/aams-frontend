'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { AnimatePresence, motion } from 'motion/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { CorbelCount } from '@/components/ui/corbel-sales-dashboard';
import { cn } from '@/lib/utils';
import { getAdminUser } from '@/lib/aams/auth';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { custodyApi, branchApi, authApi, employeeApi } from '@/lib/aams/services';
import type { CustodyDay, CustodyExpense } from '@/types/aams';
import {
  CustodyReceiptGalleryGrid,
  CustodyReceiptImage,
  CustodyReceiptLightbox,
  type CustodyReceiptItem
} from '@/components/aams/custody-receipt-gallery';
import {
  Banknote,
  Calendar,
  Camera,
  ClipboardList,
  FileText,
  Fuel,
  History,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Loader2,
  Maximize2,
  Plus,
  Receipt,
  Trash2,
  Wallet,
  Wifi,
  Wrench,
  X
} from 'lucide-react';

type CategoryKey = 'fuel' | 'license' | 'spare_parts' | 'advance' | 'internet_advance' | 'other';

const CARD_SURFACE =
  'rounded-[22px] border border-border bg-card shadow-[0_2px_12px_-4px_rgba(20,20,22,0.06)] dark:shadow-none';

const CATEGORIES: Array<{
  key: CategoryKey;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  pastelBg: string;
  barColor: string;
  pillCls: string;
}> = [
  {
    key: 'fuel',
    label: 'وقود',
    icon: Fuel,
    pastelBg: 'bg-[#fef3c7] dark:bg-amber-500/20',
    barColor: 'bg-amber-500',
    pillCls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
  },
  {
    key: 'spare_parts',
    label: 'قطع غيار',
    icon: Wrench,
    pastelBg: 'bg-[#f3e8ff] dark:bg-purple-500/20',
    barColor: 'bg-purple-500',
    pillCls: 'bg-purple-500/15 text-purple-800 dark:text-purple-300'
  },
  {
    key: 'advance',
    label: 'سلفة',
    icon: Banknote,
    pastelBg: 'bg-[#e0e7ff] dark:bg-indigo-500/20',
    barColor: 'bg-indigo-500',
    pillCls: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300'
  },
  {
    key: 'internet_advance',
    label: 'سلفة نت',
    icon: Wifi,
    pastelBg: 'bg-[#e0f2fe] dark:bg-sky-500/20',
    barColor: 'bg-sky-500',
    pillCls: 'bg-sky-500/15 text-sky-800 dark:text-sky-300'
  },
  {
    key: 'license',
    label: 'رخصة',
    icon: FileText,
    pastelBg: 'bg-[#ffedd5] dark:bg-orange-500/20',
    barColor: 'bg-[#e15200]',
    pillCls: 'bg-orange-500/15 text-orange-800 dark:text-orange-300'
  },
  {
    key: 'other',
    label: 'مصاريف أخرى',
    icon: ClipboardList,
    pastelBg: 'bg-[#dcfce7] dark:bg-emerald-500/20',
    barColor: 'bg-emerald-500',
    pillCls: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
  }
];

function getCategoryMeta(catKey?: string) {
  const normalized = String(catKey || 'other').toLowerCase().trim();
  return CATEGORIES.find((c) => c.key === normalized) || CATEGORIES[CATEGORIES.length - 1];
}

function money(n: number): string {
  const num = Number(n || 0);
  return Number.isInteger(num)
    ? num.toLocaleString('en-US')
    : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function errMsg(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: string } }; message?: string };
  return e?.response?.data?.error || e?.message || fallback;
}

export default function CustodyPage() {
  const queryClient = useQueryClient();
  const todayStr = useMemo(() => formatRiyadh(new Date(), 'yyyy-MM-dd'), []);
  const amountRef = useRef<HTMLInputElement>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  const [branchId, setBranchId] = useState<string | null>(() => getAdminUser()?.branch_id ?? null);
  const isSuperAdmin = !getAdminUser()?.branch_id;

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CategoryKey>('ALL');
  const [onlyWithImages, setOnlyWithImages] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'gallery'>('list');

  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [extraSheetOpen, setExtraSheetOpen] = useState(false);
  const [openDaySheetOpen, setOpenDaySheetOpen] = useState(false);

  const [openAmount, setOpenAmount] = useState('');
  const [extraAmount, setExtraAmount] = useState('');

  const [activeCategory, setActiveCategory] = useState<CategoryKey>('fuel');
  const [expAmount, setExpAmount] = useState('');
  const [expDetail, setExpDetail] = useState('');
  const [expImageUrl, setExpImageUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [lightboxState, setLightboxState] = useState<{
    items: CustodyReceiptItem[];
    index: number;
  } | null>(null);

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => authApi.me(),
    staleTime: 10_000,
    refetchOnWindowFocus: true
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

  // Auto-select first branch for Super Admin so the page opens immediately with live data
  useEffect(() => {
    if (isSuperAdmin && !branchId && branchesQuery.data && branchesQuery.data.length > 0) {
      setBranchId(branchesQuery.data[0].id);
    }
  }, [isSuperAdmin, branchId, branchesQuery.data]);

  const custodyQuery = useQuery({
    queryKey: ['custody', branchId],
    queryFn: () => custodyApi.list(branchId ?? undefined),
    enabled: Boolean(branchId),
    staleTime: 5000,
    refetchInterval: 10000,
    refetchOnWindowFocus: true
  });

  const days = useMemo(() => custodyQuery.data ?? [], [custodyQuery.data]);
  const todayDay = useMemo(() => days.find((d) => d.date === todayStr) ?? null, [days, todayStr]);

  // Keep selectedDate valid (default to today if open, else latest day)
  useEffect(() => {
    if (days.length === 0) return;
    const exists = days.some((d) => d.date === selectedDate);
    if (!exists) {
      setSelectedDate(todayDay ? todayDay.date : days[0].date);
    }
  }, [days, selectedDate, todayDay]);

  const activeDay: CustodyDay | null = useMemo(() => {
    return days.find((d) => d.date === selectedDate) ?? todayDay ?? days[0] ?? null;
  }, [days, selectedDate, todayDay]);

  const latestDay = days[0] ?? null;
  const carriedBalance = todayDay ? todayDay.opening_balance : (latestDay?.closing_balance ?? 0);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['custody', branchId] });

  const createDayMut = useMutation({
    mutationFn: (added: number) =>
      custodyApi.create({ date: todayStr, added_amount: added, branch_id: branchId ?? undefined }),
    onSuccess: () => {
      toast.success('تم فتح عهدة اليوم بنجاح');
      setOpenAmount('');
      setOpenDaySheetOpen(false);
      setSelectedDate(todayStr);
      invalidate();
    },
    onError: (err) => toast.error(errMsg(err, 'فشل فتح العهدة'))
  });

  const addExtraMut = useMutation({
    mutationFn: (added: number) =>
      custodyApi.addAmount({
        custody_day_id: (activeDay ?? todayDay)!.id,
        added_amount: added,
        branch_id: branchId ?? undefined
      }),
    onSuccess: () => {
      toast.success('تمت إضافة المبلغ للعهدة');
      setExtraAmount('');
      setExtraSheetOpen(false);
      invalidate();
    },
    onError: (err) => toast.error(errMsg(err, 'فشل إضافة المبلغ'))
  });

  const addExpMut = useMutation({
    mutationFn: (day: CustodyDay) =>
      custodyApi.addExpense(day.id, {
        category: activeCategory,
        amount: Number(expAmount),
        recipient_name: expDetail.trim(),
        image_url: expImageUrl || undefined
      }),
    onSuccess: () => {
      toast.success('تم تسجيل المصروف بنجاح');
      setExpAmount('');
      setExpDetail('');
      setExpImageUrl('');
      setExpenseSheetOpen(false);
      invalidate();
    },
    onError: (err) => toast.error(errMsg(err, 'فشل إضافة المصروف'))
  });

  const delExpMut = useMutation({
    mutationFn: (id: string) => custodyApi.deleteExpense(id),
    onSuccess: () => {
      toast.success('تم حذف المصروف');
      invalidate();
    },
    onError: (err) => toast.error(errMsg(err, 'فشل الحذف'))
  });

  const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('يرجى اختيار صورة صالحة');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('حجم الصورة يجب ألا يتجاوز 5 ميجابايت');
      return;
    }
    try {
      setUploadingReceipt(true);
      const uploadedUrl = await employeeApi.uploadImage(file, 'personal');
      if (uploadedUrl) {
        setExpImageUrl(uploadedUrl);
        toast.success('تم إرفاق صورة الإيصال');
      }
    } catch {
      toast.error('تعذر رفع الصورة');
    } finally {
      setUploadingReceipt(false);
      if (receiptInputRef.current) receiptInputRef.current.value = '';
    }
  };

  const activeExpenses = useMemo(() => activeDay?.expenses ?? [], [activeDay]);

  const imagesCount = useMemo(
    () => activeExpenses.filter((e) => Boolean(e.image_url?.trim())).length,
    [activeExpenses]
  );

  const filteredExpenses = useMemo(() => {
    return activeExpenses.filter((e) => {
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
      if (onlyWithImages && !e.image_url?.trim()) return false;
      return true;
    });
  }, [activeExpenses, categoryFilter, onlyWithImages]);

  const galleryItems: CustodyReceiptItem[] = useMemo(() => {
    return filteredExpenses
      .filter((e) => Boolean(e.image_url?.trim()))
      .map((e) => {
        const cat = getCategoryMeta(e.category);
        const timeStr = e.created_at ? formatRiyadh(new Date(e.created_at), 'HH:mm') : '';
        return {
          id: e.id,
          src: e.image_url!,
          title: e.recipient_name && e.recipient_name !== '—' ? e.recipient_name : cat.label,
          subtitle: [
            cat.label,
            e.created_by_name ? `بواسطة ${e.created_by_name}` : '',
            timeStr
          ]
            .filter(Boolean)
            .join(' · '),
          amount: Number(e.amount || 0),
          isPositive: false,
          categoryLabel: cat.label,
          categoryPillCls: cat.pillCls,
          metaText: [e.created_by_name || 'مسجل', timeStr].filter(Boolean).join(' · '),
          canDelete: true,
          onDelete: () => delExpMut.mutate(e.id)
        };
      });
  }, [filteredExpenses, delExpMut]);

  const openReceiptById = (expenseId: string) => {
    const idx = galleryItems.findIndex((item) => item.id === expenseId);
    if (idx >= 0) {
      setLightboxState({ items: galleryItems, index: idx });
    }
  };

  // Compute category breakdown dynamically from expenses so all categories (including internet_advance) are accurate
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    activeExpenses.forEach((e) => {
      const key = e.category || 'other';
      const cur = map.get(key) || { total: 0, count: 0 };
      cur.total += Number(e.amount || 0);
      cur.count += 1;
      map.set(key, cur);
    });
    const grandTotal = Math.max(
      1,
      activeExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0)
    );

    return CATEGORIES.map((cat) => {
      const item = map.get(cat.key) || { total: 0, count: 0 };
      return {
        ...cat,
        total: item.total,
        count: item.count,
        pct: Math.round((item.total / grandTotal) * 100)
      };
    }).filter((c) => c.count > 0);
  }, [activeExpenses]);

  const totalPool = activeDay ? Number(activeDay.opening_balance) + Number(activeDay.added_amount) : 0;
  const spentPct =
    activeDay && totalPool > 0
      ? Math.min(100, Math.round((Number(activeDay.total_expenses) / totalPool) * 100))
      : 0;

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col gap-4' dir='rtl'>
        {/* Top Executive Brand-Orange Balance Hero Card */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={cn(CARD_SURFACE, 'overflow-hidden border-0')}
        >
          <div className='relative overflow-hidden bg-gradient-to-br from-[#ff7a29] via-[#e15200] to-[#b53d00] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-6 sm:pb-7'>
            {/* Subtle architectural dot grid */}
            <div
              className='pointer-events-none absolute inset-0 opacity-[0.1]'
              style={{
                backgroundImage:
                  'radial-gradient(circle at 15% 20%, #ffffff 1px, transparent 1px), radial-gradient(circle at 85% 75%, #ffffff 1px, transparent 1px)',
                backgroundSize: '28px 28px'
              }}
            />

            {/* Top Row: Branch Pills + Quick Actions */}
            <div className='relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3'>
              <div className='flex flex-wrap items-center gap-2.5'>
                <div className='flex size-9 items-center justify-center rounded-xl bg-white/15'>
                  <Wallet className='size-4 text-white' strokeWidth={2.2} />
                </div>
                <h1 className='text-base font-black text-white sm:text-lg'>العهد المالية</h1>

                {isSuperAdmin && (branchesQuery.data ?? []).length > 0 && (
                  <div className='inline-flex items-center gap-0.5 rounded-full bg-black/15 p-1'>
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
                              layoutId='custody-branch-pill'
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

              <div className='flex flex-wrap items-center gap-2'>
                {activeDay?.ledger_image_url && (
                  <button
                    type='button'
                    onClick={() =>
                      setLightboxState({
                        items: [
                          {
                            id: `ledger-${activeDay.id}`,
                            src: activeDay.ledger_image_url!,
                            title: `صورة دفتر العهدة — ${activeDay.date}`,
                            amount: Number(activeDay.closing_balance || 0),
                            isPositive: true,
                            categoryLabel: 'دفتر العهدة'
                          }
                        ],
                        index: 0
                      })
                    }
                    className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/25'
                  >
                    <ImageIcon className='size-3.5' />
                    <span>صورة الدفتر</span>
                  </button>
                )}

                <DashboardLink
                  href='/dashboard/custody/logs'
                  className='inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/25'
                >
                  <History className='size-3.5' />
                  <span>سجل الحركة</span>
                </DashboardLink>

                {!todayDay ? (
                  <button
                    type='button'
                    onClick={() => setOpenDaySheetOpen(true)}
                    className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#c94700] transition-colors hover:bg-white/90'
                  >
                    <Plus className='size-3.5' />
                    <span>فتح عهدة اليوم</span>
                  </button>
                ) : (
                  <>
                    <button
                      type='button'
                      onClick={() => setExtraSheetOpen(true)}
                      className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/25'
                    >
                      <Plus className='size-3.5' />
                      <span>عهدة إضافية</span>
                    </button>
                    <button
                      type='button'
                      onClick={() => {
                        setExpenseSheetOpen(true);
                        setTimeout(() => amountRef.current?.focus(), 180);
                      }}
                      className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#c94700] transition-colors hover:bg-white/90'
                    >
                      <Receipt className='size-3.5' />
                      <span>إضافة مصروف</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Balance Display + Animated Metrics */}
            {custodyQuery.isLoading ? (
              <div className='relative z-10 grid grid-cols-2 gap-4 sm:grid-cols-4'>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className='h-14 animate-pulse rounded-2xl bg-white/15' />
                ))}
              </div>
            ) : activeDay ? (
              <div className='relative z-10 flex flex-col gap-5'>
                <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
                  <div>
                    <span className='block text-xs font-semibold text-white/80'>
                      الرصيد المتبقي ({activeDay.date === todayStr ? 'اليوم' : activeDay.date})
                    </span>
                    <div className='mt-1 flex items-baseline gap-2'>
                      <span className='font-mono text-3xl font-black tracking-tight tabular-nums text-white sm:text-4xl'>
                        <CorbelCount value={Math.round(activeDay.closing_balance)} duration={0.55} />
                      </span>
                      <span className='text-sm font-bold text-white/80'>ر.س</span>
                    </div>
                  </div>

                  {/* Compact Spent Progress */}
                  <div className='w-full max-w-xs space-y-1.5'>
                    <div className='flex items-center justify-between text-[11px] font-bold text-white/85'>
                      <span>نسبة الصرف من المتاح</span>
                      <span className='font-mono'>{spentPct}%</span>
                    </div>
                    <div className='h-2 w-full overflow-hidden rounded-full bg-black/20'>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${spentPct}%` }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className='h-full rounded-full bg-white'
                      />
                    </div>
                  </div>
                </div>

                {/* Hairline 3-Metric Strip */}
                <div className='grid grid-cols-3 gap-3 border-t border-white/20 pt-4'>
                  <div>
                    <span className='block text-[11px] font-semibold text-white/75'>باقي أمس</span>
                    <span className='font-mono text-base font-extrabold tabular-nums text-white sm:text-lg'>
                      {money(activeDay.opening_balance)}{' '}
                      <span className='font-sans text-[11px] font-medium text-white/75'>ر.س</span>
                    </span>
                  </div>
                  <div>
                    <span className='block text-[11px] font-semibold text-white/75'>
                      عهدة اليوم
                    </span>
                    <span className='font-mono text-base font-extrabold tabular-nums text-white sm:text-lg'>
                      +{money(activeDay.added_amount)}{' '}
                      <span className='font-sans text-[11px] font-medium text-white/75'>ر.س</span>
                    </span>
                  </div>
                  <div>
                    <span className='block text-[11px] font-semibold text-white/75'>
                      إجمالي المصاريف
                    </span>
                    <span className='font-mono text-base font-extrabold tabular-nums text-white sm:text-lg'>
                      -{money(activeDay.total_expenses)}{' '}
                      <span className='font-sans text-[11px] font-medium text-white/75'>ر.س</span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className='relative z-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-black/15 p-4'>
                <div>
                  <p className='text-sm font-extrabold text-white'>لم يتم فتح عهدة اليوم بعد</p>
                  <p className='mt-0.5 text-xs text-white/80'>
                    {todayStr} · الباقي المرحّل من أمس:{' '}
                    <strong className='font-mono'>{money(carriedBalance)} ر.س</strong>
                  </p>
                </div>
                <button
                  type='button'
                  onClick={() => setOpenDaySheetOpen(true)}
                  className='inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-white px-5 text-xs font-extrabold text-[#c94700] hover:bg-white/90'
                >
                  <Plus className='size-4' />
                  <span>فتح عهدة اليوم</span>
                </button>
              </div>
            )}
          </div>
        </motion.section>

        {/* Horizontal Day Switcher Strip (Today + Recent Days) */}
        {days.length > 0 && (
          <div className='flex items-center gap-2 overflow-x-auto pb-1'>
            <Calendar className='size-4 shrink-0 text-muted-foreground' />
            <div className='inline-flex items-center gap-1 rounded-full bg-muted p-1'>
              {days.slice(0, 12).map((d) => {
                const active = activeDay?.id === d.id;
                const label = d.date === todayStr ? `اليوم (${d.date.slice(5)})` : d.date.slice(5);
                return (
                  <button
                    key={d.id}
                    type='button'
                    onClick={() => {
                      setSelectedDate(d.date);
                      setCategoryFilter('ALL');
                    }}
                    className={cn(
                      'relative min-h-8 shrink-0 cursor-pointer rounded-full px-3.5 py-1 font-mono text-xs font-bold transition-colors',
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='custody-day-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                      />
                    )}
                    <span className='relative z-10'>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main 2-Column Dashboard Workspace (8 cols Expenses + Receipts / 4 cols Breakdown) */}
        {custodyQuery.isLoading ? (
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-12'>
            <Skeleton className='h-72 rounded-[22px] lg:col-span-8' />
            <Skeleton className='h-72 rounded-[22px] lg:col-span-4' />
          </div>
        ) : activeDay ? (
          <div className='grid flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-12'>
            {/* Main Column (8 cols): Expenses List with Receipt Thumbnails */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className={cn(CARD_SURFACE, 'flex flex-col p-5 lg:col-span-8')}
            >
              {/* Header + Filter Pills */}
              <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
                <div className='flex items-center gap-2.5'>
                  <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                    <Receipt className='size-4' strokeWidth={2.2} />
                  </div>
                  <div>
                    <h2 className='text-[15px] font-extrabold text-foreground'>
                      المصاريف والإيصالات ({filteredExpenses.length})
                    </h2>
                  </div>
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  {/* View Mode Switcher: List vs Visual Receipts Gallery */}
                  <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
                    <button
                      type='button'
                      onClick={() => setViewMode('list')}
                      className={cn(
                        'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                        viewMode === 'list'
                          ? 'text-white dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {viewMode === 'list' && (
                        <motion.span
                          layoutId='custody-view-mode-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                        />
                      )}
                      <List className='relative z-10 size-3.5' />
                      <span className='relative z-10'>قائمة</span>
                    </button>
                    <button
                      type='button'
                      onClick={() => setViewMode('gallery')}
                      className={cn(
                        'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                        viewMode === 'gallery'
                          ? 'text-white dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {viewMode === 'gallery' && (
                        <motion.span
                          layoutId='custody-view-mode-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                        />
                      )}
                      <LayoutGrid className='relative z-10 size-3.5' />
                      <span className='relative z-10'>
                        معرض الفواتير{imagesCount > 0 ? ` (${imagesCount})` : ''}
                      </span>
                    </button>
                  </div>

                  {viewMode === 'list' && imagesCount > 0 && (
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
                      <span>بصور فقط ({imagesCount})</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Category Filter Pills */}
              {activeExpenses.length > 0 && (
                <div className='mb-4 flex flex-wrap items-center gap-1.5'>
                  <button
                    type='button'
                    onClick={() => setCategoryFilter('ALL')}
                    className={cn(
                      'h-8 cursor-pointer rounded-full px-3 text-xs font-bold transition-colors',
                      categoryFilter === 'ALL'
                        ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                        : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    الكل ({activeExpenses.length})
                  </button>
                  {categoryBreakdown.map((cat) => {
                    const active = categoryFilter === cat.key;
                    return (
                      <button
                        key={cat.key}
                        type='button'
                        onClick={() => setCategoryFilter(active ? 'ALL' : cat.key)}
                        className={cn(
                          'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                          active
                            ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                            : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                        )}
                      >
                        <span>{cat.label}</span>
                        <span className='font-mono opacity-75'>{cat.count}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Expenses Content: Visual Receipts Gallery OR Detailed List with Large Previews */}
              {viewMode === 'gallery' ? (
                <CustodyReceiptGalleryGrid
                  items={galleryItems}
                  onSelectIndex={(idx) => setLightboxState({ items: galleryItems, index: idx })}
                  emptyTitle='لا توجد فواتير مصوّرة في هذا اليوم'
                  emptySubtitle='عند إرفاق صور الفواتير للمصاريف ستظهر هنا في معرض واضح وقابل للتكبير'
                />
              ) : filteredExpenses.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/80 bg-muted/20 py-14 text-center'>
                  <Receipt className='size-7 text-muted-foreground/40' />
                  <p className='text-xs font-bold text-muted-foreground'>
                    {activeExpenses.length === 0
                      ? 'لا توجد مصاريف مسجلة في هذا اليوم'
                      : 'لا توجد مصاريف مطابقة للفلتر'}
                  </p>
                </div>
              ) : (
                <div className='divide-y divide-border/50'>
                  <AnimatePresence initial={false}>
                    {filteredExpenses.map((e: CustodyExpense, idx: number) => {
                      const cat = getCategoryMeta(e.category);
                      const CatIcon = cat.icon;
                      const hasImg = Boolean(e.image_url?.trim());
                      const timeStr = e.created_at
                        ? formatRiyadh(new Date(e.created_at), 'HH:mm')
                        : '';

                      return (
                        <motion.div
                          key={e.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{
                            duration: 0.25,
                            delay: Math.min(idx * 0.03, 0.24),
                            ease: [0.22, 1, 0.36, 1]
                          }}
                          className='flex items-center justify-between gap-3 py-3.5'
                        >
                          <div className='flex min-w-0 items-center gap-3.5'>
                            {/* Large Crisp Receipt Photo Preview OR Category Pastel Icon */}
                            {hasImg ? (
                              <button
                                type='button'
                                onClick={() => openReceiptById(e.id)}
                                className='group relative h-20 w-28 shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-border/80 bg-muted shadow-xs transition-all hover:border-[#e15200]/60 hover:shadow-md'
                                title='اضغط لعرض وتكبير الفاتورة'
                              >
                                <CustodyReceiptImage
                                  src={e.image_url!}
                                  alt={e.recipient_name || cat.label}
                                  className='size-full transition-transform duration-300 group-hover:scale-105'
                                />
                                <span className='absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100'>
                                  <span className='inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold backdrop-blur-xs'>
                                    <Maximize2 className='size-3' />
                                    معاينة
                                  </span>
                                </span>
                              </button>
                            ) : (
                              <div
                                className={cn(
                                  'flex size-12 shrink-0 items-center justify-center rounded-2xl text-[#212121] dark:text-[#f5f5f5]',
                                  cat.pastelBg
                                )}
                              >
                                <CatIcon className='size-5' strokeWidth={2.2} />
                              </div>
                            )}

                            <div className='min-w-0'>
                              <div className='flex flex-wrap items-center gap-1.5'>
                                <span className='truncate text-sm font-extrabold text-foreground'>
                                  {e.recipient_name && e.recipient_name !== '—'
                                    ? e.recipient_name
                                    : cat.label}
                                </span>
                                <span
                                  className={cn(
                                    'rounded-full px-2 py-0.5 text-[10px] font-bold',
                                    cat.pillCls
                                  )}
                                >
                                  {cat.label}
                                </span>
                                {hasImg && (
                                  <button
                                    type='button'
                                    onClick={() => openReceiptById(e.id)}
                                    className='inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ffe2ce]/80 px-2 py-0.5 text-[10px] font-bold text-[#c94700] transition-colors hover:bg-[#e15200] hover:text-white dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'
                                  >
                                    <ImageIcon className='size-2.5' />
                                    عرض الفاتورة
                                  </button>
                                )}
                              </div>

                              <p className='mt-1 truncate text-[11px] font-medium text-muted-foreground'>
                                {e.created_by_name ? e.created_by_name : 'مسجل'}
                                {timeStr ? ` · ${timeStr}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className='flex shrink-0 items-center gap-2.5'>
                            <div className='text-left'>
                              <span className='block font-mono text-sm font-black tabular-nums text-rose-600 dark:text-rose-400'>
                                -{money(e.amount)}
                              </span>
                              <span className='block text-[10px] font-semibold text-muted-foreground'>
                                ر.س
                              </span>
                            </div>

                            <button
                              type='button'
                              disabled={delExpMut.isPending}
                              onClick={() => delExpMut.mutate(e.id)}
                              title='حذف المصروف'
                              className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                            >
                              <Trash2 className='size-3.5' />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </motion.section>

            {/* Side Column (4 cols): Animated Category Breakdown */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className={cn(CARD_SURFACE, 'flex flex-col p-5 lg:col-span-4')}
            >
              <div className='mb-4 flex items-center gap-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                  <ClipboardList className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>توزيع المصاريف</h2>
              </div>

              {categoryBreakdown.length === 0 ? (
                <p className='py-8 text-center text-xs font-semibold text-muted-foreground'>
                  لا توجد مصاريف لعرض التوزيع
                </p>
              ) : (
                <div className='space-y-3.5'>
                  {categoryBreakdown.map((cat) => {
                    const CatIcon = cat.icon;
                    const active = categoryFilter === cat.key;
                    return (
                      <button
                        key={cat.key}
                        type='button'
                        onClick={() => setCategoryFilter(active ? 'ALL' : cat.key)}
                        className={cn(
                          'w-full cursor-pointer rounded-2xl border p-3 text-right transition-colors',
                          active
                            ? 'border-foreground/40 bg-muted/60'
                            : 'border-border/70 bg-muted/25 hover:bg-muted/50'
                        )}
                      >
                        <div className='mb-2 flex items-center justify-between gap-2'>
                          <div className='flex items-center gap-2'>
                            <div
                              className={cn(
                                'flex size-7 items-center justify-center rounded-lg text-[#212121] dark:text-[#f5f5f5]',
                                cat.pastelBg
                              )}
                            >
                              <CatIcon className='size-3.5' strokeWidth={2.2} />
                            </div>
                            <span className='text-xs font-extrabold text-foreground'>
                              {cat.label}
                            </span>
                            <span className='font-mono text-[10px] font-bold text-muted-foreground'>
                              ({cat.count})
                            </span>
                          </div>
                          <span className='font-mono text-xs font-black tabular-nums text-foreground'>
                            {money(cat.total)} ر.س
                          </span>
                        </div>
                        <div className='h-1.5 w-full overflow-hidden rounded-full bg-background'>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.max(6, cat.pct)}%` }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className={cn('h-full rounded-full', cat.barColor)}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.section>
          </div>
        ) : null}
      </div>

      {/* Left-Sliding Sheet: Add Expense (with Receipt Photo Upload) */}
      <Sheet open={expenseSheetOpen} onOpenChange={setExpenseSheetOpen}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>إضافة مصروف جديد</SheetTitle>
            <SheetDescription>
              تسجيل مصروف على عهدة {activeDay?.date || todayStr} مع إمكانية إرفاق صورة الإيصال
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-5 overflow-y-auto py-5'>
            <div className='space-y-2'>
              <Label className='text-xs font-bold text-muted-foreground'>التصنيف</Label>
              <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const active = activeCategory === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type='button'
                      onClick={() => setActiveCategory(cat.key)}
                      className={cn(
                        'flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors',
                        active
                          ? 'border-[#212121] bg-[#212121] text-white dark:border-[#f5f5f5] dark:bg-[#f5f5f5] dark:text-[#141416]'
                          : 'border-border bg-muted/30 text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Icon className='size-3.5' />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='exp-amount' className='text-xs font-bold text-muted-foreground'>
                المبلغ (ريال)
              </Label>
              <Input
                ref={amountRef}
                id='exp-amount'
                type='number'
                inputMode='decimal'
                min='0'
                placeholder='مثال: 50'
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                className='h-11 rounded-xl font-mono text-base font-extrabold md:text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='exp-detail' className='text-xs font-bold text-muted-foreground'>
                التفاصيل / المستلم
              </Label>
              <Input
                id='exp-detail'
                type='text'
                placeholder='اسم المندوب أو وصف المصروف'
                value={expDetail}
                onChange={(e) => setExpDetail(e.target.value)}
                className='h-11 rounded-xl text-base md:text-sm'
              />
            </div>

            <div className='space-y-2'>
              <Label className='text-xs font-bold text-muted-foreground'>
                صورة الإيصال (اختياري)
              </Label>
              <input
                ref={receiptInputRef}
                type='file'
                accept='image/*'
                className='hidden'
                onChange={handleReceiptFileChange}
              />
              {expImageUrl ? (
                <div className='relative overflow-hidden rounded-2xl border border-border bg-muted/30 p-2'>
                  <CustodyReceiptImage
                    src={expImageUrl}
                    alt='صورة الإيصال'
                    className='h-40 w-full rounded-xl object-contain'
                  />
                  <button
                    type='button'
                    onClick={() => setExpImageUrl('')}
                    className='absolute top-3 left-3 flex size-8 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-700'
                  >
                    <X className='size-4' />
                  </button>
                </div>
              ) : (
                <button
                  type='button'
                  disabled={uploadingReceipt}
                  onClick={() => receiptInputRef.current?.click()}
                  className='flex h-24 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border bg-muted/20 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground'
                >
                  {uploadingReceipt ? (
                    <Loader2 className='size-5 animate-spin' />
                  ) : (
                    <Camera className='size-5' />
                  )}
                  <span>{uploadingReceipt ? 'جاري رفع الصورة...' : 'اضغط لرفع صورة الإيصال'}</span>
                </button>
              )}
            </div>
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1 rounded-full'
              onClick={() => setExpenseSheetOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              variant='brand'
              className='min-h-11 flex-1 rounded-full font-bold'
              disabled={addExpMut.isPending || !activeDay}
              onClick={() => {
                const v = Number(expAmount);
                if (!v || v <= 0) {
                  toast.error('يرجى إدخال مبلغ صحيح');
                  amountRef.current?.focus();
                  return;
                }
                if (activeDay) addExpMut.mutate(activeDay);
              }}
            >
              {addExpMut.isPending ? 'جاري الحفظ...' : 'تسجيل المصروف'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Left-Sliding Sheet: Open Today's Custody */}
      <Sheet open={openDaySheetOpen} onOpenChange={setOpenDaySheetOpen}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>فتح عهدة اليوم</SheetTitle>
            <SheetDescription>
              {todayStr} — الباقي من أمس ({money(carriedBalance)} ر.س) يُرحَّل تلقائياً
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 py-5'>
            <div className='space-y-1.5'>
              <Label htmlFor='open-amount' className='text-xs font-bold text-muted-foreground'>
                مبلغ اليوم الجديد (ريال)
              </Label>
              <Input
                id='open-amount'
                type='number'
                inputMode='decimal'
                min='0'
                placeholder='مثال: 500'
                value={openAmount}
                onChange={(e) => setOpenAmount(e.target.value)}
                className='h-11 rounded-xl font-mono text-base font-extrabold md:text-sm'
              />
            </div>
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1 rounded-full'
              onClick={() => setOpenDaySheetOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              variant='brand'
              className='min-h-11 flex-1 rounded-full font-bold'
              disabled={createDayMut.isPending}
              onClick={() => {
                const v = Number(openAmount);
                if (openAmount.trim() === '' || isNaN(v) || v < 0) {
                  toast.error('يرجى إدخال مبلغ صحيح');
                  return;
                }
                createDayMut.mutate(v);
              }}
            >
              {createDayMut.isPending ? 'جاري الفتح...' : 'فتح العهدة'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Left-Sliding Sheet: Add Extra Custody */}
      <Sheet open={extraSheetOpen} onOpenChange={setExtraSheetOpen}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>إضافة عهدة إضافية</SheetTitle>
            <SheetDescription>إضافة مبلغ إضافي على عهدة {activeDay?.date}</SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 py-5'>
            <div className='space-y-1.5'>
              <Label htmlFor='extra-amount' className='text-xs font-bold text-muted-foreground'>
                المبلغ الإضافي (ريال)
              </Label>
              <Input
                id='extra-amount'
                type='number'
                inputMode='decimal'
                min='1'
                placeholder='مثال: 300'
                value={extraAmount}
                onChange={(e) => setExtraAmount(e.target.value)}
                className='h-11 rounded-xl font-mono text-base font-extrabold md:text-sm'
              />
            </div>
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1 rounded-full'
              onClick={() => setExtraSheetOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              variant='brand'
              className='min-h-11 flex-1 rounded-full font-bold'
              disabled={addExtraMut.isPending}
              onClick={() => {
                const v = Number(extraAmount);
                if (!v || v <= 0) {
                  toast.error('يرجى إدخال مبلغ صحيح');
                  return;
                }
                addExtraMut.mutate(v);
              }}
            >
              {addExtraMut.isPending ? 'جاري الإضافة...' : 'إضافة المبلغ'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Full-Featured Album Lightbox (Next/Prev, Keyboard, Zoom, Filmstrip) */}
      <CustodyReceiptLightbox
        items={lightboxState?.items ?? []}
        activeIndex={lightboxState?.index ?? null}
        onChangeIndex={(index) =>
          setLightboxState((prev) => (prev ? { ...prev, index } : null))
        }
        onClose={() => setLightboxState(null)}
      />
    </PageContainer>
  );
}
