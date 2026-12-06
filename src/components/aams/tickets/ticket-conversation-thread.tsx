'use client';

import React from 'react';
import { MessageSquare } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';
import type { SupportTicket, TicketHistoryStep } from '@/types/aams';

interface TicketConversationThreadProps {
  ticket: SupportTicket;
  empName: string;
  historySteps: TicketHistoryStep[];
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
}

export function TicketConversationThread({
  ticket,
  empName,
  historySteps,
  messagesEndRef
}: TicketConversationThreadProps) {
  return (
    <div className='border-border bg-card rounded-xl border p-4'>
      <div className='border-border text-foreground mb-3 flex items-center gap-1.5 border-b pb-2.5 text-xs font-extrabold'>
        <MessageSquare className='size-4 text-[#e15200]' />
        <span>المحادثة وسجل الردود مع المندوب</span>
      </div>

      <div className='space-y-3'>
        {/* Initial Driver Complaint Bubble */}
        <div className='flex items-start gap-2.5'>
          <Avatar className='border-border mt-0.5 size-7 shrink-0 border'>
            {ticket.employee?.personal_image ? (
              <AvatarImage src={ticket.employee.personal_image} alt={empName} />
            ) : null}
            <AvatarFallback className='bg-muted text-[10px] font-bold'>
              {empName.slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div className='border-border bg-muted/50 max-w-[88%] rounded-2xl rounded-tr-sm border px-3.5 py-2.5'>
            <div className='mb-1 flex items-center justify-between gap-3 text-[11px]'>
              <span className='text-foreground font-extrabold'>{empName}</span>
              <span className='text-muted-foreground font-mono text-[10px]'>
                {formatRiyadh(ticket.created_at, 'yyyy-MM-dd hh:mm a')}
              </span>
            </div>
            <p className='text-foreground text-sm leading-relaxed whitespace-pre-wrap'>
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
                  <span className='border-border bg-muted/40 text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium'>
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
                      ? 'border-border bg-muted/50 text-foreground rounded-tr-sm border'
                      : 'text-foreground rounded-tl-sm border border-[#e15200]/25 bg-[#e15200]/10 dark:bg-[#e15200]/20'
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
                    <span className='text-muted-foreground font-mono text-[10px]'>
                      {formatRiyadh(step.at, 'yyyy-MM-dd hh:mm a')}
                    </span>
                  </div>
                  <p className='text-sm leading-relaxed whitespace-pre-wrap'>
                    {step.details || step.title}
                  </p>
                </div>
              </div>
            );
          })}

        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
