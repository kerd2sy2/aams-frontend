'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { toast } from 'sonner';
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Lock,
  MessageSquare,
  Paperclip,
  Phone,
  RotateCcw,
  Send,
  Trash2,
  User
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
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
import { Textarea } from '@/components/ui/textarea';
import { ticketApi } from '@/lib/aams/services';
import { formatRiyadh, formatRiyadhDate } from '@/lib/aams/riyadh-time';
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

const QUICK_REPLIES = [
  'تم استلام شكواك وجاري المراجعة الآن',
  'تم التواصل معك ومتابعة الموضوع',
  'تم حل المشكلة، نرجو التأكيد من جانبك'
];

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
        alsoResolve ? 'تم إرسال الرد وتأكيد حل التذكرة وإشعار المندوب' : 'تم إرسال الرد وإشعار المندوب'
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
        <SheetContent
          className='flex w-full flex-col gap-0 p-0 sm:max-w-2xl'
          dir='rtl'
        >
          {/* Top Header */}
          <SheetHeader className='border-b border-border bg-card px-5 py-4'>
            <div className='flex flex-wrap items-start justify-between gap-2 pe-7'>
              <div className='min-w-0 space-y-1'>
                <div className='flex flex-wrap items-center gap-2'>
                  <span className='rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-black text-foreground'>
                    {ticket.ticket_number}
                  </span>
                  <Badge variant='outline' className={cn('text-[11px] font-bold', statusMeta.badgeClass)}>
                    <span className={cn('me-1.5 size-1.5 rounded-full', statusMeta.dotClass)} />
                    {statusMeta.label}
                  </Badge>
                  <Badge variant='outline' className={cn('text-[11px] font-semibold', priorityMeta.badgeClass)}>
                    {priorityMeta.label}
                  </Badge>
                  <Badge variant='outline' className={cn('text-[11px] font-semibold', categoryMeta.badgeClass)}>
                    {categoryMeta.label}
                  </Badge>
                </div>
                <SheetTitle className='text-base font-extrabold leading-snug text-foreground'>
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
          <div className='flex-1 space-y-4 overflow-y-auto bg-muted/20 px-5 py-4'>
            {/* 1. Driver Profile Strip */}
            <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5'>
              <div className='flex items-center gap-3'>
                <Avatar className='size-11 border border-border'>
                  {ticket.employee?.personal_image ? (
                    <AvatarImage src={ticket.employee.personal_image} alt={empName} />
                  ) : null}
                  <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                    {ticket.employee?.name ? ticket.employee.name.slice(0, 2) : <User className='size-4' />}
                  </AvatarFallback>
                </Avatar>
                <div className='min-w-0'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <p className='text-sm font-extrabold text-foreground'>{empName}</p>
                    {ticket.employee?.key_number && (
                      <Badge variant='secondary' className='font-mono text-[11px]'>
                        مفتاح #{ticket.employee.key_number}
                      </Badge>
                    )}
                    {ticket.employee?.branch_name && (
                      <span className='text-xs text-muted-foreground'>
                        · {ticket.employee.branch_name}
                      </span>
                    )}
                  </div>
                  <div className='mt-0.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground'>
                    {ticket.employee?.phone && (
                      <a
                        href={`tel:${ticket.employee.phone}`}
                        className='inline-flex items-center gap-1 font-mono hover:text-foreground'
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
                  className='inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted'
                >
                  ملف المندوب
                  <ExternalLink className='size-3' />
                </DashboardLink>
              )}
            </div>

            {/* 2. Resolution & Closing Stepper */}
            <div className='rounded-xl border border-border bg-card p-3.5'>
              <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
                <span className='text-xs font-extrabold text-foreground'>مسار معالجة وإغلاق التذكرة</span>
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
                      <span className='text-[11px] font-bold leading-tight'>{step.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Attachments (if any) */}
            {attachments.length > 0 && (
              <div className='rounded-xl border border-border bg-card p-3.5'>
                <div className='mb-2 flex items-center gap-1.5 text-xs font-extrabold text-foreground'>
                  <Paperclip className='size-3.5 text-muted-foreground' />
                  <span>مرفقات المندوب ({attachments.length})</span>
                </div>
                <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
                  {attachments.map((att, idx) => (
                    <div
                      key={`${att.url}-${idx}`}
                      className='overflow-hidden rounded-lg border border-border bg-muted/30'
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
            <div className='rounded-xl border border-border bg-card p-4'>
              <div className='mb-3 flex items-center gap-1.5 border-b border-border pb-2.5 text-xs font-extrabold text-foreground'>
                <MessageSquare className='size-4 text-[#e15200]' />
                <span>المحادثة وسجل الردود مع المندوب</span>
              </div>

              <div className='space-y-3'>
                {/* Initial Driver Complaint Bubble */}
                <div className='flex items-start gap-2.5'>
                  <Avatar className='mt-0.5 size-7 shrink-0 border border-border'>
                    {ticket.employee?.personal_image ? (
                      <AvatarImage src={ticket.employee.personal_image} alt={empName} />
                    ) : null}
                    <AvatarFallback className='bg-muted text-[10px] font-bold'>
                      {empName.slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className='max-w-[88%] rounded-2xl rounded-tr-sm border border-border bg-muted/50 px-3.5 py-2.5'>
                    <div className='mb-1 flex items-center justify-between gap-3 text-[11px]'>
                      <span className='font-extrabold text-foreground'>{empName}</span>
                      <span className='font-mono text-[10px] text-muted-foreground'>
                        {formatRiyadh(ticket.created_at, 'yyyy-MM-dd hh:mm a')}
                      </span>
                    </div>
                    <p className='whitespace-pre-wrap text-sm leading-relaxed text-foreground'>
                      {ticket.description}
                    </p>
                  </div>
                </div>

                {/* Subsequent Replies & Status Events */}
                {historySteps
                  .filter((step) => step.type !== 'CREATED')
                  .map((step, idx) => {
                    if (step.type === 'STATUS') {
                      return (
                        <div key={`st-${idx}-${step.at}`} className='flex justify-center py-0.5'>
                          <span className='inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-[11px] font-medium text-muted-foreground'>
                            <span>{step.title}</span>
                            {step.by && <span>· {step.by}</span>}
                            <span className='font-mono text-[10px] opacity-75'>
                              {formatRiyadh(step.at, 'yyyy-MM-dd hh:mm a')}
                            </span>
                          </span>
                        </div>
                      );
                    }

                    const isDriverMsg = step.type === 'EMPLOYEE_REPLY';
                    return (
                      <div
                        key={`msg-${idx}-${step.at}`}
                        className={cn(
                          'flex items-start gap-2.5',
                          isDriverMsg ? 'justify-start' : 'justify-end'
                        )}
                      >
                        <div
                          className={cn(
                            'max-w-[88%] rounded-2xl px-3.5 py-2.5',
                            isDriverMsg
                              ? 'rounded-tr-sm border border-border bg-muted/50 text-foreground'
                              : 'rounded-tl-sm border border-[#e15200]/25 bg-[#e15200]/10 text-foreground dark:bg-[#e15200]/20'
                          )}
                        >
                          <div className='mb-1 flex items-center justify-between gap-3 text-[11px]'>
                            <span
                              className={cn(
                                'font-extrabold',
                                isDriverMsg ? 'text-foreground' : 'text-[#e15200] dark:text-[#ff8d4c]'
                              )}
                            >
                              {step.by || (isDriverMsg ? empName : 'الإدارة')}
                            </span>
                            <span className='font-mono text-[10px] text-muted-foreground'>
                              {formatRiyadh(step.at, 'yyyy-MM-dd hh:mm a')}
                            </span>
                          </div>
                          <p className='whitespace-pre-wrap text-sm leading-relaxed'>
                            {step.details || step.title}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                <div ref={messagesEndRef} />
              </div>
            </div>
          </div>

          {/* Sticky Reply Composer */}
          <div className='border-t border-border bg-card p-4'>
            {isClosed ? (
              <div className='flex items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground'>
                <span className='inline-flex items-center gap-1.5 font-semibold'>
                  <Lock className='size-3.5' />
                  التذكرة مغلقة نهائياً — أعد فتحها لإرسال رد جديد للمندوب
                </span>
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  disabled={changingStatus}
                  onClick={() => handleStatusTransition('IN_PROGRESS')}
                  className='h-7 text-xs font-bold'
                >
                  إعادة فتح
                </Button>
              </div>
            ) : (
              <div className='space-y-2.5'>
                {/* Quick Reply Chips */}
                <div className='flex flex-wrap gap-1.5'>
                  {QUICK_REPLIES.map((qr) => (
                    <button
                      key={qr}
                      type='button'
                      onClick={() => setReplyText(qr)}
                      className='cursor-pointer rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-[#e15200]/40 hover:bg-[#e15200]/5 hover:text-foreground'
                    >
                      {qr}
                    </button>
                  ))}
                </div>

                <Textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      void handleSendReply(false);
                    }
                  }}
                  placeholder={`اكتب ردك لـ ${empName}... (سيصله إشعار فوري على التطبيق)`}
                  rows={2}
                  className='min-h-[68px] resize-none text-sm'
                />

                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <span className='text-[11px] text-muted-foreground'>
                    اضغط Ctrl + Enter للإرسال السريع
                  </span>
                  <div className='flex items-center gap-2'>
                    {ticket.status !== 'RESOLVED' && (
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        disabled={sending || !replyText.trim()}
                        onClick={() => void handleSendReply(true)}
                        className='h-9 gap-1.5 border-emerald-300 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300'
                      >
                        <CheckCircle2 className='size-3.5' />
                        إرسال وتأكيد الحل
                      </Button>
                    )}
                    <Button
                      type='button'
                      size='sm'
                      disabled={sending || !replyText.trim()}
                      onClick={() => void handleSendReply(false)}
                      className='h-9 gap-1.5 bg-[#e15200] px-4 text-xs font-extrabold text-white hover:bg-[#c84800]'
                    >
                      <Send className='size-3.5' />
                      {sending ? 'جارٍ الإرسال...' : 'إرسال الرد'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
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
