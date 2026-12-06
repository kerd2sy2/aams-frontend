'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { getAdminUser } from '@/lib/aams/auth';
import { hasPermission, isExecutiveAdmin } from '@/lib/aams/permissions';
import { auditApi } from '@/lib/aams/services';
import type { AuditLog } from '@/types/aams';
import { toast } from 'sonner';
import { Trash2, RefreshCw } from 'lucide-react';
import { AuditLogsList } from '@/components/aams/audit-logs/audit-logs-list';
import { AuditDeleteDialogs } from '@/components/aams/audit-logs/audit-delete-dialogs';

export default function AuditLogsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search] = usePageSearch('ابحث في سجل التدقيق بالاسم، الإجراء، أو IP...');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);

  const [singleDeleteId, setSingleDeleteId] = useState<string | null>(null);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);

  const admin = getAdminUser();
  const isSuperOrAdmin = isExecutiveAdmin(admin);
  const canAccessAuditLogs = isSuperOrAdmin || hasPermission('audit_logs.view', admin);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['audit-logs', page],
    queryFn: () => auditApi.getLogs(page, 20),
    enabled: canAccessAuditLogs
  });

  const filteredData = useMemo(() => {
    if (!data?.data) return [];
    if (!search.trim()) return data.data;
    return data.data.filter((log: AuditLog) =>
      smartMatch(search, log.admin_name, log.action, log.details, log.ip_address)
    );
  }, [data, search]);

  const total = data?.total ?? 0;
  const limit = data?.limit ?? 20;
  const totalPages = Math.ceil(total / limit);

  useEffect(() => {
    if (!canAccessAuditLogs) {
      router.replace('/dashboard');
    }
  }, [canAccessAuditLogs, router]);

  if (!canAccessAuditLogs) {
    return null;
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredData.map((log: AuditLog) => log.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isAllSelected = filteredData.length > 0 && selectedIds.length === filteredData.length;

  const handleDeleteSingle = async () => {
    if (!singleDeleteId) return;
    try {
      setIsDeleting(true);
      await auditApi.deleteLog(singleDeleteId);
      toast.success('تم حذف سجل العملية نهائياً من قاعدة البيانات');
      setSingleDeleteId(null);
      setSelectedIds((prev) => prev.filter((id) => id !== singleDeleteId));
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'تعذر حذف سجل العملية');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      setIsDeleting(true);
      await auditApi.bulkDeleteLogs(selectedIds);
      toast.success(`تم حذف ${selectedIds.length} سجل نهائياً من قاعدة البيانات`);
      setSelectedIds([]);
      setIsBulkDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'تعذر حذف السجلات المحددة');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClearAll = async () => {
    try {
      setIsDeleting(true);
      await auditApi.clearAllLogs();
      toast.success('تم مسح وتفريغ سجل العمليات والرقابة بالكامل نهائياً');
      setSelectedIds([]);
      setIsClearAllOpen(false);
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'تعذر تفريغ سجل العمليات');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <PageContainer
      pageTitle='سجل العمليات والرقابة'
      pageDescription='توثيق لجميع عمليات المشرفين ونشاطات النظام مع إمكانية الإدارة والحذف'
      pageHeaderAction={
        <div className='flex items-center gap-2 flex-wrap'>
          <div className='bg-muted/60 flex items-center gap-3 rounded-2xl px-4 py-2 border'>
            <Icons.history className='text-violet-500 size-4' />
            <span className='text-muted-foreground text-xs font-medium'>الإجمالي:</span>
            <Badge variant='secondary' className='px-2.5 text-xs font-bold tabular-nums'>
              {total}
            </Badge>
            <span className='text-muted-foreground text-xs'>عملية</span>
          </div>

          <Button
            variant='outline'
            size='sm'
            onClick={() => refetch()}
            disabled={isLoading}
            className='h-9 px-3 gap-1.5 font-bold'
          >
            <RefreshCw className={cn('size-3.5', isLoading && 'animate-spin')} />
            تحديث
          </Button>

          {total > 0 && (
            <Button
              variant='destructive'
              size='sm'
              onClick={() => setIsClearAllOpen(true)}
              className='h-9 px-3 gap-1.5 font-bold shadow-xs bg-rose-600 hover:bg-rose-700 text-white'
            >
              <Trash2 className='size-3.5' />
              مسح السجل بالكامل (نهائياً)
            </Button>
          )}
        </div>
      }
    >
      <div className='flex flex-col gap-4' dir='rtl'>
        {selectedIds.length > 0 && (
          <div className='flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-2.5 dark:border-rose-800 dark:bg-rose-950/40'>
            <span className='px-2 text-xs font-bold text-rose-700 dark:text-rose-300'>
              تم تحديد {selectedIds.length} سجل
            </span>
            <Button
              variant='destructive'
              size='sm'
              onClick={() => setIsBulkDeleteOpen(true)}
              disabled={isDeleting}
              className='gap-1 bg-rose-600 text-xs font-bold text-white hover:bg-rose-700'
            >
              <Trash2 className='size-3.5' />
              حذف المحدد نهائياً
            </Button>
          </div>
        )}

        <AuditLogsList
          isLoading={isLoading}
          logs={filteredData}
          selectedIds={selectedIds}
          isAllSelected={isAllSelected}
          onSelectAll={handleSelectAll}
          onToggleSelect={handleToggleSelect}
          onRequestSingleDelete={setSingleDeleteId}
          page={page}
          total={total}
          totalPages={totalPages}
          onPrevPage={() => setPage((p) => Math.max(1, p - 1))}
          onNextPage={() => setPage((p) => p + 1)}
        />
      </div>

      <AuditDeleteDialogs
        singleDeleteId={singleDeleteId}
        onCloseSingleDelete={() => setSingleDeleteId(null)}
        onConfirmSingleDelete={handleDeleteSingle}
        isBulkDeleteOpen={isBulkDeleteOpen}
        onBulkDeleteOpenChange={setIsBulkDeleteOpen}
        selectedCount={selectedIds.length}
        onConfirmBulkDelete={handleBulkDelete}
        isClearAllOpen={isClearAllOpen}
        onClearAllOpenChange={setIsClearAllOpen}
        totalCount={total}
        onConfirmClearAll={handleClearAll}
        isDeleting={isDeleting}
      />
    </PageContainer>
  );
}
