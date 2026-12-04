'use client';

import { useEffect, useMemo, useState } from 'react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  BadgeCheck,
  Bike,
  Building2,
  ChevronDown,
  Edit2,
  ShieldCheck,
  Trash2,
  Users,
  Wrench
} from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { useLocale } from '@/components/layout/locale-provider';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { employeeApi, roleApi, branchApi } from '@/lib/aams/services';
import { targetWebApi } from '@/lib/aams/target-api';
import {
  getAppDisplayInfo,
  matchIdentifierRecord,
  parseEmployeeIdentifiers
} from '@/lib/aams/employee-identifiers';
import { smartMatch } from '@/lib/aams/smart-search';
import { cn } from '@/lib/utils';

function getWhatsAppURL(phone?: string | null, text?: string): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (!digits || digits.length < 8) return null;
  if (digits.startsWith('05') && digits.length === 10) digits = `966${digits.slice(1)}`;
  else if (digits.startsWith('5') && digits.length === 9) digits = `966${digits}`;
  else if (digits.startsWith('00')) digits = digits.slice(2);
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${query}`;
}
import { Icons } from '@/components/icons';
import { TableSkeleton } from '@/components/aams/skeletons';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import type { Branch, Employee, PaginatedResponse, Role } from '@/types/aams';

type DepartmentFilter =
  | 'ALL'
  | 'DRIVER'
  | 'SUPERVISOR'
  | 'MECHANIC'
  | 'CLEANER'
  | 'ACCOUNTANT'
  | 'OWNER';

type WorkStatusFilter = 'ALL' | 'ACTIVE' | 'UNAVAILABLE' | 'ABSCONDED_RESIGNED';

interface BranchGroup {
  id: string;
  name: string;
  subtitle: string;
  isSupport?: boolean;
  employees: Employee[];
}

const SUPPORT_ROLES = new Set(['SUPERVISOR', 'MECHANIC', 'CLEANER', 'WORKER']);

function getWorkStatus(emp: Employee): string {
  return String((emp as { work_status?: string }).work_status || 'ACTIVE').toUpperCase();
}

function isAbscondedOrResigned(emp: Employee): boolean {
  return getWorkStatus(emp) === 'ABSCONDED_RESIGNED';
}

function getAppVisual(appType?: string, appId?: string) {
  const raw = `${appType || ''} ${appId || ''}`.toLowerCase();
  if (raw.includes('keeta') || raw.includes('كيتا')) {
    return { label: 'كيتا', logo: '/keeta.png' };
  }
  if (raw.includes('ninja') || raw.includes('نينجا')) {
    return { label: 'نينجا', logo: '/ninja.png' };
  }
  if (raw.includes('hunger') || raw.includes('هنجر') || raw.includes('هنقر')) {
    return { label: 'هنقرستيشن', logo: '/hungerstation.png' };
  }
  if (raw.includes('toyou') || raw.includes('toyo') || raw.includes('تو يو')) {
    return { label: 'تو يو', logo: '/toyou.png' };
  }
  return { label: appType?.trim() || '', logo: '' };
}

function compareKeys(a?: string | null, b?: string | null): number {
  const cleanA = (a || '').trim();
  const cleanB = (b || '').trim();
  if (!cleanA && !cleanB) return 0;
  if (!cleanA) return 1;
  if (!cleanB) return -1;
  const numA = parseInt(cleanA.replace(/\D/g, ''), 10);
  const numB = parseInt(cleanB.replace(/\D/g, ''), 10);
  if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
    return numA - numB;
  }
  return cleanA.localeCompare(cleanB, undefined, { numeric: true, sensitivity: 'base' });
}

function sortEmployeesByKey(a: Employee, b: Employee): number {
  const aOut = isAbscondedOrResigned(a);
  const bOut = isAbscondedOrResigned(b);
  if (aOut !== bOut) return aOut ? 1 : -1;
  const keyComp = compareKeys(a.key_number, b.key_number);
  if (keyComp !== 0) return keyComp;
  return (a.name || '').localeCompare(b.name || '', 'ar');
}

function WorkStatusBadge({ emp }: { emp: Employee }) {
  const ws = getWorkStatus(emp);
  if (ws === 'ABSCONDED_RESIGNED') {
    return (
      <span className='inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'>
        هروب / استقالة
      </span>
    );
  }
  if (ws === 'SICK_LEAVE') {
    return (
      <span className='inline-flex items-center rounded-full border border-amber-300/70 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'>
        مريض / حادث
      </span>
    );
  }
  if (ws === 'DOC_ISSUE') {
    return (
      <span className='inline-flex items-center rounded-full border border-rose-300/70 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'>
        مشكلة رخصة / إقامة
      </span>
    );
  }
  return null;
}

function DepartmentPill({ role }: { role?: string }) {
  const r = (role || 'DRIVER').toUpperCase();
  if (r === 'OWNER' || r === 'MANAGEMENT') {
    return (
      <span className='inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'>
        إدارة
      </span>
    );
  }
  if (r === 'SUPERVISOR') {
    return (
      <span className='inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300'>
        مشرف
      </span>
    );
  }
  if (r === 'ACCOUNTANT') {
    return (
      <span className='inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'>
        حسابات
      </span>
    );
  }
  if (r === 'MECHANIC') {
    return (
      <span className='inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300'>
        ميكانيكي
      </span>
    );
  }
  if (r === 'CLEANER' || r === 'WORKER') {
    return (
      <span className='inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'>
        كلينر
      </span>
    );
  }
  return (
    <span className='inline-flex items-center rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground'>
      مندوب
    </span>
  );
}

function EmployeeAvatar({ emp }: { emp: Employee }) {
  const [imgErr, setImgErr] = useState(false);
  return (
    <div className='bg-muted relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/80'>
      {emp.personal_image && !imgErr ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={emp.personal_image}
          alt={emp.name}
          referrerPolicy='no-referrer'
          className='size-full object-cover'
          onError={() => setImgErr(true)}
        />
      ) : (
        <span className='text-xs font-extrabold text-muted-foreground'>
          {(emp.name || 'م').slice(0, 2)}
        </span>
      )}
    </div>
  );
}

export default function EmployeesPage() {
  const { dir } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [search] = usePageSearch('ابحث بالاسم، رقم المفتاح، الهوية، الجوال، اللوحة، أو المعرف...');
  const [selectedDept, setSelectedDept] = useState<DepartmentFilter>('ALL');
  const [selectedBranch, setSelectedBranch] = useState<string>('ALL');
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

  // Exclude هروب / استقالة from totals unless user is actively searching
  const countableEmployees = useMemo(
    () => (search.trim() ? allEmployees : allEmployees.filter((e) => !isAbscondedOrResigned(e))),
    [allEmployees, search]
  );

  const summary = useMemo(() => {
    let activeDrivers = 0;
    let unavailable = 0;
    let support = 0;
    countableEmployees.forEach((emp) => {
      const r = (emp.job_role || 'DRIVER').toUpperCase();
      const ws = getWorkStatus(emp);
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

  const deptCounts = useMemo(() => {
    const counts: Record<DepartmentFilter, number> = {
      ALL: countableEmployees.length,
      DRIVER: 0,
      SUPERVISOR: 0,
      MECHANIC: 0,
      CLEANER: 0,
      ACCOUNTANT: 0,
      OWNER: 0
    };
    countableEmployees.forEach((emp) => {
      const r = (emp.job_role || 'DRIVER').toUpperCase();
      if (r === 'SUPERVISOR') counts.SUPERVISOR++;
      else if (r === 'MECHANIC') counts.MECHANIC++;
      else if (r === 'CLEANER' || r === 'WORKER') counts.CLEANER++;
      else if (r === 'ACCOUNTANT') counts.ACCOUNTANT++;
      else if (r === 'OWNER' || r === 'MANAGEMENT') counts.OWNER++;
      else counts.DRIVER++;
    });
    return counts;
  }, [countableEmployees]);

  const filteredEmployees = useMemo(() => {
    const list = allEmployees.filter((emp) => {
      if (selectedBranch !== 'ALL') {
        const bId = emp.branch?.id || emp.branch_id || 'unassigned';
        if (bId !== selectedBranch) return false;
      }

      const r = (emp.job_role || 'DRIVER').toUpperCase();
      if (selectedDept !== 'ALL') {
        if (selectedDept === 'DRIVER') {
          if (
            ['SUPERVISOR', 'MECHANIC', 'CLEANER', 'WORKER', 'ACCOUNTANT', 'OWNER', 'MANAGEMENT'].includes(
              r
            )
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

      const ws = getWorkStatus(emp);
      if (statusFilter === 'ACTIVE' && ws !== 'ACTIVE' && ws !== '') return false;
      if (statusFilter === 'UNAVAILABLE' && ws !== 'SICK_LEAVE' && ws !== 'DOC_ISSUE') return false;
      if (statusFilter === 'ABSCONDED_RESIGNED' && ws !== 'ABSCONDED_RESIGNED') return false;

      if (search.trim()) {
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
  }, [allEmployees, selectedBranch, selectedDept, statusFilter, search, identifierMaps]);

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
          subtitle: branchId === 'unassigned' ? 'غير مسندين لفرع محدد' : `مناديب وموظفو ${branchName}`,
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

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openPermissionSheet = (emp: Employee) => {
    setPermissionTarget(emp);
    setModalJobRole(emp.job_role || 'DRIVER');
    setModalRoleId(emp.role_id || '');
  };

  return (
    <PageContainer
      pageTitle='الموظفون والمناديب'
      pageHeaderAction={
        <DashboardLink
          href='/dashboard/employees/new'
          className={cn(
            buttonVariants({ variant: 'brand', size: 'default' }),
            'h-10 gap-1.5 rounded-xl font-bold'
          )}
        >
          <Icons.add className='size-4' />
          إضافة موظف
        </DashboardLink>
      }
    >
      <div className='flex flex-col gap-3.5' dir={dir}>
        {/* Minimal Single-Row Pill Filter Bar (Zero bulky cards or native selects) */}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex flex-wrap items-center gap-1.5'>
            <button
              type='button'
              onClick={() => {
                setSelectedBranch('ALL');
                setSelectedDept('ALL');
                setStatusFilter('ALL');
              }}
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                selectedBranch === 'ALL' && statusFilter === 'ALL' && selectedDept === 'ALL'
                  ? 'bg-foreground text-background'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <span>الكل</span>
              <span className='tabular-nums opacity-75'>{branchCounts['ALL'] || 0}</span>
            </button>

            {branchesList.map((b) => {
              const active = selectedBranch === b.id && statusFilter === 'ALL';
              return (
                <button
                  key={b.id}
                  type='button'
                  onClick={() => {
                    setSelectedBranch(active ? 'ALL' : b.id);
                    setStatusFilter('ALL');
                  }}
                  className={cn(
                    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                    active
                      ? 'bg-foreground text-background'
                      : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span>{b.name}</span>
                  <span className='tabular-nums opacity-75'>{branchCounts[b.id] || 0}</span>
                </button>
              );
            })}

            {summary.unavailable > 0 && (
              <button
                type='button'
                onClick={() =>
                  setStatusFilter(statusFilter === 'UNAVAILABLE' ? 'ALL' : 'UNAVAILABLE')
                }
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                  statusFilter === 'UNAVAILABLE'
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300'
                )}
              >
                <span>مريض / مشكلة أوراق</span>
                <span className='tabular-nums'>{summary.unavailable}</span>
              </button>
            )}

            <button
              type='button'
              onClick={() =>
                setStatusFilter(
                  statusFilter === 'ABSCONDED_RESIGNED' ? 'ALL' : 'ABSCONDED_RESIGNED'
                )
              }
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                statusFilter === 'ABSCONDED_RESIGNED'
                  ? 'bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <span>هروب / استقالة</span>
            </button>
          </div>
        </div>

        {/* Loading / Empty / Grouped Sections */}
        {isLoading ? (
          <TableSkeleton rows={8} />
        ) : branchGroups.length === 0 ? (
          <div className='flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-14 text-center'>
            <Users className='text-muted-foreground/40 mb-2 size-8' />
            <p className='text-sm font-bold text-muted-foreground'>لا يوجد موظفون مطابقون للفلتر</p>
          </div>
        ) : (
          <div className='flex flex-col gap-4'>
            {branchGroups.map((group, groupIdx) => {
              const isCollapsed = Boolean(collapsedGroups[group.id]);
              const visibleCount = search.trim()
                ? group.employees.length
                : group.employees.filter((e) => !isAbscondedOrResigned(e)).length;

              const branchPastels = [
                'bg-[#e0f2fe] dark:bg-sky-900/40',
                'bg-[#dcfce7] dark:bg-emerald-900/40',
                'bg-[#f3e8ff] dark:bg-purple-900/40',
                'bg-[#fef3c7] dark:bg-amber-900/40'
              ];
              const groupIconBg =
                group.id === 'supervisors'
                  ? 'bg-[#e0e7ff] dark:bg-indigo-900/40'
                  : group.id === 'maintenance_cleaners'
                    ? 'bg-[#ffedd5] dark:bg-orange-900/40'
                    : branchPastels[groupIdx % branchPastels.length];

              return (
                <section
                  key={group.id}
                  className='overflow-hidden rounded-[20px] border border-border/60 bg-card'
                >
                  {/* Clean Group Header matching Overview cards */}
                  <button
                    type='button'
                    onClick={() => toggleGroup(group.id)}
                    className='flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-right transition-colors hover:bg-muted/20'
                  >
                    <div className='flex min-w-0 items-center gap-3'>
                      <div
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-full text-[#212121] dark:text-[#f5f5f5]',
                          groupIconBg
                        )}
                      >
                        {group.id === 'supervisors' ? (
                          <ShieldCheck className='size-4' />
                        ) : group.id === 'maintenance_cleaners' ? (
                          <Wrench className='size-4' />
                        ) : (
                          <Building2 className='size-4' />
                        )}
                      </div>
                      <div className='min-w-0'>
                        <h2 className='truncate text-sm font-extrabold text-foreground md:text-base'>
                          {group.name}
                        </h2>
                        <p className='truncate text-xs text-muted-foreground'>{group.subtitle}</p>
                      </div>
                    </div>

                    <div className='flex shrink-0 items-center gap-2'>
                      <Badge
                        variant='secondary'
                        className='tabular-nums rounded-full px-2.5 py-0.5 text-xs font-bold'
                      >
                        {visibleCount} موظف
                      </Badge>
                      <ChevronDown
                        className={cn(
                          'size-4 text-muted-foreground transition-transform duration-200',
                          isCollapsed && 'rotate-180'
                        )}
                      />
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className='border-t border-border/60'>
                      {/* Desktop Clean 6-Column Table */}
                      <div className='hidden overflow-x-auto md:block'>
                        <Table>
                          <TableHeader>
                            <TableRow className='bg-muted/35 hover:bg-muted/35'>
                              <TableHead className='w-[76px] text-center text-xs font-bold'>
                                المفتاح
                              </TableHead>
                              <TableHead className='min-w-[230px] text-right text-xs font-bold'>
                                الموظف
                              </TableHead>
                              <TableHead className='text-right text-xs font-bold'>
                                {group.isSupport ? 'الوظيفة والصلاحية' : 'التطبيق والمعرف'}
                              </TableHead>
                              <TableHead className='text-center text-xs font-bold'>
                                المركبة
                              </TableHead>
                              <TableHead className='text-center text-xs font-bold'>
                                الوردية
                              </TableHead>
                              <TableHead className='w-[150px] text-end text-xs font-bold'>
                                إجراءات
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {group.employees.map((emp, idx) => {
                              const phoneNum = emp.phone || emp.employee_number || '';
                              const waUrl = getWhatsAppURL(phoneNum, `السلام عليكم ${emp.name} `);
                              const appVis = getAppVisual(emp.application_type, emp.application_id);
                              const isOut = isAbscondedOrResigned(emp);
                              const matchedRole = rolesList.find((r) => r.id === emp.role_id);

                              return (
                                <TableRow
                                  key={emp.id}
                                  onClick={() => router.push(`/dashboard/employees/${emp.id}`)}
                                  className={cn(
                                    'cursor-pointer transition-colors hover:bg-muted/30',
                                    isOut && 'opacity-65'
                                  )}
                                >
                                  <TableCell className='text-center'>
                                    {emp.key_number ? (
                                      <span className='tabular-nums inline-flex rounded-lg border border-[#e15200]/25 bg-[#e15200]/10 px-2 py-0.5 font-mono text-xs font-extrabold text-[#e15200] dark:text-[#ff8d4c]'>
                                        #{emp.key_number}
                                      </span>
                                    ) : (
                                      <span className='tabular-nums font-mono text-xs text-muted-foreground'>
                                        {idx + 1}
                                      </span>
                                    )}
                                  </TableCell>

                                  <TableCell>
                                    <div className='flex items-center gap-3'>
                                      <EmployeeAvatar emp={emp} />
                                      <div className='min-w-0'>
                                        <div className='flex flex-wrap items-center gap-1.5'>
                                          <span className='truncate text-sm font-bold text-foreground'>
                                            {emp.name}
                                          </span>
                                          {emp.is_verified && (
                                            <BadgeCheck
                                              className='size-4 shrink-0 fill-[#1d9bf0] text-white'
                                              aria-label='حساب موثّق'
                                            />
                                          )}
                                          <WorkStatusBadge emp={emp} />
                                        </div>
                                        <div className='mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground'>
                                          {phoneNum && (
                                            <span className='font-mono' dir='ltr'>
                                              {phoneNum}
                                            </span>
                                          )}
                                          {emp.national_id && (
                                            <span className='font-mono opacity-80'>
                                              · {emp.national_id}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </TableCell>

                                  <TableCell>
                                    {group.isSupport ||
                                    (emp.job_role && emp.job_role.toUpperCase() !== 'DRIVER') ? (
                                      <div className='flex flex-wrap items-center gap-1.5'>
                                        <DepartmentPill role={emp.job_role} />
                                        {(matchedRole || emp.role_name) && (
                                          <span className='inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary'>
                                            <ShieldCheck className='size-3' />
                                            {matchedRole?.display_name || emp.role_name}
                                          </span>
                                        )}
                                      </div>
                                    ) : (
                                      (() => {
                                        const empIdents = parseEmployeeIdentifiers(emp);
                                        if (empIdents.length === 0) {
                                          return (
                                            <span className='text-xs text-muted-foreground'>—</span>
                                          );
                                        }
                                        return (
                                          <div className='flex flex-col gap-1.5'>
                                            {empIdents.map((entry) => {
                                              const matchedIdent = matchIdentifierRecord(
                                                entry,
                                                identifiersList
                                              );
                                              const info = getAppDisplayInfo(entry.appType);
                                              const identName =
                                                matchedIdent?.name_ar ||
                                                matchedIdent?.name ||
                                                entry.code ||
                                                info.label;
                                              return (
                                                <div
                                                  key={`${entry.appType}::${entry.code}`}
                                                  className='flex items-center gap-2'
                                                  title={`${info.label} · ${entry.code}`}
                                                >
                                                  <div className='relative size-7 shrink-0'>
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                      src={matchedIdent?.avatar || info.logo}
                                                      alt={identName}
                                                      referrerPolicy='no-referrer'
                                                      className='size-full rounded-full border border-border/70 bg-white object-cover'
                                                    />
                                                    {matchedIdent?.avatar && (
                                                      // eslint-disable-next-line @next/next/no-img-element
                                                      <img
                                                        src={info.logo}
                                                        alt={info.label}
                                                        className='absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border border-background bg-white object-cover'
                                                      />
                                                    )}
                                                  </div>
                                                  <span className='truncate text-xs font-extrabold text-foreground'>
                                                    {identName}
                                                  </span>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        );
                                      })()
                                    )}
                                  </TableCell>

                                  <TableCell className='text-center'>
                                    {emp.motorcycle_number ? (
                                      <span className='inline-flex items-center gap-1 rounded-lg bg-muted/60 px-2 py-1 font-mono text-xs font-semibold text-foreground'>
                                        <Bike className='size-3 text-muted-foreground' />
                                        {emp.motorcycle_number}
                                      </span>
                                    ) : (
                                      <span className='text-xs text-muted-foreground'>—</span>
                                    )}
                                  </TableCell>

                                  <TableCell className='text-center'>
                                    <span
                                      className={cn(
                                        'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                                        emp.shift === 'evening' || emp.shift === 'night'
                                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                      )}
                                    >
                                      {emp.shift === 'evening' || emp.shift === 'night'
                                        ? 'مسائي'
                                        : 'صباحي'}
                                    </span>
                                  </TableCell>

                                  <TableCell
                                    className='text-end'
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className='inline-flex items-center justify-end gap-1'>
                                      {waUrl && (
                                        <a
                                          href={waUrl}
                                          target='_blank'
                                          rel='noopener noreferrer'
                                          title='واتساب'
                                          className='flex size-8 items-center justify-center rounded-full text-[#212121]/75 transition-colors hover:bg-muted hover:text-[#212121] dark:text-[#f5f5f5]/75 dark:hover:text-[#f5f5f5]'
                                        >
                                          <Icons.whatsapp className='size-4' />
                                        </a>
                                      )}
                                      <DashboardLink
                                        href={`/dashboard/employees/${emp.id}/edit`}
                                        title='تعديل الموظف'
                                        className='flex size-8 items-center justify-center rounded-full text-[#212121]/75 transition-colors hover:bg-muted hover:text-[#212121] dark:text-[#f5f5f5]/75 dark:hover:text-[#f5f5f5]'
                                      >
                                        <Edit2 className='size-3.5' />
                                      </DashboardLink>
                                      <button
                                        type='button'
                                        onClick={() => openPermissionSheet(emp)}
                                        title='القسم والصلاحيات'
                                        className='flex size-8 cursor-pointer items-center justify-center rounded-full text-[#212121]/75 transition-colors hover:bg-muted hover:text-[#212121] dark:text-[#f5f5f5]/75 dark:hover:text-[#f5f5f5]'
                                      >
                                        <ShieldCheck className='size-4' />
                                      </button>
                                      <button
                                        type='button'
                                        onClick={() => setDeleteTarget(emp)}
                                        title='أرشفة الموظف'
                                        className='flex size-8 cursor-pointer items-center justify-center rounded-full text-[#212121]/75 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-[#f5f5f5]/75 dark:hover:bg-rose-950/40 dark:hover:text-rose-400'
                                      >
                                        <Trash2 className='size-3.5' />
                                      </button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Mobile Cards (< md) */}
                      <div className='divide-y divide-border/60 md:hidden'>
                        {group.employees.map((emp) => {
                          const phoneNum = emp.phone || emp.employee_number || '';
                          const waUrl = getWhatsAppURL(phoneNum, `السلام عليكم ${emp.name} `);
                          const appVis = getAppVisual(emp.application_type, emp.application_id);
                          const isOut = isAbscondedOrResigned(emp);

                          return (
                            <div
                              key={`m-${emp.id}`}
                              onClick={() => router.push(`/dashboard/employees/${emp.id}`)}
                              className={cn(
                                'flex flex-col gap-2.5 p-3.5 active:bg-muted/40',
                                isOut && 'opacity-70'
                              )}
                            >
                              <div className='flex items-start justify-between gap-2'>
                                <div className='flex min-w-0 items-center gap-2.5'>
                                  <EmployeeAvatar emp={emp} />
                                  <div className='min-w-0'>
                                    <div className='flex items-center gap-1'>
                                      <p className='truncate text-sm font-bold text-foreground'>
                                        {emp.name}
                                      </p>
                                      {emp.is_verified && (
                                        <BadgeCheck
                                          className='size-4 shrink-0 fill-[#1d9bf0] text-white'
                                          aria-label='حساب موثّق'
                                        />
                                      )}
                                    </div>
                                    <p className='truncate font-mono text-xs text-muted-foreground'>
                                      {phoneNum || emp.national_id || '—'}
                                    </p>
                                  </div>
                                </div>
                                {emp.key_number ? (
                                  <span className='shrink-0 rounded-lg border border-[#e15200]/25 bg-[#e15200]/10 px-2 py-0.5 font-mono text-xs font-extrabold text-[#e15200] dark:text-[#ff8d4c]'>
                                    #{emp.key_number}
                                  </span>
                                ) : (
                                  <DepartmentPill role={emp.job_role} />
                                )}
                              </div>

                              <div className='flex flex-wrap items-center gap-1.5 text-xs'>
                                <WorkStatusBadge emp={emp} />
                                {parseEmployeeIdentifiers(emp).map((entry) => {
                                  const matchedIdent = matchIdentifierRecord(
                                    entry,
                                    identifiersList
                                  );
                                  const info = getAppDisplayInfo(entry.appType);
                                  const identName =
                                    matchedIdent?.name_ar ||
                                    matchedIdent?.name ||
                                    entry.code ||
                                    info.label;
                                  return (
                                    <span
                                      key={`m-id-${entry.appType}-${entry.code}`}
                                      className='inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-foreground'
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={matchedIdent?.avatar || info.logo}
                                        alt=''
                                        referrerPolicy='no-referrer'
                                        className='size-4 rounded-full bg-white object-cover'
                                      />
                                      <span className='max-w-[140px] truncate'>{identName}</span>
                                    </span>
                                  );
                                })}
                                {emp.motorcycle_number && (
                                  <span className='inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold'>
                                    <Bike className='size-3' />
                                    {emp.motorcycle_number}
                                  </span>
                                )}
                              </div>

                              <div
                                className='flex items-center gap-2 pt-1'
                                onClick={(e) => e.stopPropagation()}
                              >
                                <DashboardLink
                                  href={`/dashboard/employees/${emp.id}/edit`}
                                  className='flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#e0f2fe] text-xs font-bold text-[#212121] transition-colors hover:bg-[#bae6fd] dark:bg-sky-900/40 dark:text-[#f5f5f5]'
                                >
                                  <Edit2 className='size-3.5' />
                                  تعديل
                                </DashboardLink>
                                <button
                                  type='button'
                                  onClick={() => openPermissionSheet(emp)}
                                  className='flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#f3e8ff] text-xs font-bold text-[#212121] transition-colors hover:bg-[#e9d5ff] dark:bg-purple-900/40 dark:text-[#f5f5f5]'
                                >
                                  <ShieldCheck className='size-3.5' />
                                  الصلاحية
                                </button>
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target='_blank'
                                    rel='noopener noreferrer'
                                    className='flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] transition-colors hover:bg-[#bbf7d0] dark:bg-emerald-900/40 dark:text-[#f5f5f5]'
                                    title='واتساب'
                                  >
                                    <Icons.whatsapp className='size-4' />
                                  </a>
                                )}
                                <button
                                  type='button'
                                  onClick={() => setDeleteTarget(emp)}
                                  className='flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-xl bg-[#ffe4e6] text-[#212121] transition-colors hover:bg-[#fecdd3] dark:bg-rose-900/40 dark:text-[#f5f5f5]'
                                  title='أرشفة'
                                >
                                  <Trash2 className='size-4' />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Left-sliding Sheet for Department & Permissions */}
      <Sheet open={!!permissionTarget} onOpenChange={(open) => !open && setPermissionTarget(null)}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
          dir={dir}
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>{permissionTarget?.name}</SheetTitle>
            <SheetDescription>تحديد القسم الوظيفي وصلاحيات النظام</SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-5 overflow-y-auto py-5'>
            <div className='space-y-2'>
              <Label className='text-xs font-bold text-muted-foreground'>القسم / الوظيفة</Label>
              <select
                value={modalJobRole}
                onChange={(e) => {
                  const val = e.target.value;
                  setModalJobRole(val);
                  if (val === 'DRIVER' || val === 'CLEANER' || val === 'MECHANIC') {
                    setModalRoleId('');
                  }
                }}
                className='h-11 w-full rounded-xl border border-input bg-background px-3 text-base font-semibold md:text-sm'
              >
                <option value='DRIVER'>مندوب توصيل (سائق)</option>
                <option value='SUPERVISOR'>مشرف وردية / ميداني</option>
                <option value='MECHANIC'>ميكانيكي</option>
                <option value='CLEANER'>كلينر (عامل نظافة)</option>
                <option value='ACCOUNTANT'>حسابات / إدارة مالية</option>
                <option value='OWNER'>مالك المؤسسة</option>
              </select>
            </div>

            {modalJobRole !== 'DRIVER' &&
              modalJobRole !== 'CLEANER' &&
              modalJobRole !== 'MECHANIC' && (
                <div className='space-y-2'>
                  <Label className='text-xs font-bold text-muted-foreground'>
                    الدور الإداري المخصص
                  </Label>
                  <select
                    value={modalRoleId}
                    onChange={(e) => setModalRoleId(e.target.value)}
                    className='h-11 w-full rounded-xl border border-input bg-background px-3 text-base font-semibold md:text-sm'
                  >
                    <option value=''>-- بدون دور إداري خاص --</option>
                    {rolesList.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.display_name} ({r.name})
                      </option>
                    ))}
                  </select>
                </div>
              )}
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1'
              onClick={() => setPermissionTarget(null)}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              className='min-h-11 flex-1 font-bold'
              disabled={updateRoleMutation.isPending}
              onClick={() => {
                if (permissionTarget) {
                  updateRoleMutation.mutate({
                    emp: permissionTarget,
                    jobRole: modalJobRole,
                    roleId: modalRoleId
                  });
                }
              }}
            >
              {updateRoleMutation.isPending ? (
                <Icons.spinner className='me-1.5 size-4 animate-spin' />
              ) : null}
              حفظ التعديلات
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Archive / Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent dir={dir}>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد أرشفة الموظف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من أرشفة الموظف <strong className='text-foreground'>{deleteTarget?.name}</strong>؟
              ستبقى جميع طلباته ومخالفاته وسجلاته محفوظة ويمكن استرجاعه في أي وقت من صفحة الأرشيف.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={deleteMutation.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deleteMutation.isPending ? 'جاري الأرشفة...' : 'نعم، أرشف الموظف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
