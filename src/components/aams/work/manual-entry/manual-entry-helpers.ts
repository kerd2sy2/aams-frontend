import { toEnglishDigits } from '@/lib/aams/plate-utils';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import type { ManualIdentifierOption } from '@/components/aams/manual-identifier-picker';
import type { Employee, WorkSessionDetail } from '@/types/aams';

export const ABSENCE_REASONS = [
  'مريض (بتقرير طبي)',
  'مريض بعذر دون تقرير',
  'لا يوجد شفت',
  'غياب بدون إذن',
  'إجازة رسمية / طارئة',
  'عطل في الدباب',
  'عذر شخصي مقبول',
  'أخرى'
] as const;

export interface EntryRow {
  id: string;
  date: string; // YYYY-MM-DD
  orders_count: string;
  distance: string;
  fuel_cost: string;
  application_id: string;
  application_type: string;
  notes: string;
}

export type IdentifierOption = ManualIdentifierOption;

export type GridColKey = 'orders_count' | 'distance' | 'fuel_cost';
export const GRID_COLS: GridColKey[] = ['orders_count', 'distance', 'fuel_cost'];

export type RosterFilter = 'all' | 'missing' | 'complete';

export interface AbsenceTarget {
  employee: Employee;
  date: string;
}

export interface RosterItem {
  emp: Employee;
  isWorking: boolean;
  coveredCount: number;
  missingDays: number;
  needsRedFrame: boolean;
}

export interface RosterSummary {
  all: number;
  missing: number;
  complete: number;
  firstMissingEmployee: Employee | null;
}

export function formatAppLabel(app?: string | null): string {
  const raw = String(app || '').trim();
  if (!raw) return 'عام';
  const upper = raw.toUpperCase();
  if (upper.includes('KEETA') || raw.includes('كيتا')) return 'كيتا';
  if (upper.includes('NINJA') || raw.includes('نينجا')) return 'نينجا';
  if (upper.includes('HUNGER') || raw.includes('هنجر') || raw.includes('هنقر')) return 'هنقرستيشن';
  if (upper.includes('TOYOU') || upper.includes('TOYO') || raw.includes('تو يو')) return 'تو يو';
  return raw;
}

export function makeIdentifierValue(appType?: string | null, appId?: string | null): string {
  return `${String(appType || '').trim()}||${String(appId || '').trim()}`;
}

export function parseEmployeeDefaultApp(
  emp?: Employee | null,
  identifiers?: IdentifierOption[]
): { application_id: string; application_type: string } {
  if (!emp) return { application_id: '', application_type: '' };
  const directId = String(emp.application_id || '').trim();
  const directType = String(emp.application_type || '').trim();
  if (directId || directType) {
    return { application_id: directId, application_type: directType };
  }
  if (emp.assigned_apps) {
    try {
      const parsed = JSON.parse(emp.assigned_apps);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const first = parsed[0];
        const aid = String(first?.account_id || first?.code || first?.id || '').trim();
        const atype = String(first?.app_name || first?.app || first?.application_type || '').trim();
        if (aid || atype) return { application_id: aid, application_type: atype };
      }
    } catch {
      // ignore malformed JSON
    }
  }
  if (identifiers && identifiers.length > 0) {
    const linked = identifiers.find((i) => i.employeeId && i.employeeId === String(emp.id));
    if (linked) {
      return { application_id: linked.code, application_type: linked.appType };
    }
  }
  return { application_id: '', application_type: '' };
}

export function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  try {
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3) return formatDateInput(new Date());
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + days);
    return formatDateInput(d);
  } catch {
    return formatDateInput(new Date());
  }
}

