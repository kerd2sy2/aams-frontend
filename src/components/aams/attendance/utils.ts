import type { AttendanceInfo } from '@/types/aams';

export type FilterTab = 'all' | 'present' | 'pending' | 'absent';

export const STATUS_OPTIONS = [
  { value: 'present', label: 'حاضر', isPresent: true },
  { value: 'absent', label: 'غائب بدون عذر', isPresent: false },
  { value: 'excused', label: 'غائب بعذر', isPresent: false },
  { value: 'no_shift', label: 'بدون شيفت / راحة', isPresent: false },
  { value: 'sick_with_report', label: 'مرضي بتقرير طبي', isPresent: false },
  { value: 'sick_without_report', label: 'مرضي بدون تقرير', isPresent: false },
  { value: 'doc_issue', label: 'مشكلة أوراق / إقامة', isPresent: false }
] as const;

export function getRiyadhToday(): string {
  const now = new Date();
  const riyadh = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return riyadh.toISOString().split('T')[0];
}

export function getInitialAttendanceDate(): string {
  const now = new Date();
  const riyadh = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  if (riyadh.getUTCHours() < 6) {
    const yesterday = new Date(riyadh.getTime() - 24 * 60 * 60 * 1000);
    return yesterday.toISOString().split('T')[0];
  }
  return riyadh.toISOString().split('T')[0];
}

export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return getRiyadhToday();
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
  return d.toISOString().split('T')[0];
}

function parseKeySortValue(key?: string): { hasKey: boolean; num: number | null; raw: string } {
  const raw = String(key ?? '').trim();
  if (!raw) return { hasKey: false, num: null, raw: '' };
  const digits = raw.replace(/[^\d]/g, '');
  const num = digits ? Number.parseInt(digits, 10) : null;
  return { hasKey: true, num: Number.isNaN(num) ? null : num, raw };
}

export function compareByKeyAsc(a: AttendanceInfo, b: AttendanceInfo): number {
  const ka = parseKeySortValue(a.key_number);
  const kb = parseKeySortValue(b.key_number);
  if (ka.hasKey !== kb.hasKey) return ka.hasKey ? -1 : 1;
  if (ka.num !== null && kb.num !== null && ka.num !== kb.num) {
    return ka.num - kb.num;
  }
  if (ka.raw !== kb.raw) {
    return ka.raw.localeCompare(kb.raw, 'ar', { numeric: true });
  }
  return a.employee_name.localeCompare(b.employee_name, 'ar');
}

export function formatArabicDateLabel(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('ar-SA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export function formatRiyadhTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ar-SA', {
    timeZone: 'Asia/Riyadh',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function getStatusMeta(status: string): {
  label: string;
  isPresent: boolean;
  className: string;
} {
  switch (status) {
    case 'present':
      return {
        label: 'حاضر',
        isPresent: true,
        className:
          'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
      };
    case 'pending_shift':
      return {
        label: 'انتظار الوردية',
        isPresent: false,
        className:
          'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300'
      };
    case 'excused':
      return {
        label: 'غائب بعذر',
        isPresent: false,
        className:
          'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
      };
    case 'no_shift':
      return {
        label: 'بدون شيفت',
        isPresent: false,
        className:
          'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300'
      };
    case 'sick_with_report':
      return {
        label: 'مرضي بتقرير',
        isPresent: false,
        className:
          'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'
      };
    case 'sick_without_report':
      return {
        label: 'مرضي بدون تقرير',
        isPresent: false,
        className:
          'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300'
      };
    case 'doc_issue':
      return {
        label: 'مشكلة أوراق',
        isPresent: false,
        className:
          'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300'
      };
    default:
      return {
        label: 'غائب',
        isPresent: false,
        className:
          'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
      };
  }
}
