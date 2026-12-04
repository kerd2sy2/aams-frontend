'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LayoutGrid,
  MessageSquare,
  Paperclip,
  Plus,
  RefreshCw,
  Table2,
  Ticket,
  Trash2,
  User
} from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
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
import { formatRiyadhDate } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';
import type { SupportTicket, Employee } from '@/types/aams';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  countTicketReplies,
  getNextWorkflowAction,
  parseTicketAttachments
} from '@/components/aams/tickets/ticket-meta';
import { TicketWorkspaceSheet } from '@/components/aams/tickets/ticket-workspace-sheet';
import { TicketCreateSheet } from '@/components/aams/tickets/ticket-create-sheet';

type ViewMode = 'cards' | 'table';

const CATEGORY_LABELS: Record<string, string> = {
  ALL: 'كل التصنيفات',
  OPERATIONAL: 'تشغيلي / طلبات',
  FINANCIAL: 'مالي / مستحقات',
  VEHICLE: 'مركبات ودبابات',
  APPLICATION: 'تطبيق ونظام',
  OTHER: 'عام / أخرى'
};

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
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
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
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
  }, [tickets, statusFilter, categoryFilter, search]);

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
        {/* Clean Minimal Single-Row Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-lg font-black tracking-tight text-foreground'>
              تذاكر الدعم والشكاوى
            </h1>
            <p className='text-xs font-medium text-muted-foreground'>
              متابعة شكاوى المناديب، المحادثة الفورية، ومسار الحل والإغلاق
            </p>
          </div>

          <Button
            onClick={() => setCreateOpen(true)}
            className='h-9 gap-1.5 rounded-xl bg-[#e15200] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#c84800]'
          >
            <Plus className='size-4' />
            فتح تذكرة جديدة
          </Button>
        </div>

        {/* Sleek Unified Corbel Bento Metric Strip */}
        <div className='grid grid-cols-2 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)] lg:grid-cols-4 lg:divide-x lg:divide-x-reverse lg:divide-border/60'>
          {[
            {
              key: 'OPEN',
              label: 'مفتوحة',
              sub: 'بانتظار الاستلام',
              value: counts.open,
              dot: 'bg-sky-500',
              valueCls: 'text-sky-600 dark:text-sky-400',
              icon: AlertCircle
            },
            {
              key: 'IN_PROGRESS',
              label: 'قيد المعالجة',
              sub: 'جاري المتابعة',
              value: counts.inProgress,
              dot: 'bg-amber-500',
              valueCls: 'text-amber-600 dark:text-amber-400',
              icon: Clock
            },
            {
              key: 'RESOLVED',
              label: 'تم الحل',
              sub: 'بانتظار الإغلاق',
              value: counts.resolved,
              dot: 'bg-emerald-500',
              valueCls: 'text-emerald-600 dark:text-emerald-400',
              icon: CheckCircle2
            },
            {
              key: 'ALL',
              label: 'إجمالي التذاكر',
              sub: `${counts.closed} مغلقة نهائياً`,
              value: counts.total,
              dot: 'bg-[#e15200]',
              valueCls: 'text-foreground',
              icon: Ticket
            }
          ].map((item) => {
            const active =
              item.key === 'ALL' ? statusFilter === 'ALL' : statusFilter === item.key;
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type='button'
                onClick={() =>
                  setStatusFilter(
                    item.key === 'ALL'
                      ? 'ALL'
                      : statusFilter === item.key
                        ? 'ALL'
                        : item.key
                  )
                }
                className={cn(
                  'group relative flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-start transition-colors hover:bg-muted/35',
                  active && 'bg-muted/30'
                )}
              >
                {active && (
                  <span className='absolute inset-x-0 bottom-0 h-0.5 bg-[#e15200]' />
                )}
                <div className='min-w-0'>
                  <div className='flex items-center gap-1.5'>
                    <span className={cn('size-2 shrink-0 rounded-full', item.dot)} />
                    <span className='truncate text-xs font-bold text-muted-foreground'>
                      {item.label}
                    </span>
                  </div>
                  <div className='mt-1 flex items-baseline gap-2'>
                    <span
                      className={cn(
                        'font-mono text-2xl font-black tabular-nums leading-none',
                        item.valueCls
                      )}
                    >
                      {item.value}
                    </span>
                    <span className='truncate text-[11px] font-medium text-muted-foreground/80'>
                      {item.sub}
                    </span>
                  </div>
                </div>
                <Icon className='size-4 shrink-0 text-muted-foreground/45 transition-colors group-hover:text-foreground/70' />
              </button>
            );
          })}
        </div>

        {/* Clean Single-Row Controls Bar (No duplicate status pills, no raw ALL) */}
        <div className='flex flex-wrap items-center justify-between gap-2.5'>
          <div className='flex flex-wrap items-center gap-2'>
            <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v || 'ALL')}>
              <SelectTrigger className='h-9 min-w-[160px] rounded-xl border-border bg-card text-xs font-bold'>
                <SelectValue>{CATEGORY_LABELS[categoryFilter] || 'كل التصنيفات'}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>كل التصنيفات</SelectItem>
                <SelectItem value='OPERATIONAL'>تشغيلي / طلبات</SelectItem>
                <SelectItem value='FINANCIAL'>مالي / مستحقات</SelectItem>
                <SelectItem value='VEHICLE'>مركبات ودبابات</SelectItem>
                <SelectItem value='APPLICATION'>تطبيق ونظام</SelectItem>
                <SelectItem value='OTHER'>عام / أخرى</SelectItem>
              </SelectContent>
            </Select>

            {statusFilter === 'CLOSED' ? (
              <button
                type='button'
                onClick={() => setStatusFilter('ALL')}
                className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#e15200] bg-[#e15200]/10 px-3 text-xs font-bold text-[#e15200]'
              >
                المغلقة فقط ({counts.closed}) ×
              </button>
            ) : (
              counts.closed > 0 && (
                <button
                  type='button'
                  onClick={() => setStatusFilter('CLOSED')}
                  className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                >
                  عرض المغلقة ({counts.closed})
                </button>
              )
            )}

            <span className='text-xs font-semibold text-muted-foreground'>
              عرض <strong className='font-mono text-foreground'>{filteredTickets.length}</strong> من{' '}
              <strong className='font-mono text-foreground'>{counts.total}</strong>
            </span>
          </div>

          <div className='flex items-center gap-2'>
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
          </div>
        </div>

        {/* Main Content: Skeleton / Empty / Cards / Table */}
        {loading ? (
          <TableSkeleton rows={6} />
        ) : filteredTickets.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card py-16 text-center'>
            <Ticket className='size-10 text-muted-foreground/40' />
            <p className='text-sm font-extrabold text-foreground'>لا توجد تذاكر دعم مطابقة</p>
            <p className='text-xs text-muted-foreground'>
              جرّب تغيير الفلتر أو افتح تذكرة جديدة لمتابعة شكوى مندوب
            </p>
          </div>
        ) : viewMode === 'cards' ? (
          /* CLEAN AIRY CARDS VIEW */
          <div className='grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3'>
            {filteredTickets.map((t) => {
              const st = TICKET_STATUSES[t.status] || TICKET_STATUSES.OPEN;
              const pri = TICKET_PRIORITIES[t.priority] || TICKET_PRIORITIES.MEDIUM;
              const cat = TICKET_CATEGORIES[t.category] || TICKET_CATEGORIES.OTHER;
              const nextAction = getNextWorkflowAction(t.status);
              const attCount = parseTicketAttachments(t.attachments).length;
              const repliesCount = countTicketReplies(t);
              const empName = t.employee?.name || 'مندوب غير محدد';
              const accentBorder =
                t.priority === 'URGENT'
                  ? 'border-s-rose-500'
                  : t.status === 'OPEN'
                    ? 'border-s-sky-500'
                    : t.status === 'IN_PROGRESS'
                      ? 'border-s-amber-500'
                      : t.status === 'RESOLVED'
                        ? 'border-s-emerald-500'
                        : 'border-s-slate-400';

              return (
                <div
                  key={t.id}
                  onClick={() => openWorkspace(t)}
                  className={cn(
                    'group flex cursor-pointer flex-col justify-between gap-3.5 rounded-2xl border border-border/80 border-s-4 bg-card p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all hover:border-[#e15200]/50 hover:shadow-md',
                    accentBorder
                  )}
                >
                  <div className='space-y-3'>
                    {/* Row 1: Driver Identity + Status */}
                    <div className='flex items-start justify-between gap-2'>
                      <div className='flex min-w-0 items-center gap-2.5'>
                        <Avatar className='size-10 shrink-0 border border-border'>
                          {t.employee?.personal_image ? (
                            <AvatarImage src={t.employee.personal_image} alt={empName} />
                          ) : null}
                          <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                            {t.employee?.name ? (
                              t.employee.name.slice(0, 2)
                            ) : (
                              <User className='size-4' />
                            )}
                          </AvatarFallback>
                        </Avatar>
                        <div className='min-w-0'>
                          <div className='flex items-center gap-1.5'>
                            <p className='truncate text-sm font-extrabold text-foreground'>
                              {empName}
                            </p>
                            {t.employee?.key_number && (
                              <span className='shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground'>
                                #{t.employee.key_number}
                              </span>
                            )}
                          </div>
                          <div className='mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                            <span className='font-mono font-bold text-foreground/75'>
                              {t.ticket_number}
                            </span>
                            <span>·</span>
                            <span>{formatRiyadhDate(t.created_at)}</span>
                          </div>
                        </div>
                      </div>

                      <Badge
                        variant='outline'
                        className={cn('shrink-0 text-[11px] font-bold', st.badgeClass)}
                      >
                        <span className={cn('me-1.5 size-1.5 rounded-full', st.dotClass)} />
                        {st.shortLabel}
                      </Badge>
                    </div>

                    {/* Row 2: Subject & Problem Description */}
                    <div className='space-y-1'>
                      <h3 className='line-clamp-1 text-[15px] font-extrabold text-foreground transition-colors group-hover:text-[#e15200]'>
                        {t.subject}
                      </h3>
                      <p className='line-clamp-2 text-xs leading-relaxed text-muted-foreground'>
                        {t.description}
                      </p>
                    </div>

                    {/* Row 3: Category & Priority Chips */}
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <Badge
                        variant='outline'
                        className={cn('text-[10px] font-semibold', cat.badgeClass)}
                      >
                        {cat.label}
                      </Badge>
                      <Badge
                        variant='outline'
                        className={cn('text-[10px] font-semibold', pri.badgeClass)}
                      >
                        <span className={cn('me-1 size-1.5 rounded-full', pri.dotClass)} />
                        أولوية {pri.label}
                      </Badge>
                      {attCount > 0 && (
                        <span className='inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground'>
                          <Paperclip className='size-3' />
                          {attCount} مرفق
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Row 4: Clean Footer */}
                  <div className='flex items-center justify-between gap-2 border-t border-border/60 pt-3'>
                    <span className='inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground'>
                      <MessageSquare className='size-3.5 text-[#e15200]' />
                      {repliesCount > 0 ? `${repliesCount} ردود` : 'لا توجد ردود بعد'}
                    </span>

                    <div className='flex items-center gap-1.5'>
                      {nextAction && (
                        <Button
                          type='button'
                          size='sm'
                          variant='outline'
                          disabled={updatingId === t.id}
                          onClick={(e) => void handleQuickStatus(e, t, nextAction.nextStatus)}
                          className={cn('h-7.5 rounded-lg px-2.5 text-[11px] font-bold', nextAction.toneClass)}
                        >
                          {nextAction.label}
                        </Button>
                      )}
                      <Button
                        type='button'
                        size='sm'
                        className='h-7.5 gap-1 rounded-lg bg-[#212121] px-2.5 text-[11px] font-bold text-white hover:bg-[#e15200] dark:bg-muted dark:text-foreground dark:hover:bg-[#e15200] dark:hover:text-white'
                      >
                        فتح المحادثة
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* CLEAN AIRY TABLE VIEW */
          <div className='overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)]'>
            <Table>
              <TableHeader>
                <TableRow className='border-b border-border/70 bg-muted/30 hover:bg-muted/30'>
                  <TableHead className='py-3 text-right text-xs font-extrabold'>المندوب</TableHead>
                  <TableHead className='py-3 text-right text-xs font-extrabold'>المشكلة</TableHead>
                  <TableHead className='py-3 text-center text-xs font-extrabold'>التصنيف</TableHead>
                  <TableHead className='py-3 text-center text-xs font-extrabold'>الأولوية</TableHead>
                  <TableHead className='py-3 text-center text-xs font-extrabold'>الحالة</TableHead>
                  <TableHead className='py-3 text-center text-xs font-extrabold'>الخطوة التالية</TableHead>
                  <TableHead className='py-3 text-center text-xs font-extrabold'>المحادثة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTickets.map((t) => {
                  const st = TICKET_STATUSES[t.status] || TICKET_STATUSES.OPEN;
                  const pri = TICKET_PRIORITIES[t.priority] || TICKET_PRIORITIES.MEDIUM;
                  const cat = TICKET_CATEGORIES[t.category] || TICKET_CATEGORIES.OTHER;
                  const nextAction = getNextWorkflowAction(t.status);
                  const repliesCount = countTicketReplies(t);
                  const empName = t.employee?.name || 'مندوب غير محدد';

                  return (
                    <TableRow
                      key={t.id}
                      onClick={() => openWorkspace(t)}
                      className='cursor-pointer border-b border-border/50 transition-colors hover:bg-muted/30'
                    >
                      <TableCell className='py-3.5'>
                        <div className='flex items-center gap-2.5'>
                          <Avatar className='size-9 shrink-0 border border-border'>
                            {t.employee?.personal_image ? (
                              <AvatarImage src={t.employee.personal_image} alt={empName} />
                            ) : null}
                            <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                              {t.employee?.name ? (
                                t.employee.name.slice(0, 2)
                              ) : (
                                <User className='size-3.5' />
                              )}
                            </AvatarFallback>
                          </Avatar>
                          <div className='min-w-0'>
                            <div className='flex items-center gap-1.5'>
                              <p className='truncate text-sm font-extrabold text-foreground'>
                                {empName}
                              </p>
                              {t.employee?.key_number && (
                                <span className='rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground'>
                                  #{t.employee.key_number}
                                </span>
                              )}
                            </div>
                            <span className='block font-mono text-[11px] text-muted-foreground'>
                              {t.ticket_number} · {formatRiyadhDate(t.created_at)}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className='max-w-[280px] py-3.5'>
                        <p className='truncate text-sm font-bold text-foreground' title={t.subject}>
                          {t.subject}
                        </p>
                        <p className='truncate text-xs text-muted-foreground' title={t.description}>
                          {t.description}
                        </p>
                      </TableCell>

                      <TableCell className='py-3.5 text-center'>
                        <Badge
                          variant='outline'
                          className={cn('text-[11px] font-semibold', cat.badgeClass)}
                        >
                          {cat.label}
                        </Badge>
                      </TableCell>

                      <TableCell className='py-3.5 text-center'>
                        <Badge
                          variant='outline'
                          className={cn('text-[11px] font-semibold', pri.badgeClass)}
                        >
                          <span className={cn('me-1 size-1.5 rounded-full', pri.dotClass)} />
                          {pri.label}
                        </Badge>
                      </TableCell>

                      <TableCell className='py-3.5 text-center'>
                        <Badge
                          variant='outline'
                          className={cn('text-[11px] font-bold', st.badgeClass)}
                        >
                          <span className={cn('me-1.5 size-1.5 rounded-full', st.dotClass)} />
                          {st.shortLabel}
                        </Badge>
                      </TableCell>

                      <TableCell className='py-3.5 text-center'>
                        {nextAction ? (
                          <Button
                            type='button'
                            size='sm'
                            variant='outline'
                            disabled={updatingId === t.id}
                            onClick={(e) => void handleQuickStatus(e, t, nextAction.nextStatus)}
                            className={cn('h-7.5 rounded-lg px-2.5 text-xs font-bold', nextAction.toneClass)}
                          >
                            {nextAction.label}
                          </Button>
                        ) : (
                          <span className='text-xs font-semibold text-muted-foreground'>
                            مغلقة ✓
                          </span>
                        )}
                      </TableCell>

                      <TableCell className='py-3.5 text-center'>
                        <div className='flex items-center justify-center gap-1'>
                          <Button
                            type='button'
                            size='sm'
                            variant='ghost'
                            onClick={(e) => {
                              e.stopPropagation();
                              openWorkspace(t);
                            }}
                            className='h-8 gap-1 rounded-lg px-2.5 text-xs font-bold text-[#e15200] hover:bg-[#e15200]/10'
                          >
                            <MessageSquare className='size-3.5' />
                            <span>{repliesCount > 0 ? `${repliesCount} رد` : 'محادثة'}</span>
                          </Button>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(t);
                            }}
                            className='size-8 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                            title='حذف'
                          >
                            <Trash2 className='size-4' />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Clean Ticket Conversation & Resolution Workspace */}
      <TicketWorkspaceSheet
        ticket={activeTicket}
        open={workspaceOpen}
        onOpenChange={setWorkspaceOpen}
        onUpdated={handleTicketUpdated}
        onDeleted={handleTicketDeleted}
      />

      {/* Dedicated Create Ticket Sheet */}
      <TicketCreateSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        employees={employees}
        onCreated={() => void fetchTickets()}
      />

      {/* Safe Delete Confirmation Dialog */}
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
