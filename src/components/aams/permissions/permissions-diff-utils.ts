import type React from 'react';
import { PERMISSION_GROUPS, SUPER_ADMIN_PERMISSION_GROUP } from '@/lib/aams/permissions';
import type {
  PermissionGroup,
  PermissionItem,
  PermissionLevel,
  PermissionScope,
  PermissionSection
} from '@/types/aams';
import {
  BarChart3,
  Building2,
  Car,
  Clock,
  Crown,
  FileCheck2,
  FileText,
  Globe,
  Landmark,
  LifeBuoy,
  Monitor,
  Package,
  Settings,
  ShieldCheck,
  Smartphone,
  Store,
  Users,
  Wallet,
  Wrench
} from 'lucide-react';

export type StatusFilter = 'all' | 'enabled' | 'disabled';

export interface PermissionDiffStats {
  added: number;
  removed: number;
  hasChanges: boolean;
}

export interface ModulePermissionStats {
  enabled: number;
  total: number;
  matching: number;
}

export const ALL_GROUPS: PermissionGroup[] = [SUPER_ADMIN_PERMISSION_GROUP, ...PERMISSION_GROUPS];

export const SECTION_LABELS: Record<PermissionSection, string> = {
  core: 'التحكم الشامل والفروع',
  operations: 'التشغيل والميدان والعهدة',
  hr_finance: 'الموارد البشرية والمالية',
  system: 'الإدارة والنظام'
};

export const SECTION_ORDER: PermissionSection[] = ['core', 'operations', 'hr_finance', 'system'];

export const GROUP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  super_admin: Crown,
  guards: ShieldCheck,
  branches: Building2,
  employees: Users,
  work: Clock,
  custody: Wallet,
  fleet: Car,
  maintenance: Wrench,
  inventory: Package,
  investigations: FileCheck2,
  hr_documents: FileText,
  finance_violations: Landmark,
  tickets: LifeBuoy,
  reports: BarChart3,
  partners: Store,
  admin: Settings
};

export const LEVEL_META: Record<PermissionLevel, { label: string; className: string }> = {
  super: {
    label: 'شامل',
    className:
      'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-300/60 dark:border-purple-800'
  },
  guard: {
    label: 'جارد',
    className:
      'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-300/60 dark:border-indigo-800'
  },
  scope: {
    label: 'نطاق',
    className:
      'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-300/60 dark:border-teal-800'
  },
  view: {
    label: 'عرض',
    className:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-800'
  },
  create: {
    label: 'إنشاء / إضافة',
    className: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-300/60 dark:border-sky-800'
  },
  manage: {
    label: 'إدارة وتعديل',
    className:
      'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-300/60 dark:border-amber-800'
  },
  approve: {
    label: 'اعتماد قرار',
    className:
      'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-300/60 dark:border-violet-800'
  },
  export: {
    label: 'تصدير / طباعة',
    className:
      'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-300/60 dark:border-cyan-800'
  },
  delete: {
    label: 'حذف',
    className:
      'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-300/60 dark:border-rose-800'
  }
};

export const SCOPE_META: Record<
  PermissionScope,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  app: { label: 'التطبيق الموحد', icon: Smartphone },
  dashboard: { label: 'لوحة التحكم', icon: Monitor },
  both: { label: 'التطبيق + الداشبورد', icon: Globe }
};

export function parseRolePermissions(rolePerms: unknown): string[] {
  if (Array.isArray(rolePerms)) {
    return rolePerms.filter((p): p is string => typeof p === 'string');
  }
  if (typeof rolePerms === 'string' && rolePerms.trim() !== '') {
    try {
      const parsed = JSON.parse(rolePerms);
      if (Array.isArray(parsed)) {
        return parsed.filter((p): p is string => typeof p === 'string');
      }
    } catch {
      return [];
    }
  }
  return [];
}

export function computePermissionDiff(
  initialPerms: string[],
  currentPerms: string[]
): PermissionDiffStats {
  const initialSet = new Set(initialPerms);
  const currentSet = new Set(currentPerms);
  let added = 0;
  let removed = 0;
  currentSet.forEach((k) => {
    if (!initialSet.has(k)) added++;
  });
  initialSet.forEach((k) => {
    if (!currentSet.has(k)) removed++;
  });
  return { added, removed, hasChanges: added > 0 || removed > 0 };
}

export function matchesPermissionFilter(
  perm: PermissionItem,
  group: PermissionGroup,
  options: {
    isWildcard: boolean;
    safeSelected: string[];
    statusFilter: StatusFilter;
    searchTerm: string;
  }
): boolean {
  const { isWildcard, safeSelected, statusFilter, searchTerm } = options;
  const isChecked = isWildcard || safeSelected.includes(perm.key);
  if (statusFilter === 'enabled' && !isChecked) return false;
  if (statusFilter === 'disabled' && isChecked) return false;

  const q = searchTerm.trim().toLowerCase();
  if (!q) return true;
  return (
    perm.label.toLowerCase().includes(q) ||
    perm.description.toLowerCase().includes(q) ||
    perm.key.toLowerCase().includes(q) ||
    Boolean(perm.note && perm.note.toLowerCase().includes(q)) ||
    group.label.toLowerCase().includes(q)
  );
}
