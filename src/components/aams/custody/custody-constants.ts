import type React from 'react';
import { Banknote, ClipboardList, FileText, Fuel, Wifi, Wrench } from 'lucide-react';

export type CategoryKey =
  | 'fuel'
  | 'license'
  | 'spare_parts'
  | 'advance'
  | 'internet_advance'
  | 'other';

export interface CustodyCategoryMeta {
  key: CategoryKey;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  pastelBg: string;
  barColor: string;
  pillCls: string;
}

export interface CategoryBreakdownItem extends CustodyCategoryMeta {
  total: number;
  count: number;
  pct: number;
}

export const CATEGORIES: CustodyCategoryMeta[] = [
  {
    key: 'fuel',
    label: 'وقود',
    icon: Fuel,
    pastelBg: 'bg-[#fef3c7] dark:bg-amber-500/20',
    barColor: 'bg-amber-500',
    pillCls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
  },
  {
    key: 'spare_parts',
    label: 'قطع غيار',
    icon: Wrench,
    pastelBg: 'bg-[#f3e8ff] dark:bg-purple-500/20',
    barColor: 'bg-purple-500',
    pillCls: 'bg-purple-500/15 text-purple-800 dark:text-purple-300'
  },
  {
    key: 'advance',
    label: 'سلفة',
    icon: Banknote,
    pastelBg: 'bg-[#e0e7ff] dark:bg-indigo-500/20',
    barColor: 'bg-indigo-500',
    pillCls: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300'
  },
  {
    key: 'internet_advance',
    label: 'سلفة نت',
    icon: Wifi,
    pastelBg: 'bg-[#e0f2fe] dark:bg-sky-500/20',
    barColor: 'bg-sky-500',
    pillCls: 'bg-sky-500/15 text-sky-800 dark:text-sky-300'
  },
  {
    key: 'license',
    label: 'رخصة',
    icon: FileText,
    pastelBg: 'bg-[#ffedd5] dark:bg-orange-500/20',
    barColor: 'bg-[#e15200]',
    pillCls: 'bg-orange-500/15 text-orange-800 dark:text-orange-300'
  },
  {
    key: 'other',
    label: 'مصاريف أخرى',
    icon: ClipboardList,
    pastelBg: 'bg-[#dcfce7] dark:bg-emerald-500/20',
    barColor: 'bg-emerald-500',
    pillCls: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
  }
];

export function getCategoryMeta(catKey?: string): CustodyCategoryMeta {
  const normalized = String(catKey || 'other')
    .toLowerCase()
    .trim();
  return CATEGORIES.find((c) => c.key === normalized) || CATEGORIES[CATEGORIES.length - 1];
}

export function money(n: number): string {
  const num = Number(n || 0);
  return Number.isInteger(num)
    ? num.toLocaleString('en-US')
    : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function errMsg(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { error?: string } }; message?: string };
  return e?.response?.data?.error || e?.message || fallback;
}
