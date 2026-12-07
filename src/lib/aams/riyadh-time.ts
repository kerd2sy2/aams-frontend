import { TZDate } from '@date-fns/tz';
import { format as dateFnsFormat } from 'date-fns';
import type { FormatOptions, Locale } from 'date-fns';

const RIYADH_TZ = 'Asia/Riyadh';

export function formatRiyadh(
  date: string | Date | number | null | undefined,
  formatStr: string,
  options?: FormatOptions & { locale?: Locale }
): string {
  if (date === null || date === undefined) return '';
  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) return '';
  const tzDate = new TZDate(parsed, RIYADH_TZ);
  return dateFnsFormat(tzDate, formatStr, options);
}

export function formatRiyadhDate(date: string | Date | number | null | undefined): string {
  return formatRiyadh(date, 'yyyy-MM-dd');
}

export function getTodayRiyadh(): string {
  const now = new Date();
  const tzDate = new TZDate(now, RIYADH_TZ);
  return dateFnsFormat(tzDate, 'yyyy-MM-dd');
}

/**
 * Returns the operational date range for delivery shifts.
 * The operational day cut-off is 06:00 AM (Riyadh timezone).
 * Before 06:00 AM: belongs to yesterday's cycle, so it returns yesterday as start and today as end.
 * From 06:00 AM onwards: returns today.
 */
export function getOperationalDateRange(): { startDate: string; endDate: string } {
  const now = new Date();
  const tzDate = new TZDate(now, RIYADH_TZ);
  const hours = tzDate.getHours();

  if (hours < 6) {
    const yesterday = new Date(tzDate);
    yesterday.setDate(yesterday.getDate() - 1);
    return {
      startDate: dateFnsFormat(yesterday, 'yyyy-MM-dd'),
      endDate: dateFnsFormat(tzDate, 'yyyy-MM-dd')
    };
  }

  const todayStr = dateFnsFormat(tzDate, 'yyyy-MM-dd');
  return {
    startDate: todayStr,
    endDate: todayStr
  };
}

export function getOperationalTodayRiyadh(now: Date = new Date()): string {
  const tzDate = new TZDate(now, RIYADH_TZ);
  if (tzDate.getHours() < 6) {
    const yesterday = new TZDate(tzDate.getTime() - 24 * 60 * 60 * 1000, RIYADH_TZ);
    return dateFnsFormat(yesterday, 'yyyy-MM-dd');
  }
  return dateFnsFormat(tzDate, 'yyyy-MM-dd');
}

export type DriverShift = 'morning' | 'evening' | 'flexible';

export function normalizeDriverShift(shift?: string | null): DriverShift {
  const normalized = String(shift || '')
    .trim()
    .toLowerCase();
  if (normalized === 'flexible') return 'flexible';
  if (normalized === 'evening' || normalized === 'night') return 'evening';
  return 'morning';
}

export function getRiyadhHour(now: Date = new Date()): number {
  const tzDate = new TZDate(now, RIYADH_TZ);
  return tzDate.getHours();
}

const isKeetaToken = (raw: string): boolean => {
  const s = raw.trim().toLowerCase();
  if (!s) return false;
  return s.includes('keeta') || s.includes('كيتا') || s.includes('كينتا');
};

/**
 * Returns true if the driver is Keeta-only based on assigned_apps (when non-empty),
 * or if application_type contains keeta/كيتا/كينتا when assigned_apps is empty.
 */
export function isKeetaDriver(
  applicationType?: string | null,
  assignedApps?: string | null
): boolean {
  const rawAssigned = String(assignedApps || '').trim();
  if (rawAssigned) {
    let tokens: string[] = [];
    if (rawAssigned.startsWith('{') || rawAssigned.startsWith('[')) {
      try {
        const parsed: unknown = JSON.parse(rawAssigned);
        if (Array.isArray(parsed)) {
          tokens = parsed.map((v) => String(v ?? '').trim()).filter(Boolean);
        } else if (parsed && typeof parsed === 'object') {
          const entries = Object.entries(parsed as Record<string, unknown>);
          const activeKeys = entries
            .filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== '')
            .map(([key]) => key.trim())
            .filter(Boolean);
          tokens =
            activeKeys.length > 0 ? activeKeys : entries.map(([key]) => key.trim()).filter(Boolean);
        }
      } catch {
        tokens = rawAssigned
          .split(/[,;|/]/)
          .map((s) => s.trim())
          .filter(Boolean);
      }
    } else {
      tokens = rawAssigned
        .split(/[,;|/]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }

    if (tokens.length > 0) {
      return tokens.every(isKeetaToken);
    }
  }

  return isKeetaToken(String(applicationType || ''));
}

/**
 * Operational day starts at 06:00 AM Asia/Riyadh.
 * - Morning shift ('morning', 06:00 - 18:00): absent if not started by 02:00 PM (14:00).
 * - Evening shift ('evening', 12:00 - 00:00): absent if not started by 08:00 PM (20:00).
 * - Flexible shift ('flexible', Keeta): evaluated via hasFlexibleShiftCutoffPassed.
 */
export function hasShiftCutoffPassed(shift?: string | null, now: Date = new Date()): boolean {
  const normalized = normalizeDriverShift(shift);
  if (normalized === 'flexible') return false;
  const hour = getRiyadhHour(now);
  const opHour = hour < 6 ? hour + 24 : hour;
  if (normalized === 'evening') {
    return opHour >= 20;
  }
  return opHour >= 14;
}

/**
 * Evaluates whether a flexible/Keeta driver's shift cutoff has passed.
 * Uses cutoffAt if valid ISO string; otherwise computes expected start time-of-day
 * on the current operational day + 8h grace. If no lastShiftStartAt, returns false (pending).
 */
export function hasFlexibleShiftCutoffPassed(
  lastShiftStartAt?: string | null,
  cutoffAt?: string | null,
  now: Date = new Date()
): boolean {
  if (cutoffAt) {
    const parsedCutoff = new Date(cutoffAt);
    if (!Number.isNaN(parsedCutoff.getTime())) {
      return now.getTime() >= parsedCutoff.getTime();
    }
  }

  if (!lastShiftStartAt) return false;
  const parsedLast = new Date(lastShiftStartAt);
  if (Number.isNaN(parsedLast.getTime())) return false;

  const lastTz = new TZDate(parsedLast, RIYADH_TZ);
  const lastHour = lastTz.getHours();
  const lastMinute = lastTz.getMinutes();
  const lastSecond = lastTz.getSeconds();

  const opDateStr = getOperationalTodayRiyadh(now);
  const [y, m, d] = opDateStr.split('-').map(Number);
  const opDayOffset = lastHour < 6 ? 1 : 0;

  // Asia/Riyadh is fixed UTC+3 (no DST)
  const expectedStartMs = Date.UTC(y, m - 1, d + opDayOffset, lastHour - 3, lastMinute, lastSecond);
  const cutoffMs = expectedStartMs + 8 * 60 * 60 * 1000;
  return now.getTime() >= cutoffMs;
}
