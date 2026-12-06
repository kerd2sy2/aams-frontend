'use client';

import React from 'react';
import { CheckCircle2, Lock, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

const QUICK_REPLIES = [
  'تم استلام شكواك وجاري المراجعة الآن',
  'تم التواصل معك ومتابعة الموضوع',
  'تم حل المشكلة، نرجو التأكيد من جانبك'
];

interface TicketReplyComposerProps {
  isClosed: boolean;
  ticketStatus: string;
  empName: string;
  replyText: string;
  onReplyTextChange: (text: string) => void;
  sending: boolean;
  changingStatus: boolean;
  onSendReply: (alsoResolve: boolean) => void;
  onReopen: () => void;
}

export function TicketReplyComposer({
  isClosed,
  ticketStatus,
  empName,
  replyText,
  onReplyTextChange,
  sending,
  changingStatus,
  onSendReply,
  onReopen
}: TicketReplyComposerProps) {
  return (
    <div className='border-border bg-card border-t p-4'>
      {isClosed ? (
        <div className='border-border bg-muted/30 text-muted-foreground flex items-center justify-between gap-2 rounded-xl border border-dashed px-4 py-2.5 text-xs'>
          <span className='inline-flex items-center gap-1.5 font-semibold'>
            <Lock className='size-3.5' />
            التذكرة مغلقة نهائياً — أعد فتحها لإرسال رد جديد للمندوب
          </span>
          <Button
            type='button'
            size='sm'
            variant='outline'
            disabled={changingStatus}
            onClick={onReopen}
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
                onClick={() => onReplyTextChange(qr)}
                className='border-border bg-muted/40 text-muted-foreground hover:text-foreground cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors hover:border-[#e15200]/40 hover:bg-[#e15200]/5'
              >
                {qr}
              </button>
            ))}
          </div>

          <Textarea
            value={replyText}
            onChange={(e) => onReplyTextChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                onSendReply(false);
              }
            }}
            placeholder={`اكتب ردك لـ ${empName}... (سيصله إشعار فوري على التطبيق)`}
            rows={2}
            className='min-h-[68px] resize-none text-sm'
          />

          <div className='flex flex-wrap items-center justify-between gap-2'>
            <span className='text-muted-foreground text-[11px]'>
              اضغط Ctrl + Enter للإرسال السريع
            </span>
            <div className='flex items-center gap-2'>
              {ticketStatus !== 'RESOLVED' && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  disabled={sending || !replyText.trim()}
                  onClick={() => onSendReply(true)}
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
                onClick={() => onSendReply(false)}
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
  );
}
