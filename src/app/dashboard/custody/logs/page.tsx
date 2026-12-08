'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { CustodyReceiptLightbox } from '@/components/aams/custody-receipt-gallery';
import { getAdminUser } from '@/lib/aams/auth';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { smartMatch } from '@/lib/aams/smart-search';
import { custodyApi, branchApi, authApi } from '@/lib/aams/services';
import type { CustodyLog } from '@/types/aams';
import {
  CATEGORY_NAMES,
  PAGE_SIZE,
  buildGalleryItems,
  errorMessage
} from '@/components/aams/custody-logs/custody-logs-constants';
import { CustodyLogsHeader } from '@/components/aams/custody-logs/custody-logs-header';
import { CustodyLogsKpis } from '@/components/aams/custody-logs/custody-logs-kpis';
import { CustodyLogsTable } from '@/components/aams/custody-logs/custody-logs-table';
import { CustodyLogDeleteDialog } from '@/components/aams/custody-logs/custody-log-delete-dialog';

export default function CustodyLogsPage() {
  const queryClient = useQueryClient();
  const [headerSearch] = usePageSearch('ابحث بالوصف، المستلم، اسم المستخدم، أو المبلغ...');

  const [hydrated, setHydrated] = useState(false);
  const [todayStr, setTodayStr] = useState('');
  const [yesterdayStr, setYesterdayStr] = useState('');
  const [branchId, setBranchId] = useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [actionType, setActionType] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'table' | 'gallery'>('table');
  const [deleteTarget, setDeleteTarget] = useState<CustodyLog | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    const now = new Date();
    const today = formatRiyadh(now, 'yyyy-MM-dd');
    const yesterday = formatRiyadh(new Date(now.getTime() - 24 * 60 * 60 * 1000), 'yyyy-MM-dd');
    const admin = getAdminUser();
    setTodayStr(today);
    setYesterdayStr(yesterday);
    setSelectedDate(today);
    setBranchId(admin?.branch_id ?? null);
    setIsSuperAdmin(!admin?.branch_id);
    setHydrated(true);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [branchId, selectedDate, actionType, category]);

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
    enabled: hydrated && isSuperAdmin,
    staleTime: 30_000
  });

  const logsQuery = useQuery({
    queryKey: ['custody-logs', branchId, selectedDate, actionType, category, page],
    queryFn: () =>
      custodyApi.getLogs({
        branch_id: branchId ?? undefined,
        date: selectedDate || undefined,
        action_type: actionType || undefined,
        category: category || undefined,
        page,
        limit: PAGE_SIZE
      }),
    enabled: hydrated,
    placeholderData: keepPreviousData,
    staleTime: 10_000
  });

  const rawLogs: CustodyLog[] = useMemo(() => logsQuery.data?.data ?? [], [logsQuery.data]);
  const totalRecords = logsQuery.data?.total ?? rawLogs.length;
  const totalPages = Math.max(
    1,
    logsQuery.data?.total_pages ?? Math.ceil(totalRecords / PAGE_SIZE)
  );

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

  const galleryItems = useMemo(
    () => buildGalleryItems(filteredLogs, setDeleteTarget),
    [filteredLogs]
  );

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

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col gap-5' dir='rtl'>
        <CustodyLogsHeader
          isSuperAdmin={isSuperAdmin}
          branches={branchesQuery.data ?? []}
          branchId={branchId}
          onBranchChange={setBranchId}
          todayStr={todayStr}
          yesterdayStr={yesterdayStr}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          isFetching={logsQuery.isFetching}
          onRefresh={() => logsQuery.refetch()}
        />

        <CustodyLogsKpis
          totalAddedCustody={totalAddedCustody}
          netExpenses={netExpenses}
          totalRecords={totalRecords}
          receiptsCount={galleryItems.length}
        />

        <CustodyLogsTable
          actionType={actionType}
          onActionTypeChange={setActionType}
          category={category}
          onCategoryChange={setCategory}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          isLoading={!hydrated || logsQuery.isLoading}
          isFetching={logsQuery.isFetching}
          isPlaceholderData={logsQuery.isPlaceholderData}
          isDeleting={deleteLogMut.isPending}
          filteredLogs={filteredLogs}
          galleryItems={galleryItems}
          selectedDate={selectedDate}
          onResetFilters={() => {
            setSelectedDate('');
            setActionType('');
            setCategory('');
          }}
          onOpenReceiptById={openReceiptById}
          onSelectLightboxIndex={setLightboxIndex}
          onRequestDelete={setDeleteTarget}
          page={page}
          totalPages={totalPages}
          totalRecords={totalRecords}
          onPageChange={setPage}
        />
      </div>

      <CustodyLogDeleteDialog
        deleteTarget={deleteTarget}
        isPending={deleteLogMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={(id) => deleteLogMut.mutate(id)}
      />

      <CustodyReceiptLightbox
        items={galleryItems}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </PageContainer>
  );
}
