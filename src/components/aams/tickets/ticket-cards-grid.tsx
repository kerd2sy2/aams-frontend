'use client';

import React from 'react';
import { MessageSquare, Paperclip, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatRiyadhDate } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';
import type { SupportTicket } from '@/types/aams';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  countTicketReplies,
  getNextWorkflowAction,
  parseTicketAttachments
} from './ticket-meta';

interface TicketCardsGridProps {
  tickets: SupportTicket[];
  updatingId: string | null;
  onOpenWorkspace: (ticket: SupportTicket) => void;
  onQuickStatus: (e: React.MouseEvent, ticket: SupportTicket, nextStatus: string) => void;
}

export function TicketCardsGrid({
  tickets,
  updatingId,
  onOpenWorkspace,
  onQuickStatus
}: TicketCardsGridProps) {
  return (
    <div className='grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3'>
      {tickets.map((t) => {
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
            onClick={() => onOpenWorkspace(t)}
            className={cn(
              'group flex cursor-pointer flex-col justify-between gap-3.5 rounded-2xl border border-border/80 border-s-4 bg-card p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all hover:border-[#e15200]/50 hover:shadow-md',
              accentBorder
            )}
          >
            <div className='space-y-3'>
              <div className='flex items-start justify-between gap-2'>
                <div className='flex min-w-0 items-center gap-2.5'>
                  <Avatar className='size-10 shrink-0 border border-border'>
                    {t.employee?.personal_image ? (
                      <AvatarImage src={t.employee.personal_image} alt={empName} />
                    ) : null}
                    <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                      {t.employee?.name ? t.employee.name.slice(0, 2) : <User className='size-4' />}
                    </AvatarFallback>
                  </Avatar>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5'>
                      <p className='truncate text-sm font-extrabold text-foreground'>{empName}</p>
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

              <div className='space-y-1'>
                <h3 className='line-clamp-1 text-[15px] font-extrabold text-foreground transition-colors group-hover:text-[#e15200]'>
                  {t.subject}
                </h3>
                <p className='line-clamp-2 text-xs leading-relaxed text-muted-foreground'>
                  {t.description}
                </p>
              </div>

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
                    onClick={(e) => void onQuickStatus(e, t, nextAction.nextStatus)}
                    className={cn(
                      'h-7.5 rounded-lg px-2.5 text-[11px] font-bold',
                      nextAction.toneClass
                    )}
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
  );
}