export function formatArabicDayName(dateStr: string): string {
  try {
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3) return dateStr;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString('ar-SA', {
      weekday: 'short',
      month: 'numeric',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

export function extractSessionDateKey(s: WorkSessionDetail): string {
  if (!s.start_time) return '';
  try {
    const d = new Date(s.start_time);
    if (isNaN(d.getTime())) return String(s.start_time).slice(0, 10);
    // Match backend FindCompletedSessionsByEmployeeAndDate & GetReports (pure Asia/Riyadh calendar date)
    const riyadhMs = d.getTime() + 3 * 60 * 60 * 1000;
    const rd = new Date(riyadhMs);
    const y = rd.getUTCFullYear();
    const m = String(rd.getUTCMonth() + 1).padStart(2, '0');
    const day = String(rd.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch {
    return String(s.start_time).slice(0, 10);
  }
}

export interface ParsedAppOrderItem {
  app_type: string;
  app_id: string;
  orders_count: number;
}

export function parseSessionAppOrders(existingList?: WorkSessionDetail[]): ParsedAppOrderItem[] {
  if (!existingList || existingList.length === 0) return [];
  const items: ParsedAppOrderItem[] = [];
  for (const s of existingList) {
    const raw = (s as { app_orders_json?: string | null }).app_orders_json;
    if (typeof raw === 'string' && raw.trim().startsWith('[')) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const entry of parsed) {
            const appType = String(entry?.app_type || '').trim();
            const appId = String(entry?.app_id || '').trim();
            const ordersCount = Math.max(0, Number(entry?.orders_count ?? 0) || 0);
            if (appType || appId) {
              items.push({ app_type: appType, app_id: appId, orders_count: ordersCount });
            }
          }
        }
      } catch {
        // ignore malformed JSON
      }
    }
  }
  return items;
}

export function summarizeDaySessions(existingList?: WorkSessionDetail[]) {
  if (!existingList || existingList.length === 0) return null;
  const orders = existingList.reduce((sum, s) => sum + Number(s.orders_count ?? 0), 0);
  const distance = existingList.reduce((sum, s) => sum + Number(s.distance ?? 0), 0);
  const fuel = existingList.reduce((sum, s) => sum + Number(s.fuel_cost ?? 0), 0);
  const latest = existingList[existingList.length - 1];
  return {
    orders,
    distance: Math.round(distance * 10) / 10,
    fuel: Math.round(fuel * 100) / 100,
    application_id: String(latest?.application_id || '').trim(),
    application_type: String(latest?.application_type || '').trim(),
    notes: latest?.notes || ''
  };
}

export function parseKeyNumber(keyStr?: string | null): number | null {
  if (!keyStr) return null;
  const match = toEnglishDigits(String(keyStr)).match(/\d+/);
  if (match) {
    const n = parseInt(match[0], 10);
    return isNaN(n) ? null : n;
  }
  return null;
}

export function compareEmployeesByKey(a: Employee, b: Employee): number {
  const keyA = parseKeyNumber(a.key_number);
  const keyB = parseKeyNumber(b.key_number);
  if (keyA !== null && keyB !== null) {
    if (keyA !== keyB) return keyA - keyB;
    return (a.name || '').localeCompare(b.name || '', 'ar');
  }
  if (keyA !== null) return -1;
  if (keyB !== null) return 1;
  return (a.name || '').localeCompare(b.name || '', 'ar');
}

export function getCompletedEndDayForMonth(monthStr: string): number {
  const [y, m] = monthStr.split('-').map(Number);
  if (!y || !m) return 0;

  // Strictly up to Riyadh calendar YESTERDAY (e.g. today=6 -> days 1..5, never including today)
  const todayRiyadhStr = getTodayRiyadh();
  const yesterdayRiyadhStr = addDaysToDateStr(todayRiyadhStr, -1);
  const [opY, opM, opD] = yesterdayRiyadhStr.split('-').map(Number);

  if (y < opY || (y === opY && m < opM)) {
    return new Date(y, m, 0).getDate();
  }
  if (y === opY && m === opM) {
    return Math.max(0, opD);
  }
  return 0;
}

export function generateMonthRows(
  monthStr: string,
  sessionsMap?: Map<string, WorkSessionDetail[]>,
  defaultApp?: { application_id: string; application_type: string }
): EntryRow[] {
  const [y, m] = monthStr.split('-').map(Number);
  if (!y || !m) return [];

  const targetEndDay = getCompletedEndDayForMonth(monthStr);

  const defId = defaultApp?.application_id || '';
  const defType = defaultApp?.application_type || '';

  const generatedRows: EntryRow[] = [];
  const includedDates = new Set<string>();
  const pushRowsForDate = (dateKey: string, idPrefix: string, sessions?: WorkSessionDetail[]) => {
    const summary = summarizeDaySessions(sessions);
    const appOrders = parseSessionAppOrders(sessions);
    if (summary && appOrders.length > 1) {
      appOrders.forEach((appItem, appIdx) => {
        generatedRows.push({
          id: `${idPrefix}-app-${appIdx}`,
          date: dateKey,
          orders_count: String(appItem.orders_count),
          distance: appIdx === 0 ? String(summary.distance) : '',
          fuel_cost: appIdx === 0 ? String(summary.fuel) : '',
          application_id: appItem.app_id || defId,
          application_type: appItem.app_type || defType,
          notes: appIdx === 0 ? summary.notes || '' : ''
        });
      });
      return;
    }

    const rowAppId = summary ? summary.application_id || defId : defId;
    const rowAppType = summary ? summary.application_type || defType : defType;
    generatedRows.push({
      id: idPrefix,
      date: dateKey,
      orders_count: summary ? String(summary.orders) : '',
      distance: summary ? String(summary.distance) : '',
      fuel_cost: summary ? String(summary.fuel) : '',
      application_id: rowAppId,
      application_type: rowAppType,
      notes: summary?.notes || ''
    });
  };

  for (let d = 1; d <= targetEndDay; d++) {
    const dateKey = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    includedDates.add(dateKey);
    pushRowsForDate(dateKey, `row-${dateKey}-${d}`, sessionsMap?.get(dateKey));
  }

  // Also preserve any already-saved sessions in this month after targetEndDay (e.g. added manually via "+ يوم")
  if (sessionsMap) {
    const monthPrefix = `${y}-${String(m).padStart(2, '0')}-`;
    const extraDates = Array.from(sessionsMap.keys())
      .filter((dk) => dk.startsWith(monthPrefix) && !includedDates.has(dk))
      .sort();
    extraDates.forEach((dateKey, idx) => {
      const daySessions = sessionsMap.get(dateKey);
      if (!daySessions || daySessions.length === 0) return;
      pushRowsForDate(dateKey, `row-${dateKey}-extra-${idx}`, daySessions);
    });
  }

  return generatedRows;
}
