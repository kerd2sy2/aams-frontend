'use client';

import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getAdminUser } from '@/lib/aams/auth';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { authApi, branchApi, custodyApi, employeeApi } from '@/lib/aams/services';
import type { CustodyDay } from '@/types/aams';
import type { CustodyReceiptItem } from '@/components/aams/custody-receipt-gallery';
import {
  CATEGORIES,
  errMsg,
  getCategoryMeta,
  type CategoryBreakdownItem,
  type CategoryKey
} from './custody-constants';

export function useCustodyPage() {
  const queryClient = useQueryClient();
  const amountRef = useRef<HTMLInputElement>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  const [todayStr, setTodayStr] = useState<string>('');
  const [branchId, setBranchId] = useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false);

  const [selectedDate, setSelectedDate] = useState<string>('');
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

  useEffect(() => {
    const today = formatRiyadh(new Date(), 'yyyy-MM-dd');
    setTodayStr(today);
    setSelectedDate((prev) => prev || today);
    const admin = getAdminUser();
    if (admin?.branch_id) {
      setBranchId(admin.branch_id);
      setIsSuperAdmin(false);
    } else {
      setIsSuperAdmin(true);
    }
  }, []);

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => authApi.me(),
    staleTime: 10_000,
    refetchOnWindowFocus: true
  });

  useEffect(() => {
    if (meQuery.data?.branch_id) {
      setBranchId(meQuery.data.branch_id);
      setIsSuperAdmin(false);
    }
  }, [meQuery.data]);

  const branchesQuery = useQuery({
    queryKey: ['branches'],
    queryFn: () => branchApi.getAll(),
    enabled: isSuperAdmin,
    staleTime: 30_000
  });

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
  const todayDay = useMemo(
    () => (todayStr ? (days.find((d) => d.date === todayStr) ?? null) : null),
    [days, todayStr]
  );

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
          subtitle: [cat.label, e.created_by_name ? `بواسطة ${e.created_by_name}` : '', timeStr]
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

  const categoryBreakdown: CategoryBreakdownItem[] = useMemo(() => {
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

  const totalPool = activeDay
    ? Number(activeDay.opening_balance) + Number(activeDay.added_amount)
    : 0;
  const spentPct =
    activeDay && totalPool > 0
      ? Math.min(100, Math.round((Number(activeDay.total_expenses) / totalPool) * 100))
      : 0;

  return {
    todayStr,
    amountRef,
    receiptInputRef,
    branchId,
    setBranchId,
    isSuperAdmin,
    branches: branchesQuery.data ?? [],
    isLoading: custodyQuery.isLoading,
    days,
    todayDay,
    activeDay,
    carriedBalance,
    selectedDate,
    setSelectedDate,
    categoryFilter,
    setCategoryFilter,
    onlyWithImages,
    setOnlyWithImages,
    viewMode,
    setViewMode,
    expenseSheetOpen,
    setExpenseSheetOpen,
    extraSheetOpen,
    setExtraSheetOpen,
    openDaySheetOpen,
    setOpenDaySheetOpen,
    openAmount,
    setOpenAmount,
    extraAmount,
    setExtraAmount,
    activeCategory,
    setActiveCategory,
    expAmount,
    setExpAmount,
    expDetail,
    setExpDetail,
    expImageUrl,
    setExpImageUrl,
    uploadingReceipt,
    handleReceiptFileChange,
    lightboxState,
    setLightboxState,
    activeExpenses,
    imagesCount,
    filteredExpenses,
    galleryItems,
    openReceiptById,
    categoryBreakdown,
    spentPct,
    createDayMut,
    addExtraMut,
    addExpMut,
    delExpMut
  };
}
