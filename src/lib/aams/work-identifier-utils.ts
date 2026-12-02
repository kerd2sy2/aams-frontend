import { toEnglishDigits } from '@/lib/aams/plate-utils';
import { smartMatch } from '@/lib/aams/smart-search';
import type { Employee } from '@/types/aams';
import type { IdentifierPerformance } from '@/types/target';

export type DeliveryPlatformKey = 'keeta' | 'hungerstation' | 'ninja';
export type AssignedAppsMap = Partial<Record<DeliveryPlatformKey, string>>;

export interface SelectedPlatformItem {
  appKey: DeliveryPlatformKey;
  code: string;
}

export interface NormalizedIdentifier {
  id: string;
  code: string;
  driverName: string;
  imageUrl?: string;
  accountStatus?: string;
  isBlocked: boolean;
  appKey: DeliveryPlatformKey;
  appNameAr: string;
  linkedEmployeeName?: string;
}

export const PLATFORM_KEYS: DeliveryPlatformKey[] = ['keeta', 'hungerstation', 'ninja'];

export const PLATFORM_LOGOS: Record<DeliveryPlatformKey, string> = {
  keeta: '/keeta.png',
  ninja: '/ninja.png',
  hungerstation: '/hungerstation.png'
};

export function normalizePlatformKey(raw?: string | null): DeliveryPlatformKey | 'unassigned' {
  const v = String(raw || '').trim().toLowerCase();
  if (!v) return 'unassigned';
  if (v.includes('keeta') || v.includes('كيتا') || v.includes('كينتا')) return 'keeta';
  if (v.includes('ninja') || v.includes('نينجا')) return 'ninja';
  if (v.includes('hunger') || v.includes('هنجر') || v.includes('هنقر')) return 'hungerstation';
  return 'unassigned';
}

export function getPlatformLabelAr(key: DeliveryPlatformKey | 'unassigned'): string {
  if (key === 'keeta') return 'كيتا (Keeta)';
  if (key === 'ninja') return 'نينجا (Ninja)';
  if (key === 'hungerstation') return 'هنجر (HungerStation)';
  return 'غير محدد';
}

export function getPlatformShortLabelAr(key: DeliveryPlatformKey): string {
  if (key === 'keeta') return 'كيتا';
  if (key === 'ninja') return 'نينجا';
  return 'هنجر';
}

export function getPlatformColor(key: DeliveryPlatformKey | 'unassigned'): string {
  if (key === 'keeta') return '#ea580c';
  if (key === 'ninja') return '#10b981';
  if (key === 'hungerstation') return '#f59e0b';
  return '#64748b';
}

export function toBackendAppName(key: string): string {
  const norm = normalizePlatformKey(key);
  if (norm === 'keeta') return 'KEETA';
  if (norm === 'ninja') return 'NINJA';
  if (norm === 'hungerstation') return 'HUNGER';
  return '';
}

/** Parses employee.assigned_apps JSON and merges legacy application_type/application_id. */
export function parseAssignedAppsMap(
  assignedAppsRaw?: string | null,
  legacyAppType?: string | null,
  legacyAppId?: string | null
): AssignedAppsMap {
  const result: AssignedAppsMap = {};
  if (assignedAppsRaw && typeof assignedAppsRaw === 'string') {
    const trimmed = assignedAppsRaw.trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object') {
          Object.entries(parsed).forEach(([k, v]) => {
            const pk = normalizePlatformKey(k);
            const val = typeof v === 'string' ? toEnglishDigits(v).trim() : '';
            if (pk !== 'unassigned' && val) {
              result[pk] = val;
            }
          });
        }
      } catch {
        // ignore malformed legacy JSON
      }
    }
  }
  const legacyKey = normalizePlatformKey(legacyAppType);
  const cleanLegacyId = toEnglishDigits(String(legacyAppId || '').trim());
  if (legacyKey !== 'unassigned' && cleanLegacyId && !result[legacyKey]) {
    result[legacyKey] = cleanLegacyId;
  }
  return result;
}

