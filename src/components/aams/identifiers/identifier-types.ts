import { smartMatch } from '@/lib/aams/smart-search';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import type { IdentifierPerformance } from '@/types/target';
import type { Employee } from '@/types/aams';

export type AppCategory = 'ALL' | 'NINJA' | 'KEETA' | 'HUNGER' | 'TOYOU' | 'OTHER';
export type StatusFilter = 'ACTIVE' | 'AVAILABLE' | 'BLOCKED';
export type IdentifierViewMode = 'cards' | 'list';

export const PRESET_APPS = [
  { key: 'NINJA', label: 'نينجا', logo: '/ninja.png', color: '#10b981' },
  { key: 'KEETA', label: 'كيتا', logo: '/keeta.png', color: '#ea580c' },
  { key: 'HUNGER', label: 'هنقرستيشن', logo: '/hungerstation.png', color: '#f59e0b' },
  { key: 'TOYOU', label: 'تو يو', logo: '/toyou.png', color: '#ef4444' }
] as const;

export function getAppMeta(rawApp?: string) {
  const up = String(rawApp || '')
    .trim()
    .toUpperCase();
  if (up.includes('KEETA') || up.includes('كيتا')) {
    return { key: 'KEETA', label: 'كيتا', logo: '/keeta.png', color: '#ea580c' };
  }
  if (up.includes('HUNGER') || up.includes('هنجر') || up.includes('هنقر')) {
    return { key: 'HUNGER', label: 'هنقرستيشن', logo: '/hungerstation.png', color: '#f59e0b' };
  }
  if (up.includes('TOYOU') || up.includes('TOYO') || up.includes('تو يو')) {
    return { key: 'TOYOU', label: 'تو يو', logo: '/toyou.png', color: '#ef4444' };
  }
  if (up.includes('NINJA') || up.includes('نينجا') || !up) {
    return { key: 'NINJA', label: 'نينجا', logo: '/ninja.png', color: '#10b981' };
  }
  return { key: up, label: rawApp?.trim() || up, logo: '', color: '#6366f1' };
}

export function resolveAppCategory(rawApp?: string): AppCategory {
  const metaKey = getAppMeta(rawApp).key;
  if (metaKey === 'NINJA' || metaKey === 'KEETA' || metaKey === 'HUNGER' || metaKey === 'TOYOU') {
    return metaKey;
  }
  return 'OTHER';
}

export function getLinkedEmployees(
  item: IdentifierPerformance
): Array<{ id: string; name: string; phone?: string; key_number?: string }> {
  if (item.linked_employees && item.linked_employees.length > 0) {
    return item.linked_employees;
  }
  return item.employee ? [item.employee] : [];
}

/**
 * Clean 3-state operational lifecycle for every identifier:
 * - BLOCKED   (محظور): Suspended / blocked account.
 * - ACTIVE    (نشط):   Unblocked AND linked to >= 1 active courier.
 * - AVAILABLE (متبقي): Unblocked AND unassigned (ready to assign to a courier).
 */
export function getIdentifierState(item: IdentifierPerformance): StatusFilter {
  if (item.is_blocked) return 'BLOCKED';
  return getLinkedEmployees(item).length > 0 ? 'ACTIVE' : 'AVAILABLE';
}

export function hydrateIdentifiers(
  rawIdents: IdentifierPerformance[],
  rawEmps: Employee[]
): IdentifierPerformance[] {
  const activeEmpIds = new Set<string>();
  const inactiveEmpIds = new Set<string>();
  const empsByIdentCode = new Map<string, Employee[]>();

  const addEmpForKey = (key: string, emp: Employee) => {
    const clean = key.trim().toLowerCase();
    if (!clean) return;
    const arr = empsByIdentCode.get(clean) || [];
    if (!arr.some((x) => x.id === emp.id)) {
      arr.push(emp);
      empsByIdentCode.set(clean, arr);
    }
  };

  for (const emp of rawEmps) {
    if (isAbscondedOrResigned(emp)) {
      inactiveEmpIds.add(emp.id);
      continue;
    }
    activeEmpIds.add(emp.id);
    if (emp.application_id) addEmpForKey(String(emp.application_id), emp);

    const rawAssigned = String(emp.assigned_apps || '').trim();
    if (rawAssigned.startsWith('{')) {
      try {
        const parsed = JSON.parse(rawAssigned);
        if (parsed && typeof parsed === 'object') {
          Object.values(parsed).forEach((val) => {
            if (val) addEmpForKey(String(val), emp);
          });
        }
      } catch {
        // ignore malformed JSON
      }
    }
  }

  return rawIdents.map((ident) => {
    const codeKey = String(ident.code || ident.ninja_id || '')
      .trim()
      .toLowerCase();
    const nameKey = String(ident.name || '')
      .trim()
      .toLowerCase();

    const matchedList: Employee[] = [];
    const pushUnique = (list?: Employee[]) => {
      for (const e of list || []) {
        if (!matchedList.some((x) => x.id === e.id)) matchedList.push(e);
      }
    };
    if (codeKey) pushUnique(empsByIdentCode.get(codeKey));
    if (nameKey) pushUnique(empsByIdentCode.get(nameKey));

    const linked: Array<{ id: string; name: string; phone?: string; key_number?: string }> =
      matchedList.map((e) => ({
        id: e.id,
        name: e.name,
        phone: e.phone,
        key_number: e.key_number
      }));

    // Keep backend-supplied primary employee only if not resigned/absconded
    if (
      ident.employee &&
      !inactiveEmpIds.has(ident.employee.id) &&
      (rawEmps.length === 0 || activeEmpIds.has(ident.employee.id)) &&
      !linked.some((x) => x.id === ident.employee!.id)
    ) {
      linked.unshift({
        id: ident.employee.id,
        name: ident.employee.name,
        phone: ident.employee.phone,
        key_number: ident.employee.key_number
      });
    }

    const primary = linked[0] || null;
    return {
      ...ident,
      employee_id: primary ? primary.id : null,
      employee: primary,
      linked_employees: linked
    };
  });
}

