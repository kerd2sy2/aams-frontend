'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { LayoutGrid, Plus, RefreshCw, Table2, Ticket } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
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
import { TableSkeleton } from '@/components/aams/skeletons';
import { ticketApi, employeeApi } from '@/lib/aams/services';
import { cn } from '@/lib/utils';
import type { SupportTicket, Employee } from '@/types/aams';
import { TICKET_STATUSES } from '@/components/aams/tickets/ticket-meta';
import { TicketWorkspaceSheet } from '@/components/aams/tickets/ticket-workspace-sheet';
import { TicketCreateSheet } from '@/components/aams/tickets/ticket-create-sheet';
import { TicketMetricsStrip } from '@/components/aams/tickets/ticket-metrics-strip';
import { TicketCardsGrid } from '@/components/aams/tickets/ticket-cards-grid';
import { TicketTableView } from '@/components/aams/tickets/ticket-table-view';

type ViewMode = 'cards' | 'table';

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>('OPEN');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [search] = usePageSearch('ابحث برقم التذكرة، اسم المندوب، رقم المفتاح، أو المشكلة...');

  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SupportTicket | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await ticketApi.getAll({ limit: 300 });
      setTickets(res.data || []);
    } catch {
      toast.error('فشل في جلب تذاكر الدعم');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchTickets();
    employeeApi
      .getAll({ limit: 500 })
      .then((res) => setEmployees(res.data || []))
      .catch(() => {});
  }, []);

  const counts = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    let closed = 0;
    for (const t of tickets) {
      if (t.status === 'OPEN') open++;
      else if (t.status === 'IN_PROGRESS') inProgress++;
      else if (t.status === 'RESOLVED') resolved++;
      else if (t.status === 'CLOSED') closed++;
    }
    return { open, inProgress, resolved, closed, total: tickets.length };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = search.trim();
    return tickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (q) {
        return smartMatch(
          q,
          t.ticket_number,
          t.subject,
          t.description,
          t.employee?.name,
          t.employee?.key_number,
          t.employee?.phone
        );
      }
      return true;
    });
  }, [tickets, statusFilter, search]);

  const openWorkspace = (t: SupportTicket) => {
    setActiveTicket(t);
    setWorkspaceOpen(true);
  };

  const handleQuickStatus = async (e: React.MouseEvent, t: SupportTicket, nextStatus: string) => {
    e.stopPropagation();
    setUpdatingId(t.id);
    try {
      const updated = await ticketApi.update(t.id, { status: nextStatus });
      setTickets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (activeTicket?.id === updated.id) setActiveTicket(updated);
      toast.success(
        `تم تحديث التذكرة ${t.ticket_number} إلى: ${TICKET_STATUSES[nextStatus]?.shortLabel || nextStatus}`
      );
    } catch {
      toast.error('تعذر تحديث حالة التذكرة');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await ticketApi.delete(deleteTarget.id);
      setTickets((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast.success(`تم حذف التذكرة ${deleteTarget.ticket_number}`);
      setDeleteTarget(null);
    } catch {
      toast.error('فشل حذف التذكرة');
    } finally {
      setDeleting(false);
    }
  };

  const handleTicketUpdated = (updated: SupportTicket) => {
    setTickets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setActiveTicket(updated);
  };

  const handleTicketDeleted = (id: string) => {
    setTickets((prev) => prev.filter((item) => item.id !== id));
    if (activeTicket?.id === id) setActiveTicket(null);
  };

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4' dir='rtl'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-lg font-black tracking-tight text-foreground'>تذاكر الدعم</h1>
            <p className='text-xs font-medium text-muted-foreground'>
              متابعة شكاوى المناديب، المحادثة الفورية، ومسار الحل والإغلاق
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div className='inline-flex items-center rounded-xl border border-border bg-card p-1'>
              <button
                type='button'
                onClick={() => setViewMode('cards')}
                className={cn(
                  'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all',
                  viewMode === 'cards'
                    ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <LayoutGrid className='size-3.5' />
                <span>كروت</span>
              </button>
              <button
                type='button'
                onClick={() => setViewMode('table')}
                className={cn(
                  'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all',
                  viewMode === 'table'
                    ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Table2 className='size-3.5' />
                <span>جدول</span>
              </button>
            </div>

            <Button
              type='button'
              variant='outline'
              size='icon'
              onClick={() => void fetchTickets()}
              className='size-9 rounded-xl bg-card'
              title='تحديث'
            >
              <RefreshCw className={cn('size-4', loading && 'animate-spin')} />
            </Button>

            <Button
              onClick={() => setCreateOpen(true)}
              className='h-9 gap-1.5 rounded-xl bg-[#e15200] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#c84800]'
            >
              <Plus className='size-4' />
              فتح تذكرة جديدة
            </Button>
          </div>
        </div>

        <TicketMetricsStrip
          counts={counts}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
        />

        {loading ? (
          <TableSkeleton rows={6} />
        ) : filteredTickets.length === 0 ? (
          <div className='flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card py-16 text-center'>
            <Ticket className='size-10 text-muted-foreground/40' />
            <p className='text-sm font-extrabold text-foreground'>لا توجد تذاكر دعم مطابقة</p>
            <p className='text-xs text-muted-foreground'>
              جرّب تغيير الفلتر أو افتح تذكرة جديدة لمتابعة شكوى مندوب
            </p>
          </div>
        ) : viewMode === 'cards' ? (
          <TicketCardsGrid
            tickets={filteredTickets}
            updatingId={updatingId}
            onOpenWorkspace={openWorkspace}
            onQuickStatus={handleQuickStatus}
          />
        ) : (
          <TicketTableView
            tickets={filteredTickets}
            updatingId={updatingId}
            onOpenWorkspace={openWorkspace}
            onQuickStatus={handleQuickStatus}
            onDeleteRequest={setDeleteTarget}
          />
        )}
      </div>

      <TicketWorkspaceSheet
        ticket={activeTicket}
        open={workspaceOpen}
        onOpenChange={setWorkspaceOpen}
        onUpdated={handleTicketUpdated}
        onDeleted={handleTicketDeleted}
      />

      <TicketCreateSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        employees={employees}
        onCreated={() => void fetchTickets()}
      />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف التذكرة {deleteTarget?.ticket_number}؟</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف تذكرة &quot;{deleteTarget?.subject}&quot;؟ لا يمكن التراجع عن هذا
              الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2 sm:justify-start'>
            <AlertDialogAction
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deleting ? 'جارٍ الحذف...' : 'نعم، حذف التذكرة'}
            </AlertDialogAction>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
