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
  const empByIdentCode = new Map<string, Employee>();
  for (const emp of rawEmps) {
    const legacyId = String(emp.application_id || '')
      .trim()
      .toLowerCase();
    if (legacyId) empByIdentCode.set(legacyId, emp);

    const rawAssigned = String(emp.assigned_apps || '').trim();
    if (rawAssigned.startsWith('{')) {
      try {
        const parsed = JSON.parse(rawAssigned);
        if (parsed && typeof parsed === 'object') {
          Object.values(parsed).forEach((val) => {
            const clean = String(val || '')
              .trim()
              .toLowerCase();
            if (clean) empByIdentCode.set(clean, emp);
          });
        }
      } catch {
        // ignore malformed JSON
      }
    }
  }

  return rawIdents.map((ident) => {
    if (ident.employee_id) return ident;
    const codeKey = String(ident.code || ident.ninja_id || '')
      .trim()
      .toLowerCase();
    const nameKey = String(ident.name || '')
      .trim()
      .toLowerCase();
    const matched =
      (codeKey ? empByIdentCode.get(codeKey) : undefined) ||
      (nameKey ? empByIdentCode.get(nameKey) : undefined);
    if (!matched) return ident;
    return {
      ...ident,
      employee_id: matched.id,
      employee: {
        id: matched.id,
        name: matched.name,
        phone: matched.phone,
        key_number: matched.key_number
      }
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

      if (statusFilter === 'ACTIVE' && item.is_blocked) return false;
      if (statusFilter === 'BLOCKED' && !item.is_blocked) return false;
      if (statusFilter === 'LINKED' && (!item.employee_id || item.is_blocked)) return false;
      if (statusFilter === 'UNLINKED' && (item.employee_id || item.is_blocked)) return false;

      if (q) {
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
          item.employee?.key_number
        ]);
      }
      return true;
    })
    .sort((a, b) => {
      if (Boolean(a.is_blocked) !== Boolean(b.is_blocked)) return a.is_blocked ? 1 : -1;
      return (a.name || '').localeCompare(b.name || '', 'ar');
    });
}
