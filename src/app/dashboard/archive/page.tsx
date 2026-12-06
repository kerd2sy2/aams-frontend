'use client';

import React, { useEffect, useState, useMemo } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Archive, RotateCcw, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { archiveApi, branchApi } from '@/lib/aams/services';
import type { ArchivedItem, ArchiveStats, Branch } from '@/types/aams';
import { cn } from '@/lib/utils';
import { ArchiveStatsCards } from '@/components/aams/archive/archive-stats-cards';
import { ArchiveTable } from '@/components/aams/archive/archive-table';
import { ArchiveDeleteDialogs } from '@/components/aams/archive/archive-delete-dialogs';

const INITIAL_STATS: ArchiveStats = {
  total_employees: 0,
  total_vehicles: 0,
  total_branches: 0,
  total_documents: 0,
  total_work_sessions: 0,
  total_leaves: 0,
  total_maintenance: 0,
  total_violations: 0,
  total_tickets: 0,
  grand_total: 0
};

export default function ArchivePage() {
  const [items, setItems] = useState<ArchivedItem[]>([]);
  const [stats, setStats] = useState<ArchiveStats>(INITIAL_STATS);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchTerm] = usePageSearch('ابحث في الأرشيف بالاسم أو الرقم...');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<ArchivedItem | null>(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const fetchArchiveData = async () => {
    try {
      setLoading(true);
      const [archiveRes, branchesRes] = await Promise.allSettled([
        archiveApi.getArchived({
          type: activeTab,
          search: searchTerm.trim() || undefined,
          branch_id: selectedBranchId !== 'ALL' ? selectedBranchId : undefined,
          limit: 100
        }),
        branchApi.getAll()
      ]);

      if (archiveRes.status === 'fulfilled') {
        setItems(archiveRes.value.data || []);
        if (archiveRes.value.stats) {
          setStats(archiveRes.value.stats);
        }
      } else {
        toast.error('تعذر جلب سجلات الأرشيف من الخادم');
      }

      if (branchesRes.status === 'fulfilled') {
        setBranches(branchesRes.value);
      }
    } catch {
      toast.error('حدث خطأ أثناء تحميل بيانات الأرشيف');
    } finally {
      setLoading(false);
      setSelectedIds([]);
    }
  };

  useEffect(() => {
    fetchArchiveData();
  }, [activeTab, selectedBranchId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchArchiveData();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return items;
    return items.filter((item) =>
      smartMatch(searchTerm, item.title, item.subtitle, item.details, item.branch_name)
    );
  }, [items, searchTerm]);

  const handleRestore = async (item: ArchivedItem) => {
    try {
      setIsActionLoading(true);
      await archiveApi.restore(item.type, item.id);
      toast.success(`تم استرجاع «${item.title}» بنجاح وإعادته للنظام`);
      fetchArchiveData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'تعذر استرجاع العنصر');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsActionLoading(true);
      await archiveApi.permanentDelete(deleteTarget.type, deleteTarget.id);
      toast.success(`تم حذف «${deleteTarget.title}» نهائياً من قاعدة البيانات`);
      setDeleteTarget(null);
      fetchArchiveData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'تعذر الحذف النهائي');
    } finally {
      setIsActionLoading(false);
    }
  };

  const groupSelectedByType = () => {
    const selectedItems = items.filter((i) => selectedIds.includes(i.id));
    return selectedItems.reduce<Record<string, string[]>>((acc, item) => {
      if (!acc[item.type]) acc[item.type] = [];
      acc[item.type].push(item.id);
      return acc;
    }, {});
  };

  const handleBulkRestore = async () => {
    if (selectedIds.length === 0) return;
    try {
      setIsActionLoading(true);
      const typeGroups = groupSelectedByType();
      for (const [type, ids] of Object.entries(typeGroups)) {
        await archiveApi.bulkRestore(type, ids);
      }
      toast.success(`تم استرجاع ${selectedIds.length} عنصر بنجاح`);
      setSelectedIds([]);
      fetchArchiveData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'تعذر استرجاع بعض العناصر');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleBulkPermanentDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      setIsActionLoading(true);
      const typeGroups = groupSelectedByType();
      for (const [type, ids] of Object.entries(typeGroups)) {
        await archiveApi.bulkPermanentDelete(type, ids);
      }
      toast.success(`تم حذف ${selectedIds.length} عنصر نهائياً`);
      setSelectedIds([]);
      setIsBulkDeleteOpen(false);
      fetchArchiveData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'تعذر الحذف النهائي لبعض العناصر');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? filteredItems.map((i) => i.id) : []);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const isAllSelected = filteredItems.length > 0 && selectedIds.length === filteredItems.length;

  return (
    <PageContainer>
      <div className='space-y-6' dir='rtl'>
        {/* Header Banner */}
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-l from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden border border-slate-700'>
          <div className='absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none' />
          <div className='relative z-10 space-y-2'>
            <div className='inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-md text-slate-200'>
              <Archive className='size-3.5 text-amber-400' />
              <span>نظام الحماية والأرشفة الآمنة</span>
            </div>
            <h1 className='text-2xl sm:text-3xl font-black tracking-tight text-white'>
              الأرشيف والمحذوفات
            </h1>
            <p className='text-sm text-slate-300 max-w-xl leading-relaxed'>
              جميع العناصر المحذوفة في النظام يتم الاحتفاظ بها هنا بأمان. يمكنك استرجاع أي عنصر بضغطة
              زر أو حذفه نهائياً عند الحاجة.
            </p>
          </div>

          <div className='relative z-10 flex items-center gap-3'>
            <Button
              variant='outline'
              size='sm'
              onClick={fetchArchiveData}
              disabled={loading}
              className='bg-white/10 hover:bg-white/20 text-white border-white/20 backdrop-blur-md gap-2 h-10 px-4 font-bold'
            >
              <RefreshCw className={cn('size-4', loading && 'animate-spin')} />
              تحديث
            </Button>
          </div>
        </div>

        {/* Statistics Cards */}
        <ArchiveStatsCards stats={stats} activeTab={activeTab} onSelectTab={setActiveTab} />

        {/* Filter & Batch Actions Bar */}
        <div className='flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card p-4 rounded-2xl border shadow-xs'>
          <div className='flex flex-1 items-center gap-3 flex-wrap'>
            {branches.length > 0 && (
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className='h-10 px-3 rounded-xl border bg-background text-xs font-medium focus:ring-2 focus:ring-primary/20'
              >
                <option value='ALL'>جميع الفروع</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {selectedIds.length > 0 && (
            <div className='flex items-center gap-2 p-1.5 bg-primary/10 rounded-xl border border-primary/20 animate-in fade-in zoom-in-95'>
              <span className='text-xs font-bold px-2 text-primary'>
                تم تحديد {selectedIds.length} عنصر
              </span>
              <Button
                variant='default'
                size='sm'
                onClick={handleBulkRestore}
                disabled={isActionLoading}
                className='h-8 text-xs gap-1.5 font-bold shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white'
              >
                <RotateCcw className='size-3.5' />
                استرجاع المحدد
              </Button>
              <Button
                variant='destructive'
                size='sm'
                onClick={() => setIsBulkDeleteOpen(true)}
                disabled={isActionLoading}
                className='h-8 text-xs gap-1.5 font-bold shadow-xs'
              >
                <Trash2 className='size-3.5' />
                حذف نهائي للمحدد
              </Button>
            </div>
          )}
        </div>

        {/* Category Tabs & Table */}
        <ArchiveTable
          activeTab={activeTab}
          onTabChange={setActiveTab}
          stats={stats}
          loading={loading}
          items={filteredItems}
          searchTerm={searchTerm}
          selectedIds={selectedIds}
          isAllSelected={isAllSelected}
          isActionLoading={isActionLoading}
          onSelectAll={handleSelectAll}
          onToggleSelect={handleToggleSelect}
          onRestore={handleRestore}
          onRequestDelete={setDeleteTarget}
        />
      </div>

      <ArchiveDeleteDialogs
        deleteTarget={deleteTarget}
        onCloseSingle={() => setDeleteTarget(null)}
        onConfirmSingle={handlePermanentDelete}
        isBulkDeleteOpen={isBulkDeleteOpen}
        onBulkDeleteOpenChange={setIsBulkDeleteOpen}
        selectedCount={selectedIds.length}
        onConfirmBulk={handleBulkPermanentDelete}
        isActionLoading={isActionLoading}
      />
    </PageContainer>
  );
}
