'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { employeeApi, roleApi, branchApi } from '@/lib/aams/services';
import { getEmployeeWorkStatus, isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { targetWebApi } from '@/lib/aams/target-api';
import { smartMatch } from '@/lib/aams/smart-search';
import type { Branch, Employee, PaginatedResponse, Role } from '@/types/aams';
import {
  SUPPORT_ROLES,
  sortEmployeesByKey,
  type BranchGroup,
  type DepartmentFilter,
  type WorkStatusFilter
} from './employee-list-helpers';

const SELECTED_BRANCH_STORAGE_KEY = 'aams_employees_selected_branch';
const LAST_EDITED_EMP_STORAGE_KEY = 'aams_employees_last_edited_id';

export function useEmployeesList() {
  const queryClient = useQueryClient();

  const [search] = usePageSearch('ابحث بالاسم، رقم المفتاح، الهوية، الجوال، اللوحة، أو المعرف...');
  const [selectedDept, setSelectedDept] = useState<DepartmentFilter>('ALL');
  const [selectedBranch, setSelectedBranchState] = useState<string>(() => {
    if (typeof window === 'undefined') return 'ALL';
    try {
      return window.sessionStorage.getItem(SELECTED_BRANCH_STORAGE_KEY) || 'ALL';
    } catch {
      return 'ALL';
    }
  });
  const [highlightedEmployeeId, setHighlightedEmployeeId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return window.sessionStorage.getItem(LAST_EDITED_EMP_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const setSelectedBranch = (branchId: string) => {
    setSelectedBranchState(branchId);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(SELECTED_BRANCH_STORAGE_KEY, branchId);
      } catch {
        // ignore storage restrictions
      }
    }
  };
  const [statusFilter, setStatusFilter] = useState<WorkStatusFilter>('ALL');

  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [permissionTarget, setPermissionTarget] = useState<Employee | null>(null);
  const [modalJobRole, setModalJobRole] = useState<string>('DRIVER');
  const [modalRoleId, setModalRoleId] = useState<string>('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const { data: identifiersList = [] } = useQuery({
    queryKey: ['identifiers-performance'],
    queryFn: () => targetWebApi.listIdentifiers(),
    staleTime: 60_000
  });

  const identifierMaps = useMemo(() => {
    const byAppAndCode = new Map<string, (typeof identifiersList)[number]>();
    const byCode = new Map<string, (typeof identifiersList)[number]>();
    const normCat = (s?: string) => {
      const u = String(s || '').toUpperCase();
      if (u.includes('KEETA') || u.includes('كيتا')) return 'KEETA';
      if (u.includes('HUNGER') || u.includes('هنجر') || u.includes('هنقر')) return 'HUNGER';
      if (u.includes('TOYOU') || u.includes('TOYO')) return 'TOYOU';
      if (u.includes('NINJA') || u.includes('نينجا')) return 'NINJA';
      return '';
    };
    for (const it of Array.isArray(identifiersList) ? identifiersList : []) {
      const code = String(it.code || it.ninja_id || '').trim();
      if (!code) continue;
      const cat = normCat(it.app_name);
      if (cat) byAppAndCode.set(`${cat}::${code}`, it);
      if (!byCode.has(code)) byCode.set(code, it);
    }
    return {
      find: (emp: Employee) => {
        const code = String(emp.application_id || '').trim();
        if (!code) return null;
        const cat = normCat(emp.application_type);
        if (cat && byAppAndCode.has(`${cat}::${code}`)) return byAppAndCode.get(`${cat}::${code}`)!;
        return byCode.get(code) ?? null;
      }
    };
  }, [identifiersList]);

  const { data, isLoading } = useOfflineQuery<PaginatedResponse<Employee>>({
    queryKey: ['employees', 1],
    queryFn: () => employeeApi.getAll({ page: 1, limit: 500, sort_by: 'key_number', order: 'asc' }),
    cacheKey: 'employees_page_1'
  });

  // Debounced server-side search so test/demo accounts (excluded from default listing) appear when explicitly searched
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed.length < 2) {
      setDebouncedSearch('');
      return;
    }
    const timer = setTimeout(() => setDebouncedSearch(trimmed), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: remoteSearchData } = useQuery<PaginatedResponse<Employee>>({
    queryKey: ['employees-remote-search', debouncedSearch],
    queryFn: () => employeeApi.getAll({ page: 1, limit: 50, search: debouncedSearch }),
    enabled: debouncedSearch.length >= 2,
    staleTime: 30_000
  });

  const { data: rolesData } = useOfflineQuery<Role[]>({
    queryKey: ['roles-list'],
    queryFn: () => roleApi.getAll(),
    cacheKey: 'roles_all'
  });
  const rolesList = rolesData || [];

  const { data: branchesData } = useOfflineQuery<Branch[]>({
    queryKey: ['branches-list'],
    queryFn: () => branchApi.getAll(),
    cacheKey: 'branches_all'
  });
  const branchesList = branchesData || [];

  const branchMap = useMemo(() => {
    const m = new Map<string, string>();
    branchesList.forEach((b) => m.set(b.id, b.name));
    return m;
  }, [branchesList]);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => employeeApi.delete(id),
    onSuccess: () => {
      clearOfflineMemoryCache();
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['all-employees-cache'] });
      queryClient.invalidateQueries({ queryKey: ['all-employees-manual-entry'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('تم أرشفة الموظف مع الاحتفاظ بجميع طلباته وسجلاته');
      setDeleteTarget(null);
    },
    onError: () => toast.error('فشل في حذف الموظف')
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({
      emp,
      jobRole,
      roleId
    }: {
      emp: Employee;
      jobRole: string;
      roleId: string;
    }) => {
      const matchedRole = rolesList.find((r) => r.id === roleId);
      const perms = matchedRole
        ? Array.isArray(matchedRole.permissions)
          ? JSON.stringify(matchedRole.permissions)
          : String(matchedRole.permissions || '[]')
        : '[]';

      return employeeApi.update(emp.id, {
        name: emp.name,
        national_id: emp.national_id,
        phone: emp.phone || emp.employee_number || '',
        job_role: jobRole,
        role_id: roleId || undefined,
        role_name: matchedRole?.name || '',
        clear_role: !roleId,
        permissions: perms
      } as Partial<Employee>);
    },
    onSuccess: () => {
      clearOfflineMemoryCache();
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success('تم تحديث القسم والصلاحيات بنجاح');
      setPermissionTarget(null);
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string } } };
      toast.error(e.response?.data?.error || 'فشل في تحديث الصلاحيات');
    }
  });

  const allEmployees = useMemo(() => data?.data || [], [data]);

  const countableEmployees = useMemo(
    () => allEmployees.filter((e) => !isAbscondedOrResigned(e)),
    [allEmployees]
  );

  const summary = useMemo(() => {
    let activeDrivers = 0;
    let unavailable = 0;
    let support = 0;
    countableEmployees.forEach((emp) => {
      const r = (emp.job_role || 'DRIVER').toUpperCase();
      const ws = getEmployeeWorkStatus(emp);
      if (SUPPORT_ROLES.has(r)) {
        support++;
      } else if (r === 'DRIVER' || !r) {
        if (ws === 'SICK_LEAVE' || ws === 'DOC_ISSUE') unavailable++;
        else if (ws === 'ACTIVE' || ws === '') activeDrivers++;
      }
    });
    return {
      total: countableEmployees.length,
      activeDrivers,
      unavailable,
      support
    };
  }, [countableEmployees]);

  const branchCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: countableEmployees.length };
    countableEmployees.forEach((emp) => {
      const bId = emp.branch?.id || emp.branch_id || 'unassigned';
      counts[bId] = (counts[bId] || 0) + 1;
    });
    return counts;
  }, [countableEmployees]);

  const filteredEmployees = useMemo(() => {
    const trimmedSearch = search.trim();
    const pool = (() => {
      const remoteItems = remoteSearchData?.data || [];
      if (!trimmedSearch || remoteItems.length === 0) return allEmployees;
      const seen = new Set(allEmployees.map((e) => e.id));
      const merged = [...allEmployees];
      for (const item of remoteItems) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      return merged;
    })();

    const list = pool.filter((emp) => {
      if (selectedBranch !== 'ALL') {
        const bId = emp.branch?.id || emp.branch_id || 'unassigned';
        if (bId !== selectedBranch) return false;
      }

      const r = (emp.job_role || 'DRIVER').toUpperCase();
      if (selectedDept !== 'ALL') {
        if (selectedDept === 'DRIVER') {
          if (
            [
              'SUPERVISOR',
              'MECHANIC',
              'CLEANER',
              'WORKER',
              'ACCOUNTANT',
              'OWNER',
              'MANAGEMENT'
            ].includes(r)
          ) {
            return false;
          }
        } else if (selectedDept === 'CLEANER') {
          if (r !== 'CLEANER' && r !== 'WORKER') return false;
        } else if (selectedDept === 'OWNER') {
          if (r !== 'OWNER' && r !== 'MANAGEMENT') return false;
        } else if (r !== selectedDept) {
          return false;
        }
      }

      const ws = getEmployeeWorkStatus(emp);
      if (statusFilter !== 'ABSCONDED_RESIGNED' && isAbscondedOrResigned(emp)) return false;
      if (statusFilter === 'ACTIVE' && ws !== 'ACTIVE' && ws !== '') return false;
      if (statusFilter === 'UNAVAILABLE' && ws !== 'SICK_LEAVE' && ws !== 'DOC_ISSUE') return false;
      if (statusFilter === 'ABSCONDED_RESIGNED' && !isAbscondedOrResigned(emp)) return false;

      if (trimmedSearch) {
        const matchedIdent = identifierMaps.find(emp);
        return smartMatch(
          search,
          emp.name,
          emp.phone,
          emp.employee_number,
          emp.national_id,
          emp.application_id,
          matchedIdent?.name_ar,
          matchedIdent?.name,
          emp.key_number,
          emp.motorcycle_number
        );
      }

      return true;
    });

    return list.sort(sortEmployeesByKey);
  }, [
    allEmployees,
    remoteSearchData,
    selectedBranch,
    selectedDept,
    statusFilter,
    search,
    identifierMaps
  ]);

  const branchGroups = useMemo<BranchGroup[]>(() => {
    const map = new Map<string, BranchGroup>();

    filteredEmployees.forEach((emp) => {
      const r = (emp.job_role || 'DRIVER').toUpperCase();
      if (r === 'SUPERVISOR') {
        if (!map.has('supervisors')) {
          map.set('supervisors', {
            id: 'supervisors',
            name: 'المشرفين',
            subtitle: 'مشرفو الورديات والميدان',
            isSupport: true,
            employees: []
          });
        }
        map.get('supervisors')!.employees.push(emp);
        return;
      }

      if (r === 'MECHANIC' || r === 'CLEANER' || r === 'WORKER') {
        if (!map.has('maintenance_cleaners')) {
          map.set('maintenance_cleaners', {
            id: 'maintenance_cleaners',
            name: 'الميكانيكية والكلينر',
            subtitle: 'طاقم الصيانة والنظافة والخدمات',
            isSupport: true,
            employees: []
          });
        }
        map.get('maintenance_cleaners')!.employees.push(emp);
        return;
      }

      const branchId = emp.branch?.id || emp.branch_id || 'unassigned';
      const branchName =
        emp.branch?.name ||
        branchMap.get(branchId) ||
        (branchId === 'unassigned' ? 'بدون فرع / الإدارة العامة' : 'الفرع الرئيسي');

      if (!map.has(branchId)) {
        map.set(branchId, {
          id: branchId,
          name: branchName,
          subtitle:
            branchId === 'unassigned' ? 'غير مسندين لفرع محدد' : `مناديب وموظفو ${branchName}`,
          employees: []
        });
      }
      map.get(branchId)!.employees.push(emp);
    });

    const roleOrder: Record<string, number> = {
      SUPERVISOR: 0,
      MECHANIC: 1,
      CLEANER: 2,
      WORKER: 2
    };

    const groupPriority = (g: BranchGroup) => {
      if (g.id === 'maintenance_cleaners') return 4;
      if (g.id === 'supervisors') return 3;
      if (g.id === 'unassigned') return 2;
      if (g.name.includes('الأول')) return 0;
      return 1;
    };

    return Array.from(map.values())
      .map((g) => ({
        ...g,
        employees: g.isSupport
          ? [...g.employees].sort((a, b) => {
              const aOut = isAbscondedOrResigned(a);
              const bOut = isAbscondedOrResigned(b);
              if (aOut !== bOut) return aOut ? 1 : -1;
              const ra = roleOrder[(a.job_role || '').toUpperCase()] ?? 9;
              const rb = roleOrder[(b.job_role || '').toUpperCase()] ?? 9;
              if (ra !== rb) return ra - rb;
              return (a.name || '').localeCompare(b.name || '', 'ar');
            })
          : [...g.employees].sort(sortEmployeesByKey)
      }))
      .sort((a, b) => {
        const pa = groupPriority(a);
        const pb = groupPriority(b);
        if (pa !== pb) return pa - pb;
        return a.name.localeCompare(b.name, 'ar');
      });
  }, [filteredEmployees, branchMap]);

  useEffect(() => {
    if (search.trim()) setCollapsedGroups({});
  }, [search]);

  // Restore scroll & focus on the last edited employee once the list finishes loading
  useEffect(() => {
    if (isLoading || !highlightedEmployeeId || branchGroups.length === 0) return;

    const targetGroup = branchGroups.find((g) =>
      g.employees.some((e) => String(e.id) === String(highlightedEmployeeId))
    );
    if (targetGroup && collapsedGroups[targetGroup.id]) {
      setCollapsedGroups((prev) => ({ ...prev, [targetGroup.id]: false }));
      return;
    }

    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        const nodes = document.querySelectorAll<HTMLElement>(
          `[data-employee-id="${highlightedEmployeeId}"]`
        );
        const visibleNode = Array.from(nodes).find((el) => el.offsetParent !== null) || nodes[0];
        if (visibleNode) {
          visibleNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        try {
          window.sessionStorage.removeItem(LAST_EDITED_EMP_STORAGE_KEY);
        } catch {
          // ignore
        }
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [isLoading, highlightedEmployeeId, branchGroups, collapsedGroups]);

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openPermissionSheet = (emp: Employee) => {
    setPermissionTarget(emp);
    setModalJobRole(emp.job_role || 'DRIVER');
    setModalRoleId(emp.role_id || '');
  };

  return {
    search,
    selectedDept,
    setSelectedDept,
    selectedBranch,
    setSelectedBranch,
    highlightedEmployeeId,
    statusFilter,
    setStatusFilter,
    deleteTarget,
    setDeleteTarget,
    permissionTarget,
    setPermissionTarget,
    modalJobRole,
    setModalJobRole,
    modalRoleId,
    setModalRoleId,
    collapsedGroups,
    toggleGroup,
    openPermissionSheet,
    identifiersList,
    rolesList,
    branchesList,
    isLoading,
    summary,
    branchCounts,
    branchGroups,
    deleteMutation,
    updateRoleMutation
  };
}
