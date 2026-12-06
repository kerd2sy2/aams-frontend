import { formatRiyadh } from '@/lib/aams/riyadh-time';
import type { CustodyReceiptItem } from '@/components/aams/custody-receipt-gallery';
import type { CustodyLog } from '@/types/aams';

export const PAGE_SIZE = 25;

export const CATEGORY_NAMES: Record<string, string> = {
  fuel: 'وقود',
  license: 'رخصة',
  spare_parts: 'قطع غيار',
  advance: 'سلفة',
  internet_advance: 'سلفة نت',
  other: 'مصاريف أخرى',
  custody: 'مبلغ عهدة'
};

export interface ActionMeta {
  label: string;
  pillCls: string;
  isPositive: boolean;
  isDelete: boolean;
}

export const ACTION_META: Record<string, ActionMeta> = {
  ADD_CUSTODY: {
    label: 'إضافة عهدة',
    pillCls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    isPositive: true,
    isDelete: false
  },
  ADD_EXPENSE: {
    label: 'مصروف',
    pillCls: 'bg-orange-500/12 text-orange-800 dark:text-orange-300',
    isPositive: false,
    isDelete: false
  },
  UPDATE_EXPENSE: {
    label: 'تعديل مصروف',
    pillCls: 'bg-sky-500/12 text-sky-800 dark:text-sky-300',
    isPositive: false,
    isDelete: false
  },
  DELETE_EXPENSE: {
    label: 'حذف مصروف',
    pillCls: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
    isPositive: true,
    isDelete: true
  },
  DELETE_CUSTODY: {
    label: 'حذف عهدة',
    pillCls: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
    isPositive: false,
    isDelete: true
  }
};

export function getActionMeta(actionType: string): ActionMeta {
  return (
    ACTION_META[actionType] || {
      label: actionType,
      pillCls: 'bg-muted text-muted-foreground',
      isPositive: false,
      isDelete: false
    }
  );
}

export function money(n: number): string {
  const num = Number(n || 0);
  return Number.isInteger(num)
    ? num.toLocaleString('en-US')
    : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function errorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: string } }; message?: string };
  return e?.response?.data?.error || e?.message || fallback;
}

export function buildGalleryItems(
  logs: CustodyLog[],
  onDelete: (log: CustodyLog) => void
): CustodyReceiptItem[] {
  return logs
    .filter((l) => Boolean(l.image_url?.trim()))
    .map((l) => {
      const meta = getActionMeta(l.action_type);
      const catLabel = CATEGORY_NAMES[l.category] || l.category || '—';
      const timeFormatted = l.created_at
        ? formatRiyadh(new Date(l.created_at), 'yyyy-MM-dd · HH:mm')
        : l.date;
      const branchLabel = l.branch_name || l.branch?.name || '';
      const title =
        l.recipient_name && l.recipient_name !== '—' ? l.recipient_name : l.description || catLabel;
      return {
        id: l.id,
        src: l.image_url!,
        title,
        subtitle: [
          meta.label,
          catLabel,
          l.admin_name ? `بواسطة ${l.admin_name}` : '',
          timeFormatted
        ]
          .filter(Boolean)
          .join(' · '),
        amount: Number(l.amount || 0),
        isPositive: l.action_type === 'ADD_CUSTODY',
        isDelete: meta.isDelete,
        categoryLabel: catLabel,
        actionLabel: meta.label,
        actionPillCls: meta.pillCls,
        metaText: [l.admin_name || l.admin_username || 'النظام', branchLabel, timeFormatted]
          .filter(Boolean)
          .join(' · '),
        canDelete: !meta.isDelete,
        onDelete: () => onDelete(l)
      };
    });
}
