'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { toast } from 'sonner';
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Paperclip,
  Phone,
  RotateCcw,
  Trash2,
  User
} from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ticketApi } from '@/lib/aams/services';
import { formatRiyadhDate } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';
import type { SupportTicket } from '@/types/aams';
import {
  LIFECYCLE_STEPS,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  getNextWorkflowAction,
  parseTicketAttachments,
  parseTicketHistory
} from './ticket-meta';
import { TicketConversationThread } from './ticket-conversation-thread';
import { TicketReplyComposer } from './ticket-reply-composer';

interface TicketWorkspaceSheetProps {
  ticket: SupportTicket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (updated: SupportTicket) => void;
  onDeleted: (ticketId: string) => void;
}

export function TicketWorkspaceSheet({
  ticket,
  open,
  onOpenChange,
  onUpdated,
  onDeleted
}: TicketWorkspaceSheetProps) {
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setReplyText('');
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  }, [open, ticket?.id]);

  const attachments = useMemo(
    () => (ticket ? parseTicketAttachments(ticket.attachments) : []),
    [ticket]
  );

  const historySteps = useMemo(() => (ticket ? parseTicketHistory(ticket) : []), [ticket]);

  if (!ticket) return null;

  const statusMeta = TICKET_STATUSES[ticket.status] || TICKET_STATUSES.OPEN;
  const categoryMeta = TICKET_CATEGORIES[ticket.category] || TICKET_CATEGORIES.OTHER;
  const priorityMeta = TICKET_PRIORITIES[ticket.priority] || TICKET_PRIORITIES.MEDIUM;
  const nextAction = getNextWorkflowAction(ticket.status);
  const isClosed = ticket.status === 'CLOSED';
  const empName = ticket.employee?.name || 'مندوب غير محدد';

  const handleStatusTransition = async (targetStatus: string) => {
    setChangingStatus(true);
    try {
      const updated = await ticketApi.update(ticket.id, { status: targetStatus });
      toast.success(
        `تم تحديث الحالة إلى: ${TICKET_STATUSES[targetStatus]?.shortLabel || targetStatus}`
      );
      onUpdated(updated);
    } catch {
      toast.error('تعذر تحديث حالة التذكرة');
    } finally {
      setChangingStatus(false);
    }
  };

  const handleSendReply = async (alsoResolve = false) => {
    const clean = replyText.trim();
    if (!clean) {
      toast.error('اكتب ردك للمندوب أولاً');
      return;
    }
    setSending(true);
    try {
      const payload: Partial<SupportTicket> = {
        reply_message: clean,
        ...(alsoResolve ? { status: 'RESOLVED' } : {})
      };
      const updated = await ticketApi.update(ticket.id, payload);
      setReplyText('');
      toast.success(
        alsoResolve
          ? 'تم إرسال الرد وتأكيد حل التذكرة وإشعار المندوب'
          : 'تم إرسال الرد وإشعار المندوب'
      );
      onUpdated(updated);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch {
      toast.error('فشل إرسال الرد');
    } finally {
      setSending(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await ticketApi.delete(ticket.id);
      toast.success('تم حذف التذكرة');
      setDeleteDialogOpen(false);
      onOpenChange(false);
      onDeleted(ticket.id);
    } catch {
      toast.error('فشل حذف التذكرة');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className='flex w-full flex-col gap-0 p-0 sm:max-w-2xl' dir='rtl'>
          {/* Top Header */}
          <SheetHeader className='border-border bg-card border-b px-5 py-4'>
            <div className='flex flex-wrap items-start justify-between gap-2 pe-7'>
              <div className='min-w-0 space-y-1'>
                <div className='flex flex-wrap items-center gap-2'>
                  <span className='bg-muted text-foreground rounded-md px-2 py-0.5 font-mono text-xs font-black'>
                    {ticket.ticket_number}
                  </span>
                  <Badge
                    variant='outline'
                    className={cn('text-[11px] font-bold', statusMeta.badgeClass)}
                  >
                    <span className={cn('me-1.5 size-1.5 rounded-full', statusMeta.dotClass)} />
                    {statusMeta.label}
                  </Badge>
                  <Badge
                    variant='outline'
                    className={cn('text-[11px] font-semibold', priorityMeta.badgeClass)}
                  >
                    {priorityMeta.label}
                  </Badge>
                  <Badge
                    variant='outline'
                    className={cn('text-[11px] font-semibold', categoryMeta.badgeClass)}
                  >
                    {categoryMeta.label}
                  </Badge>
                </div>
                <SheetTitle className='text-foreground text-base leading-snug font-extrabold'>
                  {ticket.subject}
                </SheetTitle>
              </div>

              <Button
                type='button'
                variant='ghost'
                size='icon'
                onClick={() => setDeleteDialogOpen(true)}
                className='size-8 shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30'
                title='حذف التذكرة'
              >
                <Trash2 className='size-4' />
              </Button>
            </div>
          </SheetHeader>

          {/* Scrollable Body */}
          <div className='bg-muted/20 flex-1 space-y-4 overflow-y-auto px-5 py-4'>
            {/* 1. Driver Profile Strip */}
            <div className='border-border bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5'>
              <div className='flex items-center gap-3'>
                <Avatar className='border-border size-11 border'>
                  {ticket.employee?.personal_image ? (
                    <AvatarImage src={ticket.employee.personal_image} alt={empName} />
                  ) : null}
                  <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                    {ticket.employee?.name ? (
                      ticket.employee.name.slice(0, 2)
                    ) : (
                      <User className='size-4' />
                    )}
                  </AvatarFallback>
                </Avatar>
                <div className='min-w-0'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <p className='text-foreground text-sm font-extrabold'>{empName}</p>
                    {ticket.employee?.key_number && (
                      <Badge variant='secondary' className='font-mono text-[11px]'>
                        مفتاح #{ticket.employee.key_number}
                      </Badge>
                    )}
                    {ticket.employee?.branch_name && (
                      <span className='text-muted-foreground text-xs'>
                        · {ticket.employee.branch_name}
                      </span>
                    )}
                  </div>
                  <div className='text-muted-foreground mt-0.5 flex flex-wrap items-center gap-3 text-xs'>
                    {ticket.employee?.phone && (
                      <a
                        href={`tel:${ticket.employee.phone}`}
                        className='hover:text-foreground inline-flex items-center gap-1 font-mono'
                      >
                        <Phone className='size-3' />
                        {ticket.employee.phone}
                      </a>
                    )}
                    <span>تاريخ البلاغ: {formatRiyadhDate(ticket.created_at)}</span>
                  </div>
                </div>
              </div>

              {ticket.employee_id && (
                <DashboardLink
                  href={`/dashboard/employees/${ticket.employee_id}`}
                  className='border-border bg-background text-foreground hover:bg-muted inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors'
                >
                  ملف المندوب
                  <ExternalLink className='size-3' />
                </DashboardLink>
              )}
            </div>

            {/* 2. Resolution & Closing Stepper */}
            <div className='border-border bg-card rounded-xl border p-3.5'>
              <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
                <span className='text-foreground text-xs font-extrabold'>
                  مسار معالجة وإغلاق التذكرة
                </span>
                <div className='flex flex-wrap items-center gap-1.5'>
                  {nextAction && (
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      disabled={changingStatus}
                      onClick={() => handleStatusTransition(nextAction.nextStatus)}
                      className={cn('h-7 gap-1 text-xs font-bold', nextAction.toneClass)}
                    >
                      <CheckCircle2 className='size-3.5' />
                      {nextAction.label}
                    </Button>
                  )}
                  {isClosed && (
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      disabled={changingStatus}
                      onClick={() => handleStatusTransition('IN_PROGRESS')}
                      className='h-7 gap-1 text-xs font-bold'
                    >
                      <RotateCcw className='size-3.5' />
                      إعادة فتح
                    </Button>
                  )}
                </div>
              </div>

              <div className='grid grid-cols-4 gap-1.5'>
                {LIFECYCLE_STEPS.map((step, idx) => {
                  const currentIdx = statusMeta.stepIndex;
                  const done = idx < currentIdx;
                  const active = idx === currentIdx;
                  return (
                    <button
                      key={step.key}
                      type='button'
                      disabled={changingStatus || active}
                      onClick={() => handleStatusTransition(step.key)}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-center transition-all',
                        active
                          ? 'border-[#e15200] bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                          : done
                            ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                            : 'border-border bg-muted/30 text-muted-foreground hover:bg-muted/60'
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-5 items-center justify-center rounded-full text-[10px] font-black',
                          active
                            ? 'bg-[#e15200] text-white'
                            : done
                              ? 'bg-emerald-500 text-white'
                              : 'bg-muted text-muted-foreground'
                        )}
                      >
                        {done ? <Check className='size-3' /> : idx + 1}
                      </span>
                      <span className='text-[11px] leading-tight font-bold'>{step.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Attachments (if any) */}
            {attachments.length > 0 && (
              <div className='border-border bg-card rounded-xl border p-3.5'>
                <div className='text-foreground mb-2 flex items-center gap-1.5 text-xs font-extrabold'>
                  <Paperclip className='text-muted-foreground size-3.5' />
                  <span>مرفقات المندوب ({attachments.length})</span>
                </div>
                <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
                  {attachments.map((att, idx) => (
                    <div
                      key={`${att.url}-${idx}`}
                      className='border-border bg-muted/30 overflow-hidden rounded-lg border'
                    >
                      {att.type === 'video' ? (
                        <video
                          src={att.url}
                          controls
                          preload='metadata'
                          className='h-28 w-full bg-black object-cover'
                        />
                      ) : (
                        <a
                          href={att.url}
                          target='_blank'
                          rel='noopener noreferrer'
                          className='block'
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={att.url}
                            alt={`مرفق ${idx + 1}`}
                            className='h-28 w-full object-cover transition-opacity hover:opacity-90'
                          />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Live Conversation Thread */}
            <TicketConversationThread
              ticket={ticket}
              empName={empName}
              historySteps={historySteps}
              messagesEndRef={messagesEndRef}
            />
          </div>

          {/* Sticky Reply Composer */}
          <TicketReplyComposer
            isClosed={isClosed}
            ticketStatus={ticket.status}
            empName={empName}
            replyText={replyText}
            onReplyTextChange={setReplyText}
            sending={sending}
            changingStatus={changingStatus}
            onSendReply={(alsoResolve) => void handleSendReply(alsoResolve)}
            onReopen={() => void handleStatusTransition('IN_PROGRESS')}
          />
        </SheetContent>
      </Sheet>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف التذكرة {ticket.ticket_number}؟</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف تذكرة &quot;{ticket.subject}&quot; الخاصة بالمندوب {empName}؟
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
    </>
  );
}
