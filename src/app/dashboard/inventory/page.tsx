'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { Button } from '@/components/ui/button';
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
import { NativeSelect } from '@/components/ui/native-select';
import { CorbelCount } from '@/components/ui/corbel-sales-dashboard';
import { InventoryItemSheet } from '@/components/aams/inventory/inventory-item-sheet';
import { InventoryStockSheet } from '@/components/aams/inventory/inventory-stock-sheet';
import {
  InventoryPurchaseSheet,
  InvoicePreviewDialog
} from '@/components/aams/inventory/inventory-purchase-sheet';
import { inventoryApi, branchApi, employeeApi, authApi } from '@/lib/aams/services';
import { getAdminUser } from '@/lib/aams/auth';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { smartMatch } from '@/lib/aams/smart-search';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { cn } from '@/lib/utils';
import type {
  Branch,
  Employee,
  InventoryItem,
  InventoryTransaction,
  PurchaseInvoice
} from '@/types/aams';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Eye,
  History,
  Minus,
  Package,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Trash2,
  Wrench
} from 'lucide-react';

const CARD_SURFACE =
  'rounded-[22px] border border-border bg-card shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none';

const TX_PAGE_SIZE = 25;
const INV_PAGE_SIZE = 20;

type ActiveTab = 'items' | 'purchases' | 'transactions';
type ItemTypeFilter = 'all' | 'oil' | 'spare_part' | 'low';

function errorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: string } }; message?: string };
  return e?.response?.data?.error || e?.message || fallback;
}

