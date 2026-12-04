import type { Employee } from '@/types/aams';
import type { IdentifierPerformance } from '@/types/target';

export type CanonicalAppKey = 'keeta' | 'ninja' | 'hungerstation' | 'toyou' | string;

export interface EmployeeAssignedIdentifier {
  appType: CanonicalAppKey; // e.g. 'keeta' | 'ninja' | 'hungerstation' | 'toyou'
  code: string;
}

export function normalizeAppKey(raw?: string | null): CanonicalAppKey {
  const s = String(raw || '').trim();
  if (!s) return '';
  const u = s.toUpperCase();
  if (u.includes('KEETA') || s.includes('كيتا')) return 'keeta';
  if (u.includes('HUNGER') || s.includes('هنجر') || s.includes('هنقر')) return 'hungerstation';
  if (u.includes('TOYOU') || u.includes('TOYO') || s.includes('تو يو')) return 'toyou';
  if (u.includes('NINJA') || s.includes('نينجا')) return 'ninja';
  return s.toLowerCase();
}

export function getAppDisplayInfo(appType?: string | null): {
  key: CanonicalAppKey;
  label: string;
  logo: string;
  storageKey: string;
  badgeCls: string;
} {
  const key = normalizeAppKey(appType);
  if (key === 'keeta') {
    return {
      key,
      label: 'كيتا',
      logo: '/keeta.png',
      storageKey: 'KEETA',
      badgeCls: 'border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10'
    };
  }
  if (key === 'hungerstation') {
    return {
      key,
      label: 'هنقرستيشن',
      logo: '/hungerstation.png',
      storageKey: 'HUNGER',
      badgeCls: 'border-yellow-500/40 text-yellow-700 dark:text-yellow-300 bg-yellow-500/10'
    };
  }
  if (key === 'toyou') {
    return {
      key,
      label: 'تو يو',
      logo: '/toyou.png',
      storageKey: 'TOYOU',
      badgeCls: 'border-sky-500/40 text-sky-700 dark:text-sky-300 bg-sky-500/10'
    };
  }
  if (key === 'ninja') {
    return {
      key,
      label: 'نينجا',
      logo: '/ninja.png',
      storageKey: 'NINJA',
      badgeCls: 'border-purple-500/40 text-purple-700 dark:text-purple-300 bg-purple-500/10'
    };
  }
  return {
    key,
    label: String(appType || '').trim() || 'تطبيق',
    logo: '/app-icon.png',
    storageKey: String(appType || 'APP').trim().toUpperCase(),
    badgeCls: 'border-border text-muted-foreground bg-muted/40'
  };
}

/**
 * Extracts all unique (appType, code) pairs linked to an employee from both
 * `application_type`/`application_id` and `assigned_apps` JSON (object or array).
 */
export function parseEmployeeIdentifiers(
  emp?: Pick<Employee, 'application_id' | 'application_type' | 'assigned_apps'> | null
): EmployeeAssignedIdentifier[] {
  if (!emp) return [];
  const out: EmployeeAssignedIdentifier[] = [];
  const seen = new Set<string>();

  const pushUnique = (rawApp?: string | null, rawCode?: string | null) => {
    const code = String(rawCode || '').trim();
    const appType = normalizeAppKey(rawApp);
    if (!code && !appType) return;
    const key = `${appType}::${code}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ appType: appType || 'ninja', code });
  };

  // Primary first so it remains first in the list
  if (emp.application_id?.trim()) {
    pushUnique(emp.application_type, emp.application_id);
  }

  // Merge assigned_apps (supports both {"KEETA":"123","HUNGER":"13"} and [{app_name, code}])
  const rawAssigned = String(emp.assigned_apps || '').trim();
  if (rawAssigned) {
    try {
      const parsed = JSON.parse(rawAssigned);
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          const code = String(entry?.account_id || entry?.code || entry?.id || '').trim();
          const app = String(entry?.app_name || entry?.app || entry?.application_type || '').trim();
          if (code) pushUnique(app, code);
        }
      } else if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          const code = String(v || '').trim();
          if (code) pushUnique(k, code);
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }

  return out;
}

/**
 * Serializes a list of assigned identifiers into the backend's `assigned_apps` JSON string.
 */
export function serializeAssignedApps(list: EmployeeAssignedIdentifier[]): string {
  if (list.length === 0) return '';
  const map: Record<string, string> = {};
  for (const item of list) {
    const code = item.code.trim();
    if (!code) continue;
    const info = getAppDisplayInfo(item.appType);
    // If multiple codes exist for the same app, keep the canonical key for the first and indexed key for extra
    if (!map[info.storageKey]) {
      map[info.storageKey] = code;
    } else if (map[info.storageKey] !== code) {
      map[`${info.storageKey}_2`] = code;
    }
  }
  return Object.keys(map).length > 0 ? JSON.stringify(map) : '';
}

export function matchIdentifierRecord(
  entry: EmployeeAssignedIdentifier,
  identifiers: IdentifierPerformance[]
): IdentifierPerformance | null {
  const cleanCode = entry.code.trim();
  if (!cleanCode || !Array.isArray(identifiers) || identifiers.length === 0) return null;
  const targetApp = normalizeAppKey(entry.appType);
  const codeEq = (it: IdentifierPerformance) =>
    String(it.code || it.ninja_id || '').trim() === cleanCode;
  if (targetApp) {
    const exact = identifiers.find((it) => codeEq(it) && normalizeAppKey(it.app_name) === targetApp);
    if (exact) return exact;
  }
  return identifiers.find(codeEq) || null;
}
