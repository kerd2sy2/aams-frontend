import { smartMatch } from '@/lib/aams/smart-search';
import type { IdentifierPerformance } from '@/types/target';
import type { Employee } from '@/types/aams';

export type AppCategory = 'ALL' | 'NINJA' | 'KEETA' | 'HUNGER' | 'TOYOU' | 'OTHER';
export type StatusFilter = 'ALL' | 'ACTIVE' | 'BLOCKED' | 'LINKED' | 'UNLINKED';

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

export function hydrateIdentifiers(
  rawIdents: IdentifierPerformance[],
  rawEmps: Employee[]
): IdentifierPerformance[] {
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

    // Keep any backend-supplied primary employee if not already in linked
    if (ident.employee && !linked.some((x) => x.id === ident.employee!.id)) {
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

export function computeIdentifierCounts(identifiers: IdentifierPerformance[]) {
  let ninja = 0;
  let keeta = 0;
  let hunger = 0;
  let toyou = 0;
  let other = 0;
  let blocked = 0;
  let linkedActive = 0;
  let unlinkedActive = 0;

  identifiers.forEach((item) => {
    if (item.is_blocked) {
      blocked++;
      return;
    }
    const m = getAppMeta(item.app_name);
    if (m.key === 'NINJA') ninja++;
    else if (m.key === 'KEETA') keeta++;
    else if (m.key === 'HUNGER') hunger++;
    else if (m.key === 'TOYOU') toyou++;
    else other++;

    if (item.employee_id) linkedActive++;
    else unlinkedActive++;
  });

  const active = linkedActive + unlinkedActive;
  return {
    total: active,
    ninja,
    keeta,
    hunger,
    toyou,
    other,
    blocked,
    active,
    linked: linkedActive,
    unlinked: unlinkedActive
  };
}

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
      if (appFilter !== 'ALL') {
        if (appFilter === 'OTHER') {
          if (['NINJA', 'KEETA', 'HUNGER', 'TOYOU'].includes(meta.key)) return false;
        } else if (meta.key !== appFilter) {
          return false;
        }
      }

      if (q) {
        const linkedNames = (item.linked_employees || []).flatMap((e) => [e.name, e.key_number]);
        return smartMatch(q, [
          item.name,
          item.name_ar,
          item.name_en,
          item.code,
          item.ninja_id,
          item.mobile,
          item.app_name,
          meta.label,
          item.employee?.name,
          item.employee?.key_number,
          ...linkedNames
        ]);
      }

      if (statusFilter === 'ACTIVE' && item.is_blocked) return false;
      if (statusFilter === 'BLOCKED' && !item.is_blocked) return false;
      if (statusFilter === 'LINKED' && (!item.employee_id || item.is_blocked)) return false;
      if (statusFilter === 'UNLINKED' && (item.employee_id || item.is_blocked)) return false;

      return true;
    })
    .sort((a, b) => {
      if (Boolean(a.is_blocked) !== Boolean(b.is_blocked)) return a.is_blocked ? 1 : -1;
      return (a.name || '').localeCompare(b.name || '', 'ar');
    });
}
