import type { SupportTicket, TicketHistoryStep } from '@/types/aams';

export const TICKET_CATEGORIES: Record<string, { label: string; badgeClass: string }> = {
  OPERATIONAL: {
    label: 'تشغيلي / طلبات',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300'
  },
  FINANCIAL: {
    label: 'مالي / مستحقات',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
  },
  VEHICLE: {
    label: 'مركبات ودبابات',
    badgeClass: 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300'
  },
  APPLICATION: {
    label: 'تطبيق ونظام',
    badgeClass: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300'
  },
  OTHER: {
    label: 'عام / أخرى',
    badgeClass: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300'
  }
};

export const TICKET_PRIORITIES: Record<string, { label: string; dotClass: string; badgeClass: string }> = {
  LOW: {
    label: 'منخفض',
    dotClass: 'bg-slate-400',
    badgeClass: 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300'
  },
  MEDIUM: {
    label: 'متوسط',
    dotClass: 'bg-sky-500',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300'
  },
  HIGH: {
    label: 'عالي',
    dotClass: 'bg-amber-500',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
  },
  URGENT: {
    label: 'عاجل',
    dotClass: 'bg-rose-500',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
  }
};

export const TICKET_STATUSES: Record<
  string,
  { label: string; shortLabel: string; stepIndex: number; badgeClass: string; dotClass: string }
> = {
  OPEN: {
    label: 'مفتوحة (جديدة)',
    shortLabel: 'مفتوحة',
    stepIndex: 0,
    dotClass: 'bg-sky-500',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300'
  },
  IN_PROGRESS: {
    label: 'قيد المعالجة',
    shortLabel: 'قيد المعالجة',
    stepIndex: 1,
    dotClass: 'bg-amber-500',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
  },
  RESOLVED: {
    label: 'تم الحل',
    shortLabel: 'تم الحل',
    stepIndex: 2,
    dotClass: 'bg-emerald-500',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
  },
  CLOSED: {
    label: 'مغلقة',
    shortLabel: 'مغلقة',
    stepIndex: 3,
    dotClass: 'bg-slate-400',
    badgeClass: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300'
  }
};

export const LIFECYCLE_STEPS = [
  { key: 'OPEN', label: 'مفتوحة' },
  { key: 'IN_PROGRESS', label: 'قيد المعالجة' },
  { key: 'RESOLVED', label: 'تم الحل' },
  { key: 'CLOSED', label: 'مغلقة' }
] as const;

export interface TicketAttachment {
  url: string;
  type: 'image' | 'video';
}

export function parseTicketAttachments(raw?: string | null): TicketAttachment[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x: unknown): x is { url: string; type?: string } =>
        Boolean(x && typeof x === 'object' && typeof (x as { url?: unknown }).url === 'string')
      )
      .map((x) => ({
        url: x.url,
        type: x.type === 'video' ? 'video' : 'image'
      }));
  } catch {
    return [];
  }
}

export function parseTicketHistory(ticket: SupportTicket): TicketHistoryStep[] {
  const steps: TicketHistoryStep[] = [];
  if (ticket.history_log) {
    try {
      const parsed = JSON.parse(ticket.history_log);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item === 'object') {
            steps.push({
              type: String(item.type || 'STATUS'),
              title: String(item.title || ''),
              details: item.details ? String(item.details) : undefined,
              by: item.by ? String(item.by) : undefined,
              at: String(item.at || ticket.created_at)
            });
          }
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }

  // Fallback: if ticket has a resolution saved from before history_log existed, surface it as a reply bubble
  const hasReplyStep = steps.some((s) => s.type === 'REPLY');
  if (!hasReplyStep && ticket.resolution?.trim()) {
    steps.push({
      type: 'REPLY',
      title: 'رد الإدارة',
      details: ticket.resolution.trim(),
      by: ticket.replied_by_name || 'الإدارة',
      at: ticket.replied_at || ticket.updated_at || ticket.created_at
    });
  }

  return steps;
}

export function countTicketReplies(ticket: SupportTicket): number {
  return parseTicketHistory(ticket).filter((s) => s.type === 'REPLY' || s.type === 'EMPLOYEE_REPLY')
    .length;
}

export function getNextWorkflowAction(
  status: string
): { nextStatus: string; label: string; toneClass: string } | null {
  switch (status) {
    case 'OPEN':
      return {
        nextStatus: 'IN_PROGRESS',
        label: 'بدء المعالجة',
        toneClass:
          'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
      };
    case 'IN_PROGRESS':
      return {
        nextStatus: 'RESOLVED',
        label: 'تأكيد الحل',
        toneClass:
          'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
      };
    case 'RESOLVED':
      return {
        nextStatus: 'CLOSED',
        label: 'إغلاق نهائي',
        toneClass:
          'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
      };
    default:
      return null;
  }
}
