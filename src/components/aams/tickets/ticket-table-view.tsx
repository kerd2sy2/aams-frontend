'use client';

import React from 'react';
import { MessageSquare, Trash2, User } from 'lucide-react';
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
import { formatRiyadhDate } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';
import type { SupportTicket } from '@/types/aams';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  countTicketReplies,
  getNextWorkflowAction
} from './ticket-meta';

interface TicketTableViewProps {
  tickets: SupportTicket[];
  updatingId: string | null;
  onOpenWorkspace: (ticket: SupportTicket) => void;
  onQuickStatus: (e: React.MouseEvent, ticket: SupportTicket, nextStatus: string) => void;
  onDeleteRequest: (ticket: SupportTicket) => void;
}

export function TicketTableView({
  tickets,
  updatingId,
  onOpenWorkspace,
  onQuickStatus,
  onDeleteRequest
}: TicketTableViewProps) {
  return (
    <div className='flex-1 overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)]'>
      <Table>
        <TableHeader>
          <TableRow className='border-b border-border/70 bg-muted/30 hover:bg-muted/30'>
            <TableHead className='py-3 text-right text-xs font-extrabold'>المندوب</TableHead>
            <TableHead className='py-3 text-right text-xs font-extrabold'>المشكلة</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>التصنيف</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>الأولوية</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>الحالة</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>
              الخطوة التالية
            </TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>المحادثة</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.map((t) => {
            const st = TICKET_STATUSES[t.status] || TICKET_STATUSES.OPEN;
            const pri = TICKET_PRIORITIES[t.priority] || TICKET_PRIORITIES.MEDIUM;
            const cat = TICKET_CATEGORIES[t.category] || TICKET_CATEGORIES.OTHER;
            const nextAction = getNextWorkflowAction(t.status);
            const repliesCount = countTicketReplies(t);
            const empName = t.employee?.name || 'مندوب غير محدد';

            return (
              <TableRow
                key={t.id}
                onClick={() => onOpenWorkspace(t)}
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
                        <p className='truncate text-sm font-extrabold text-foreground'>{empName}</p>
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
                  <Badge variant='outline' className={cn('text-[11px] font-bold', st.badgeClass)}>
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
                      onClick={(e) => void onQuickStatus(e, t, nextAction.nextStatus)}
                      className={cn(
                        'h-7.5 rounded-lg px-2.5 text-xs font-bold',
                        nextAction.toneClass
                      )}
                    >
                      {nextAction.label}
                    </Button>
                  ) : (
                    <span className='text-xs font-semibold text-muted-foreground'>مغلقة ✓</span>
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
                        onOpenWorkspace(t);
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
                        onDeleteRequest(t);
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
  );
}