export interface IdentifierCountsSummary {
  /** Usable (non-blocked = active + available) counts per app tab */
  ninja: number;
  keeta: number;
  hunger: number;
  toyou: number;
  other: number;
  /** Total counts (including blocked) per app to determine optional tab visibility */
  toyouTotal: number;
  otherTotal: number;
  /** Status counts strictly scoped to the currently selected App tab */
  appActive: number;
  appAvailable: number;
  appBlocked: number;
  appTotal: number;
}

export function computeIdentifierCounts(
  identifiers: IdentifierPerformance[],
  selectedApp: AppCategory
): IdentifierCountsSummary {
  let ninja = 0;
  let keeta = 0;
  let hunger = 0;
  let toyou = 0;
  let other = 0;
  let toyouTotal = 0;
  let otherTotal = 0;

  let appActive = 0;
  let appAvailable = 0;
  let appBlocked = 0;

  for (const item of identifiers) {
    const cat = resolveAppCategory(item.app_name);
    const state = getIdentifierState(item);

    if (cat === 'TOYOU') toyouTotal++;
    else if (cat === 'OTHER') otherTotal++;

    if (state !== 'BLOCKED') {
      if (cat === 'NINJA') ninja++;
      else if (cat === 'KEETA') keeta++;
      else if (cat === 'HUNGER') hunger++;
      else if (cat === 'TOYOU') toyou++;
      else other++;
    }

    if (selectedApp === 'ALL' || cat === selectedApp) {
      if (state === 'ACTIVE') appActive++;
      else if (state === 'AVAILABLE') appAvailable++;
      else appBlocked++;
    }
  }

  return {
    ninja,
    keeta,
    hunger,
    toyou,
    other,
    toyouTotal,
    otherTotal,
    appActive,
    appAvailable,
    appBlocked,
    appTotal: appActive + appAvailable + appBlocked
  };
}

const STATE_RANK: Record<StatusFilter, number> = {
  ACTIVE: 0,
  AVAILABLE: 1,
  BLOCKED: 2
};

export function filterIdentifiers(
  identifiers: IdentifierPerformance[],
  appFilter: AppCategory,
  statusFilter: StatusFilter,
  searchQuery: string
): IdentifierPerformance[] {
  const q = searchQuery.trim();

  return identifiers
    .filter((item) => {
      const meta = getAppMeta(item.app_name);

      // Global Search across ALL apps & ALL statuses (نشط / متبقي / محظور)
      if (q) {
        const linkedNames = getLinkedEmployees(item).flatMap((e) => [
          e.name,
          e.key_number,
          e.phone
        ]);
        return smartMatch(q, [
          item.name,
          item.name_ar,
          item.name_en,
          item.code,
          item.ninja_id,
          item.mobile,
          item.app_name,
          meta.label,
          ...linkedNames
        ]);
      }

      // Normal Browsing: filter by selected App tab + selected 3-state status
      const cat = resolveAppCategory(item.app_name);
      if (appFilter !== 'ALL' && cat !== appFilter) return false;

      return getIdentifierState(item) === statusFilter;
    })
    .sort((a, b) => {
      const stateDiff = STATE_RANK[getIdentifierState(a)] - STATE_RANK[getIdentifierState(b)];
      if (stateDiff !== 0) return stateDiff;
      return (a.name_ar || a.name || '').localeCompare(b.name_ar || b.name || '', 'ar');
    });
}
