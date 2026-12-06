'use client';

import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { authApi, branchApi, employeeApi, inventoryApi } from '@/lib/aams/services';
import { getAdminUser } from '@/lib/aams/auth';
import { smartMatch } from '@/lib/aams/smart-search';
import type {
  Branch,
  Employee,
  InventoryItem,
  InventoryTransaction,
  PurchaseInvoice
} from '@/types/aams';

export const TX_PAGE_SIZE = 25;
export const INV_PAGE_SIZE = 20;

export type InventoryActiveTab = 'items' | 'purchases' | 'transactions';
export type InventoryItemFilter = 'all' | 'oil' | 'spare_part' | 'low';

function errorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: string } }; message?: string };
  return e?.response?.data?.error || e?.message || fallback;
}

export function formatSar(val: number): string {
  return Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export function useInventoryPage() {
  const queryClient = useQueryClient();
  const [headerSearch] = usePageSearch('ابحث بالصنف، الباركود، المورد، أو رقم الفاتورة...');

  const [branchId, setBranchId] = useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<InventoryActiveTab>('items');
  const [itemFilter, setItemFilter] = useState<InventoryItemFilter>('all');

  const [itemSheetOpen, setItemSheetOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [stockTarget, setStockTarget] = useState<{
    item: InventoryItem;
    action: 'add' | 'remove';
  } | null>(null);
  const [purchaseSheetOpen, setPurchaseSheetOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<PurchaseInvoice | null>(null);

  const [deleteItemTarget, setDeleteItemTarget] = useState<InventoryItem | null>(null);
  const [deleteInvoiceTarget, setDeleteInvoiceTarget] = useState<PurchaseInvoice | null>(null);
  const [deleteTxTarget, setDeleteTxTarget] = useState<InventoryTransaction | null>(null);

  const [purchasePage, setPurchasePage] = useState(1);
  const [txPage, setTxPage] = useState(1);
  const [txItemFilter, setTxItemFilter] = useState('all');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'in' | 'out'>('all');

  useEffect(() => {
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
    staleTime: 60_000
  });

  useEffect(() => {
    if (meQuery.data?.branch_id) {
      setBranchId(meQuery.data.branch_id);
      setIsSuperAdmin(false);
    }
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

  return {
    branchId,
    setBranchId,
    isSuperAdmin,
    branches,
    employees,
    branchNameById,
    activeTab,
    setActiveTab,
    itemFilter,
    setItemFilter,
    itemSheetOpen,
    setItemSheetOpen,
    editingItem,
    setEditingItem,
    stockTarget,
    setStockTarget,
    purchaseSheetOpen,
    setPurchaseSheetOpen,
    previewInvoice,
    setPreviewInvoice,
    deleteItemTarget,
    setDeleteItemTarget,
    deleteInvoiceTarget,
    setDeleteInvoiceTarget,
    deleteTxTarget,
    setDeleteTxTarget,
    purchasePage,
    setPurchasePage,
    txPage,
    setTxPage,
    txItemFilter,
    setTxItemFilter,
    txTypeFilter,
    setTxTypeFilter,
    allItems,
    filteredItems,
    itemsLoading: itemsQuery.isLoading,
    purchases,
    purchasesTotal,
    purchasesTotalPages,
    purchasesLoading: purchasesQuery.isLoading,
    transactions,
    txTotal,
    txTotalPages,
    txLoading: txQuery.isLoading,
    txFetching: txQuery.isFetching,
    kpis,
    isRefreshing,
    invalidateAll,
    createItemMut,
    updateItemMut,
    deleteItemMut,
    stockMut,
    createPurchaseMut,
    deletePurchaseMut,
    deleteTxMut
  };
}