function formatSar(val: number): string {
  return Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const [headerSearch] = usePageSearch('ابحث بالصنف، الباركود، المورد، أو رقم الفاتورة...');

  const [branchId, setBranchId] = useState<string | null>(() => getAdminUser()?.branch_id ?? null);
  const isSuperAdmin = !getAdminUser()?.branch_id;

  const [activeTab, setActiveTab] = useState<ActiveTab>('items');
  const [itemFilter, setItemFilter] = useState<ItemTypeFilter>('all');

  // Sheets & Modals
  const [itemSheetOpen, setItemSheetOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [stockTarget, setStockTarget] = useState<{
    item: InventoryItem;
    action: 'add' | 'remove';
  } | null>(null);
  const [purchaseSheetOpen, setPurchaseSheetOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<PurchaseInvoice | null>(null);

  // Delete targets
  const [deleteItemTarget, setDeleteItemTarget] = useState<InventoryItem | null>(null);
  const [deleteInvoiceTarget, setDeleteInvoiceTarget] = useState<PurchaseInvoice | null>(null);
  const [deleteTxTarget, setDeleteTxTarget] = useState<InventoryTransaction | null>(null);

  // Pagination & sub-filters
  const [purchasePage, setPurchasePage] = useState(1);
  const [txPage, setTxPage] = useState(1);
  const [txItemFilter, setTxItemFilter] = useState('all');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'in' | 'out'>('all');

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => authApi.me(),
    staleTime: 60_000
  });

  useEffect(() => {
    if (meQuery.data?.branch_id) setBranchId(meQuery.data.branch_id);
  }, [meQuery.data]);

  const branchesQuery = useQuery<Branch[]>({
    queryKey: ['branches'],
    queryFn: () => branchApi.getAll(),
    staleTime: 60_000
  });
  const branches = useMemo(() => branchesQuery.data ?? [], [branchesQuery.data]);

  const employeesQuery = useQuery<{ data: Employee[] }>({
    queryKey: ['all-employees-cache'],
    queryFn: () => employeeApi.getAll({ limit: 1000 }),
    staleTime: 5 * 60_000
  });
  const employees = useMemo(() => employeesQuery.data?.data ?? [], [employeesQuery.data]);

  const branchNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of branches) map.set(b.id, b.name);
    return map;
  }, [branches]);

  useEffect(() => {
    setPurchasePage(1);
    setTxPage(1);
  }, [branchId, txItemFilter, txTypeFilter, headerSearch]);

  // Queries
  const itemsQuery = useQuery<InventoryItem[]>({
    queryKey: ['inventory-items', branchId],
    queryFn: () => inventoryApi.getItems(undefined, branchId ?? undefined),
    staleTime: 10_000
  });
  const allItems = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data]);

  const purchasesQuery = useQuery({
    queryKey: ['inventory-purchases', branchId, purchasePage, headerSearch],
    queryFn: () =>
      inventoryApi.getPurchases({
        branch_id: branchId ?? undefined,
        search: activeTab === 'purchases' && headerSearch.trim() ? headerSearch.trim() : undefined,
        page: purchasePage,
        limit: INV_PAGE_SIZE
      }),
    placeholderData: keepPreviousData,
    staleTime: 10_000
  });
  const purchases = useMemo(() => purchasesQuery.data?.data ?? [], [purchasesQuery.data]);
  const purchasesTotal = purchasesQuery.data?.total ?? 0;
  const purchasesTotalPages = Math.max(1, Math.ceil(purchasesTotal / INV_PAGE_SIZE));

  const txQuery = useQuery({
    queryKey: ['inventory-transactions', branchId, txItemFilter, txTypeFilter, txPage],
    queryFn: () =>
      inventoryApi.getTransactions({
        branch_id: branchId ?? undefined,
        item_id: txItemFilter === 'all' ? undefined : txItemFilter,
        type: txTypeFilter === 'all' ? undefined : txTypeFilter,
        page: txPage,
        limit: TX_PAGE_SIZE
      }),
    placeholderData: keepPreviousData,
    staleTime: 10_000
  });
  const transactions = useMemo(() => txQuery.data?.data ?? [], [txQuery.data]);
  const txTotal = txQuery.data?.total ?? 0;
  const txTotalPages = Math.max(1, Math.ceil(txTotal / TX_PAGE_SIZE));

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['inventory-items'] });
    queryClient.invalidateQueries({ queryKey: ['inventory-purchases'] });
    queryClient.invalidateQueries({ queryKey: ['inventory-transactions'] });
  };

  // KPI Metrics
  const kpis = useMemo(() => {
    let oilQty = 0;
    let lowCount = 0;
    for (const item of allItems) {
      if (item.type === 'oil') oilQty += Number(item.quantity || 0);
      if (Number(item.quantity || 0) <= Number(item.min_alert || 5)) lowCount++;
    }
    return {
      itemsCount: allItems.length,
      oilQty,
      lowCount,
      purchasesTotal
    };
  }, [allItems, purchasesTotal]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    const q = headerSearch.trim();
    return allItems.filter((item) => {
      if (itemFilter === 'oil' && item.type !== 'oil') return false;
      if (itemFilter === 'spare_part' && item.type !== 'spare_part') return false;
      if (itemFilter === 'low' && Number(item.quantity || 0) > Number(item.min_alert || 5)) {
        return false;
      }
      if (q) {
        return smartMatch(q, item.name, item.barcode, item.unit, item.notes);
      }
      return true;
    });
  }, [allItems, itemFilter, headerSearch]);

  // Mutations
  const createItemMut = useMutation({
    mutationFn: inventoryApi.createItem,
    onSuccess: () => {
      toast.success('تم إضافة الصنف بنجاح');
      setItemSheetOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(errorMessage(err, 'تعذر إضافة الصنف'))
  });

  const updateItemMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InventoryItem> }) =>
      inventoryApi.updateItem(id, data),
    onSuccess: () => {
      toast.success('تم تحديث الصنف بنجاح');
      setEditingItem(null);
      setItemSheetOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error(errorMessage(err, 'تعذر تحديث الصنف'))
  });

  const deleteItemMut = useMutation({
    mutationFn: (id: string) => inventoryApi.deleteItem(id),
    onSuccess: () => {
      toast.success('تم حذف الصنف بنجاح');
      setDeleteItemTarget(null);
      invalidateAll();
    },
    onError: (err) => toast.error(errorMessage(err, 'تعذر حذف الصنف'))
  });

  const stockMut = useMutation({
    mutationFn: (payload: {
      item_id: string;
      action: 'add' | 'remove';
      quantity: number;
      branch_id?: string;
      employee_id?: string;
      notes?: string;
    }) => {
      if (payload.action === 'add') {
        return inventoryApi.addStock({
          item_id: payload.item_id,
          type: 'in',
          quantity: payload.quantity,
          branch_id: payload.branch_id,
          notes: payload.notes
        });
      }
      return inventoryApi.removeStock({
        item_id: payload.item_id,
        type: 'out',
        quantity: payload.quantity,
        branch_id: payload.branch_id,
        employee_id: payload.employee_id,
        notes: payload.notes
      });
    },
    onSuccess: (_, vars) => {
      toast.success(vars.action === 'add' ? 'تم توريد الكمية بنجاح' : 'تم صرف الكمية بنجاح');
      setStockTarget(null);
      invalidateAll();
    },
    onError: (err) => toast.error(errorMessage(err, 'تعذر تسجيل حركة المخزن'))
  });

  const createPurchaseMut = useMutation({
    mutationFn: inventoryApi.createPurchase,
    onSuccess: () => {
      toast.success('تم حفظ فاتورة المشتريات وترحيل الكميات للمخزن');
      setPurchaseSheetOpen(false);
      setActiveTab('purchases');
      invalidateAll();
    },
    onError: (err) => toast.error(errorMessage(err, 'تعذر حفظ فاتورة المشتريات'))
  });

  const deletePurchaseMut = useMutation({
    mutationFn: (id: string) => inventoryApi.deletePurchase(id),
    onSuccess: () => {
      toast.success('تم حذف الفاتورة وعكس كمياتها من المخزن');
      setDeleteInvoiceTarget(null);
      invalidateAll();
    },
    onError: (err) => toast.error(errorMessage(err, 'تعذر حذف الفاتورة'))
  });

  const deleteTxMut = useMutation({
    mutationFn: (id: string) => inventoryApi.deleteTransaction(id),
    onSuccess: () => {
      toast.success('تم حذف الحركة وتحديث رصيد المخزن');
      setDeleteTxTarget(null);
      invalidateAll();
    },
    onError: (err) => toast.error(errorMessage(err, 'تعذر حذف الحركة'))
  });

  const isRefreshing = itemsQuery.isFetching || purchasesQuery.isFetching || txQuery.isFetching;

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col gap-5' dir='rtl'>
        {/* Clean Minimal Page Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <div className='flex size-10 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Package className='size-5' strokeWidth={2.2} />
            </div>
            <div>
              <h1 className='text-lg font-black tracking-tight text-foreground'>
                المخزون وقطع الغيار
              </h1>
              <p className='text-xs font-medium text-muted-foreground'>
                إدارة الأصناف، رصيد الزيوت، فواتير المشتريات، وسجل التوريد والصرف
              </p>
            </div>

            {isSuperAdmin && branches.length > 0 && (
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
                      layoutId='inv-branch-pill'
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                    />
                  )}
                  <span className='relative z-10'>كل الفروع</span>
                </button>
                {branches.map((b) => {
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
                          layoutId='inv-branch-pill'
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

          {/* Primary Actions */}
          <div className='flex flex-wrap items-center gap-2'>
            <button
              type='button'
              onClick={invalidateAll}
              disabled={isRefreshing}
              title='تحديث البيانات'
              className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:opacity-60'
            >
              <RefreshCw className={cn('size-3.5', isRefreshing && 'animate-spin')} />
            </button>

            <Button
              type='button'
              variant='outline'
              onClick={() => setPurchaseSheetOpen(true)}
              className='h-9 gap-1.5 rounded-full px-4 text-xs font-bold'
            >
              <Receipt className='size-3.5' />
              <span>فاتورة مشتريات</span>
            </Button>

            <Button
              type='button'
              variant='brand'
              onClick={() => {
                setEditingItem(null);
                setItemSheetOpen(true);
              }}
              className='h-9 gap-1.5 rounded-full px-4 text-xs font-extrabold'
            >
              <Plus className='size-4' />
              <span>إضافة صنف</span>
            </Button>
          </div>
        </div>

        {/* 4 Clean Corbel Bento KPI Cards */}
        <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              setActiveTab('items');
              setItemFilter('all');
            }}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>إجمالي الأصناف</span>
              <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-foreground'>
                <CorbelCount value={kpis.itemsCount} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Package className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>

          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              setActiveTab('items');
              setItemFilter('oil');
            }}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>رصيد الزيوت</span>
              <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-sky-600 dark:text-sky-400'>
                <CorbelCount value={kpis.oilQty} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
              <Droplet className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>

          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              setActiveTab('items');
              setItemFilter('low');
            }}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>تنبيهات النفاد</span>
              <span
                className={cn(
                  'mt-1 block font-mono text-2xl font-black tabular-nums',
                  kpis.lowCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'
                )}
              >
                <CorbelCount value={kpis.lowCount} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe4e6] text-[#212121] dark:bg-rose-500/20 dark:text-[#f5f5f5]'>
              <AlertTriangle className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>

          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setActiveTab('purchases')}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>فواتير المشتريات</span>
              <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-foreground'>
                <CorbelCount value={kpis.purchasesTotal} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
              <Receipt className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>
        </div>

        {/* Main Unified Card with Sliding Tabs */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className={cn(CARD_SURFACE, 'flex flex-1 flex-col overflow-hidden')}
        >
          {/* Single Integrated Toolbar */}
          <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5'>
            {/* Primary 3 Tabs */}
            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              {(
                [
                  { id: 'items', label: `الأصناف والأرصدة (${allItems.length})`, icon: Package },
                  { id: 'purchases', label: `فواتير المشتريات (${purchasesTotal})`, icon: Receipt },
                  { id: 'transactions', label: `سجل الحركات (${txTotal})`, icon: History }
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type='button'
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'relative inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold transition-colors',
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='inv-main-tab-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                      />
                    )}
                    <Icon className='relative z-10 size-3.5' />
                    <span className='relative z-10'>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Contextual Right-Side Sub-Filters */}
            {activeTab === 'items' && (
              <div className='inline-flex items-center gap-1'>
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'oil', label: 'زيوت' },
                    { id: 'spare_part', label: 'قطع غيار' },
                    { id: 'low', label: 'قارب النفاد' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type='button'
                    onClick={() => setItemFilter(opt.id)}
                    className={cn(
                      'h-8 cursor-pointer rounded-full px-3 text-xs font-bold transition-colors',
                      itemFilter === opt.id
                        ? 'bg-[#ffe2ce] text-[#c94700] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'
                        : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'transactions' && (
              <div className='flex flex-wrap items-center gap-2'>
                <NativeSelect
                  value={txItemFilter}
                  onChange={(e) => setTxItemFilter(e.target.value)}
                  className='h-8 w-44 rounded-full text-xs'
                >
                  <option value='all'>كل الأصناف</option>
                  {allItems.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name}
                    </option>
                  ))}
                </NativeSelect>
                <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-0.5'>
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'in', label: 'وارد' },
                      { id: 'out', label: 'صرف' }
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type='button'
                      onClick={() => setTxTypeFilter(opt.id)}
                      className={cn(
                        'h-7 cursor-pointer rounded-full px-2.5 text-[11px] font-bold transition-colors',
                        txTypeFilter === opt.id
                          ? 'bg-card text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* TAB 1: ITEMS & STOCK */}
          {activeTab === 'items' && (
            <div>
              {itemsQuery.isLoading ? (
                <div className='space-y-3 p-5'>
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className='h-14 w-full rounded-xl' />
                  ))}
                </div>
              ) : filteredItems.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-3 px-5 py-16 text-center'>
                  <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/50'>
                    <Package className='size-6' />
                  </div>
                  <p className='text-sm font-extrabold text-foreground'>لا توجد أصناف مطابقة</p>
                  <Button
                    type='button'
                    variant='brand'
                    size='sm'
                    className='rounded-full'
                    onClick={() => {
                      setEditingItem(null);
                      setItemSheetOpen(true);
                    }}
                  >
                    <Plus className='me-1 size-4' />
                    إضافة صنف جديد
                  </Button>
                </div>
              ) : (
                <div className='overflow-x-auto'>
                  <table className='w-full border-collapse text-right'>
                    <thead>
                      <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
                        <th className='px-5 py-3'>الصنف</th>
                        <th className='px-4 py-3'>التصنيف</th>
                        <th className='px-4 py-3'>الرصيد الحالي</th>
                        <th className='px-4 py-3'>حد التنبيه</th>
                        <th className='px-4 py-3'>الحالة</th>
                        <th className='px-4 py-3 text-center'>توريد / صرف</th>
                        <th className='px-4 py-3 text-center'>إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-border/50 text-sm'>
                      {filteredItems.map((item) => {
                        const qty = Number(item.quantity || 0);
                        const minAlert = Number(item.min_alert || 5);
                        const isOut = qty <= 0;
                        const isLow = qty > 0 && qty <= minAlert;
                        const isOil = item.type === 'oil';

                        return (
                          <tr key={item.id} className='transition-colors hover:bg-muted/30'>
                            <td className='px-5 py-3.5'>
                              <div className='flex items-center gap-3'>
                                <div
                                  className={cn(
                                    'flex size-9 shrink-0 items-center justify-center rounded-xl text-[#212121] dark:text-[#f5f5f5]',
                                    isOil
                                      ? 'bg-[#e0f2fe] dark:bg-sky-500/20'
                                      : 'bg-[#f3e8ff] dark:bg-purple-500/20'
                                  )}
                                >
                                  {isOil ? (
                                    <Droplet className='size-4' strokeWidth={2.2} />
                                  ) : (
                                    <Wrench className='size-4' strokeWidth={2.2} />
                                  )}
                                </div>
                                <div className='min-w-0'>
                                  <p className='truncate font-extrabold text-foreground'>
                                    {item.name}
                                  </p>
                                  {(item.barcode || item.notes) && (
                                    <p className='mt-0.5 truncate font-mono text-[11px] text-muted-foreground'>
                                      {item.barcode ? `#${item.barcode}` : ''}
                                      {item.barcode && item.notes ? ' · ' : ''}
                                      {item.notes || ''}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className='px-4 py-3.5 whitespace-nowrap'>
                              <span
                                className={cn(
                                  'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                                  isOil
                                    ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                                    : 'bg-purple-500/12 text-purple-700 dark:text-purple-300'
                                )}
                              >
                                {isOil ? 'زيوت محرك' : 'قطع غيار'}
                              </span>
                            </td>

                            <td className='px-4 py-3.5 whitespace-nowrap'>
                              <span
                                className={cn(
                                  'font-mono text-base font-black tabular-nums',
                                  isOut
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : isLow
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-foreground'
                                )}
                              >
                                {qty.toLocaleString('en-US')}
                              </span>
                              <span className='ms-1 text-xs font-semibold text-muted-foreground'>
                                {item.unit || 'وحدة'}
                              </span>
                            </td>

                            <td className='px-4 py-3.5 font-mono text-xs font-bold whitespace-nowrap text-muted-foreground'>
                              {minAlert} {item.unit || ''}
                            </td>

                            <td className='px-4 py-3.5 whitespace-nowrap'>
                              {isOut ? (
                                <span className='inline-flex rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300'>
                                  نفد الرصيد
                                </span>
                              ) : isLow ? (
                                <span className='inline-flex rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                                  منخفض
                                </span>
                              ) : (
                                <span className='inline-flex rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                                  متوفر
                                </span>
                              )}
                            </td>

                            <td className='px-4 py-3.5 text-center whitespace-nowrap'>
                              <div className='inline-flex items-center gap-1.5'>
                                <button
                                  type='button'
                                  onClick={() => setStockTarget({ item, action: 'add' })}
                                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-500/12 px-3 text-[11px] font-extrabold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white dark:text-emerald-300'
                                >
                                  <Plus className='size-3' />
                                  <span>توريد</span>
                                </button>
                                <button
                                  type='button'
                                  onClick={() => setStockTarget({ item, action: 'remove' })}
                                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#ffe2ce]/80 px-3 text-[11px] font-extrabold text-[#c94700] transition-colors hover:bg-[#e15200] hover:text-white dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'
                                >
                                  <Minus className='size-3' />
                                  <span>صرف</span>
                                </button>
                              </div>
                            </td>

                            <td className='px-4 py-3.5 text-center whitespace-nowrap'>
                              <div className='inline-flex items-center gap-1'>
                                <button
                                  type='button'
                                  onClick={() => {
                                    setEditingItem(item);
                                    setItemSheetOpen(true);
                                  }}
                                  title='تعديل الصنف'
                                  className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                                >
                                  <Pencil className='size-3.5' />
                                </button>
                                <button
                                  type='button'
                                  onClick={() => setDeleteItemTarget(item)}
                                  title='حذف الصنف'
                                  className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                                >
                                  <Trash2 className='size-3.5' />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PURCHASE INVOICES */}
          {activeTab === 'purchases' && (
            <div>
              {purchasesQuery.isLoading ? (
                <div className='space-y-3 p-5'>
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className='h-14 w-full rounded-xl' />
                  ))}
                </div>
              ) : purchases.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-3 px-5 py-16 text-center'>
                  <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/50'>
                    <Receipt className='size-6' />
                  </div>
                  <p className='text-sm font-extrabold text-foreground'>لا توجد فواتير مشتريات</p>
                  <Button
                    type='button'
                    variant='brand'
                    size='sm'
                    className='rounded-full'
                    onClick={() => setPurchaseSheetOpen(true)}
                  >
                    <Plus className='me-1 size-4' />
                    تسجيل فاتورة مشتريات
                  </Button>
                </div>
              ) : (
                <>
                  <div className='overflow-x-auto'>
                    <table className='w-full border-collapse text-right'>
                      <thead>
                        <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
                          <th className='px-5 py-3'>رقم الفاتورة</th>
                          <th className='px-4 py-3'>المورد</th>
                          <th className='px-4 py-3'>التاريخ</th>
                          <th className='px-4 py-3'>الأصناف</th>
                          <th className='px-4 py-3 text-left'>الإجمالي</th>
                          <th className='px-4 py-3 text-center'>إجراءات</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-border/50 text-sm'>
                        {purchases.map((inv) => (
                          <tr key={inv.id} className='transition-colors hover:bg-muted/30'>
                            <td className='px-5 py-3.5 font-mono text-xs font-black whitespace-nowrap text-foreground'>
                              #{inv.invoice_number}
                            </td>
                            <td className='px-4 py-3.5'>
                              <p className='font-extrabold text-foreground'>{inv.supplier_name}</p>
                              {inv.created_by_name && (
                                <p className='mt-0.5 text-[11px] text-muted-foreground'>
                                  بواسطة {inv.created_by_name}
                                </p>
                              )}
                            </td>
                            <td className='px-4 py-3.5 font-mono text-xs whitespace-nowrap text-muted-foreground'>
                              {inv.invoice_date
                                ? formatRiyadh(new Date(inv.invoice_date), 'yyyy-MM-dd')
                                : '—'}
                            </td>
                            <td className='px-4 py-3.5 whitespace-nowrap'>
                              <span className='rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-bold text-foreground'>
                                {(inv.items ?? []).length} أصناف
                              </span>
                            </td>
                            <td className='px-4 py-3.5 text-left whitespace-nowrap'>
                              <span className='font-mono text-sm font-black text-foreground'>
                                {formatSar(inv.total_amount)}
                              </span>
                              <span className='ms-1 text-[11px] font-semibold text-muted-foreground'>
                                ر.س
                              </span>
                            </td>
                            <td className='px-4 py-3.5 text-center whitespace-nowrap'>
                              <div className='inline-flex items-center gap-1'>
                                <button
                                  type='button'
                                  onClick={() => setPreviewInvoice(inv)}
                                  title='عرض تفاصيل الفاتورة'
                                  className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                                >
                                  <Eye className='size-4' />
                                </button>
                                <button
                                  type='button'
                                  onClick={() => setDeleteInvoiceTarget(inv)}
                                  title='حذف الفاتورة وعكس الرصيد'
                                  className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                                >
                                  <Trash2 className='size-3.5' />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {purchasesTotal > INV_PAGE_SIZE && (
                    <div className='flex items-center justify-between border-t border-border/70 bg-muted/20 px-5 py-3.5'>
                      <p className='text-xs font-semibold text-muted-foreground'>
                        صفحة <span className='font-mono font-bold text-foreground'>{purchasePage}</span> من{' '}
                        <span className='font-mono font-bold text-foreground'>{purchasesTotalPages}</span>
                      </p>
                      <div className='flex items-center gap-1.5'>
                        <button
                          type='button'
                          disabled={purchasePage <= 1}
                          onClick={() => setPurchasePage((p) => Math.max(1, p - 1))}
                          className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold disabled:opacity-45'
                        >
                          <ChevronRight className='size-3.5' />
                          السابق
                        </button>
                        <button
                          type='button'
                          disabled={purchasePage >= purchasesTotalPages}
                          onClick={() => setPurchasePage((p) => Math.min(purchasesTotalPages, p + 1))}
                          className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold disabled:opacity-45'
                        >
                          التالي
                          <ChevronLeft className='size-3.5' />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 3: TRANSACTIONS LEDGER */}
          {activeTab === 'transactions' && (
            <div>
              {txQuery.isLoading ? (
                <div className='space-y-3 p-5'>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} className='h-14 w-full rounded-xl' />
                  ))}
                </div>
              ) : transactions.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-2 px-5 py-16 text-center'>
                  <History className='size-8 text-muted-foreground/40' />
                  <p className='text-sm font-extrabold text-foreground'>لا توجد حركات مطابقة</p>
                </div>
              ) : (
                <>
                  <div className='overflow-x-auto'>
                    <table className='w-full border-collapse text-right'>
                      <thead>
                        <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
                          <th className='px-5 py-3'>النوع</th>
                          <th className='px-4 py-3'>الصنف</th>
                          <th className='px-4 py-3'>البيان والملاحظات</th>
                          <th className='px-4 py-3'>الفرع والوقت</th>
                          <th className='px-4 py-3 text-left'>الكمية</th>
                          <th className='w-14 px-4 py-3 text-center'>حذف</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-border/50 text-sm'>
                        {transactions.map((tx) => {
                          const isIn = tx.type === 'in';
                          const bName = tx.branch_id
                            ? branchNameById.get(tx.branch_id) || 'الفرع الأول'
                            : 'عام (بدون فرع)';
                          const timeStr = tx.created_at
                            ? formatRiyadh(new Date(tx.created_at), 'yyyy-MM-dd · HH:mm')
                            : '—';

                          return (
                            <tr key={tx.id} className='transition-colors hover:bg-muted/30'>
                              <td className='px-5 py-3.5 whitespace-nowrap'>
                                <span
                                  className={cn(
                                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                                    isIn
                                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-orange-500/12 text-orange-800 dark:text-orange-300'
                                  )}
                                >
                                  {isIn ? (
                                    <ArrowDownLeft className='size-3' />
                                  ) : (
                                    <ArrowUpRight className='size-3' />
                                  )}
                                  {isIn ? 'وارد' : 'صرف'}
                                </span>
                              </td>

                              <td className='px-4 py-3.5 font-extrabold whitespace-nowrap text-foreground'>
                                {tx.item?.name || 'صنف'}
                              </td>

                              <td className='max-w-[340px] px-4 py-3.5 text-xs font-medium text-muted-foreground'>
                                <p className='line-clamp-2'>{tx.notes || '—'}</p>
                              </td>

                              <td className='px-4 py-3.5 whitespace-nowrap'>
                                <p className='text-xs font-bold text-foreground'>{bName}</p>
                                <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                                  {timeStr}
                                </p>
                              </td>

                              <td className='px-4 py-3.5 text-left whitespace-nowrap'>
                                <span
                                  className={cn(
                                    'font-mono text-sm font-black tabular-nums',
                                    isIn
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  )}
                                >
                                  {isIn ? '+' : '-'}
                                  {tx.quantity}
                                </span>
                                <span className='ms-1 text-[11px] font-semibold text-muted-foreground'>
                                  {tx.item?.unit || ''}
                                </span>
                              </td>

                              <td className='px-4 py-3.5 text-center'>
                                <button
                                  type='button'
                                  onClick={() => setDeleteTxTarget(tx)}
                                  title='حذف الحركة وعكس تأثيرها'
                                  className='inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                                >
                                  <Trash2 className='size-3.5' />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {txTotal > TX_PAGE_SIZE && (
                    <div className='flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-5 py-3.5'>
                      <p className='text-xs font-semibold text-muted-foreground'>
                        عرض{' '}
                        <span className='font-mono font-bold text-foreground'>
                          {(txPage - 1) * TX_PAGE_SIZE + 1}–
                          {Math.min(txPage * TX_PAGE_SIZE, txTotal)}
                        </span>{' '}
                        من أصل <span className='font-mono font-bold text-foreground'>{txTotal}</span>{' '}
                        حركة
                      </p>
                      <div className='flex items-center gap-1.5'>
                        <button
                          type='button'
                          disabled={txPage <= 1 || txQuery.isFetching}
                          onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                          className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold disabled:opacity-45'
                        >
                          <ChevronRight className='size-3.5' />
                          السابق
                        </button>
                        <span className='px-2 font-mono text-xs font-extrabold'>
                          {txPage} / {txTotalPages}
                        </span>
                        <button
                          type='button'
                          disabled={txPage >= txTotalPages || txQuery.isFetching}
                          onClick={() => setTxPage((p) => Math.min(txTotalPages, p + 1))}
                          className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold disabled:opacity-45'
                        >
                          التالي
                          <ChevronLeft className='size-3.5' />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </motion.section>
      </div>

      {/* Modular Sheets & Dialogs */}
      <InventoryItemSheet
        open={itemSheetOpen}
        onOpenChange={(open) => {
          setItemSheetOpen(open);
          if (!open) setEditingItem(null);
        }}
        editingItem={editingItem}
        branches={branches}
        defaultBranchId={branchId ?? branches[0]?.id}
        isSubmitting={createItemMut.isPending || updateItemMut.isPending}
        onSubmitCreate={(payload) => createItemMut.mutate(payload)}
        onSubmitUpdate={(id, payload) => updateItemMut.mutate({ id, data: payload })}
      />

      <InventoryStockSheet
        target={stockTarget}
        onClose={() => setStockTarget(null)}
        branches={branches}
        employees={employees.filter((e) => !isAbscondedOrResigned(e))}
        defaultBranchId={branchId ?? branches[0]?.id}
        isSubmitting={stockMut.isPending}
        onSubmit={(payload) => stockMut.mutate(payload)}
      />

      <InventoryPurchaseSheet
        open={purchaseSheetOpen}
        onOpenChange={setPurchaseSheetOpen}
        items={allItems}
        branches={branches}
        defaultBranchId={branchId ?? branches[0]?.id}
        isSubmitting={createPurchaseMut.isPending}
        onSubmit={(payload) => createPurchaseMut.mutate(payload)}
      />

      <InvoicePreviewDialog
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
      />

      {/* Delete Item Confirmation */}
      <AlertDialog
        open={Boolean(deleteItemTarget)}
        onOpenChange={(open) => !open && setDeleteItemTarget(null)}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف الصنف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف الصنف «{deleteItemTarget?.name}» من المخزن؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={deleteItemMut.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteItemMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleteItemTarget) deleteItemMut.mutate(deleteItemTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deleteItemMut.isPending ? 'جاري الحذف...' : 'نعم، احذف الصنف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Purchase Invoice Confirmation */}
      <AlertDialog
        open={Boolean(deleteInvoiceTarget)}
        onOpenChange={(open) => !open && setDeleteInvoiceTarget(null)}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف فاتورة المشتريات</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف الفاتورة رقم #{deleteInvoiceTarget?.invoice_number} وعكس الكميات الواردة منها
              تلقائياً من رصيد المخزن.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={deletePurchaseMut.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletePurchaseMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleteInvoiceTarget) deletePurchaseMut.mutate(deleteInvoiceTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deletePurchaseMut.isPending ? 'جاري الحذف...' : 'نعم، احذف الفاتورة'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Stock Transaction Confirmation */}
      <AlertDialog
        open={Boolean(deleteTxTarget)}
        onOpenChange={(open) => !open && setDeleteTxTarget(null)}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف حركة المخزن</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف هذه الحركة ({deleteTxTarget?.type === 'in' ? 'وارد' : 'صرف'}{' '}
              {deleteTxTarget?.quantity} {deleteTxTarget?.item?.unit || ''}) وإعادة احتساب رصيد
              الصنف تلقائياً.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={deleteTxMut.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteTxMut.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleteTxTarget) deleteTxMut.mutate(deleteTxTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deleteTxMut.isPending ? 'جاري الحذف...' : 'نعم، احذف الحركة'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