export function normalizeAndFilterIdentifiers(
  allIdentifiers: IdentifierPerformance[] | undefined,
  platformFilter: DeliveryPlatformKey | 'ALL',
  searchText: string,
  employees: Employee[] = []
): NormalizedIdentifier[] {
  const list = Array.isArray(allIdentifiers) ? allIdentifiers : [];
  const q = toEnglishDigits(searchText.trim());
  const normalized: NormalizedIdentifier[] = [];

  list.forEach((rawItem) => {
    const item = rawItem as IdentifierPerformance & {
      image_url?: string;
      driver_name?: string;
      account_status?: string;
    };
    let resolvedKey = normalizePlatformKey(item.app_name);
    if (resolvedKey === 'unassigned') {
      resolvedKey = normalizePlatformKey(`${item.name || ''} ${item.code || ''}`);
    }
    if (resolvedKey === 'unassigned') return;

    const appKey: DeliveryPlatformKey = resolvedKey;
    const rawName = String(item.name_ar || item.name || '').trim();
    const rawCode = String(item.code || item.ninja_id || '').trim();
    const rawDriver = String(item.driver_name || item.name_en || '').trim();

    const isNameNumeric = /^\d+$/.test(toEnglishDigits(rawName));
    const isCodeNumeric = /^\d+$/.test(toEnglishDigits(rawCode));

    let code = '';
    let driverName = '';
    if (isCodeNumeric) {
      code = toEnglishDigits(rawCode);
      driverName = !isNameNumeric && rawName ? rawName : rawDriver;
    } else if (isNameNumeric) {
      code = toEnglishDigits(rawName);
      driverName = rawDriver || rawCode;
    } else {
      driverName = rawName || rawDriver;
      code = toEnglishDigits(rawCode);
    }

    if (driverName.startsWith('كابتن ') && /^\d+$/.test(driverName.replace('كابتن ', '').trim())) {
      driverName = '';
    }

    const accountStatus = String(
      item.account_status || (item.is_blocked ? 'SUSPENDED_PERM' : 'ACTIVE')
    ).toUpperCase();
    const isBlocked = Boolean(item.is_blocked) || accountStatus === 'SUSPENDED_PERM';

    normalized.push({
      id: String(item.id || `${appKey}_${code || driverName}`),
      code,
      driverName,
      imageUrl: item.avatar || item.image_url || undefined,
      accountStatus,
      isBlocked,
      appKey,
      appNameAr: getPlatformLabelAr(appKey),
      linkedEmployeeName: item.employee?.name
    });
  });

  // Include employee-linked HungerStation IDs if not already present in identifiers API
  employees.forEach((emp) => {
    const appId = toEnglishDigits(String(emp.application_id || '').trim());
    const empApp = normalizePlatformKey(emp.application_type);
    if (!appId || empApp !== 'hungerstation') return;
    normalized.push({
      id: `emp_${emp.id}_${appId}`,
      code: appId,
      driverName: emp.name || '',
      imageUrl: emp.personal_image || undefined,
      accountStatus: 'ACTIVE',
      isBlocked: false,
      appKey: empApp,
      appNameAr: getPlatformLabelAr(empApp),
      linkedEmployeeName: emp.name
    });
  });

  // Deduplicate by appKey + code
  const seen = new Set<string>();
  const deduped: NormalizedIdentifier[] = [];
  for (const it of normalized) {
    const key = it.code ? `${it.appKey}_${it.code}` : `${it.appKey}_${it.driverName.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(it);
  }

  const filtered = deduped.filter((it) => {
    if (platformFilter !== 'ALL' && it.appKey !== platformFilter) return false;
    if (!q && it.isBlocked) return false;
    if (q) {
      return smartMatch(q, [it.code, it.driverName, it.appNameAr, it.appKey, it.linkedEmployeeName]);
    }
    return true;
  });

  const statusRank = (s?: string, blocked?: boolean) => {
    if (blocked || s === 'SUSPENDED_PERM') return 3;
    if (s === 'PRIMARY') return 0;
    if (s === 'ACTIVE') return 1;
    return 2;
  };

  return filtered.sort(
    (a, b) => statusRank(a.accountStatus, a.isBlocked) - statusRank(b.accountStatus, b.isBlocked)
  );
}
