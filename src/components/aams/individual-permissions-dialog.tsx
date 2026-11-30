'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Icons } from '@/components/icons';
import {
  PERMISSION_GROUPS,
  SUPER_ADMIN_PERMISSION_GROUP
} from '@/lib/aams/permissions';
import type {
  Admin,
  PermissionGroup,
  PermissionItem,
  PermissionLevel,
  PermissionScope,
  PermissionSection
} from '@/types/aams';
import { cn } from '@/lib/utils';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Car,
  CheckCircle2,
  CheckSquare,
  Clock,
  Crown,
  Eye,
  FileCheck2,
  FileText,
  Globe,
  Info,
  Landmark,
  Layers,
  LifeBuoy,
  Monitor,
  Package,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Square,
  Store,
  Users,
  Wallet,
  Wrench,
  X
} from 'lucide-react';

interface IndividualPermissionsDialogProps {
  user: Admin | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedPerms: string[];
  onSelectedPermsChange: (perms: string[]) => void;
  onSave: (userId: string, permissions: string[]) => void;
  isSaving: boolean;
}

type StatusFilter = 'all' | 'enabled' | 'disabled';

const ALL_GROUPS: PermissionGroup[] = [SUPER_ADMIN_PERMISSION_GROUP, ...PERMISSION_GROUPS];

const SECTION_LABELS: Record<PermissionSection, string> = {
  core: 'التحكم الشامل والجاردات',
  operations: 'التشغيل والميدان والعهدة',
  hr_finance: 'الموارد البشرية والمالية',
  system: 'الإدارة والنظام'
};

const SECTION_ORDER: PermissionSection[] = ['core', 'operations', 'hr_finance', 'system'];

const GROUP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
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

const LEVEL_META: Record<
  PermissionLevel,
  { label: string; className: string }
> = {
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
    className:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-300/60 dark:border-sky-800'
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

const SCOPE_META: Record<
  PermissionScope,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  app: { label: 'التطبيق الموحد', icon: Smartphone },
  dashboard: { label: 'لوحة التحكم', icon: Monitor },
  both: { label: 'التطبيق + الداشبورد', icon: Globe }
};

function parseRolePermissions(rolePerms: unknown): string[] {
  if (Array.isArray(rolePerms)) return rolePerms.filter((p): p is string => typeof p === 'string');
  if (typeof rolePerms === 'string' && rolePerms.trim() !== '') {
    try {
      const parsed = JSON.parse(rolePerms);
      if (Array.isArray(parsed)) return parsed.filter((p): p is string => typeof p === 'string');
    } catch {
      return [];
    }
  }
  return [];
}

export function IndividualPermissionsDialog({
  user,
  open,
  onOpenChange,
  selectedPerms,
  onSelectedPermsChange,
  onSave,
  isSaving
}: IndividualPermissionsDialogProps) {
  const [activeModuleId, setActiveModuleId] = useState<string>('guards');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [initialPerms, setInitialPerms] = useState<string[]>([]);

  useEffect(() => {
    if (open && user) {
      setActiveModuleId('guards');
      setSearchTerm('');
      setStatusFilter('all');
      setInitialPerms(Array.isArray(selectedPerms) ? [...selectedPerms] : []);
    }
    // Capture initial snapshot only when dialog opens for a user
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id]);

  const safeSelected = useMemo(
    () => (Array.isArray(selectedPerms) ? selectedPerms : []),
    [selectedPerms]
  );

  const isWildcard = safeSelected.includes('*');

  const allGranularKeys = useMemo(
    () => PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.key)),
    []
  );

  const allViewKeys = useMemo(
    () =>
      PERMISSION_GROUPS.flatMap((g) =>
        g.permissions.filter((p) => p.level === 'view').map((p) => p.key)
      ),
    []
  );

  const roleDefaultPerms = useMemo(
    () => parseRolePermissions(user?.role_obj?.permissions),
    [user?.role_obj?.permissions]
  );

  // Diff vs initial snapshot
  const diffStats = useMemo(() => {
    const initialSet = new Set(initialPerms);
    const currentSet = new Set(safeSelected);
    let added = 0;
    let removed = 0;
    currentSet.forEach((k) => {
      if (!initialSet.has(k)) added++;
    });
    initialSet.forEach((k) => {
      if (!currentSet.has(k)) removed++;
    });
    return { added, removed, hasChanges: added > 0 || removed > 0 };
  }, [initialPerms, safeSelected]);

  // Toggle a single permission
  const togglePerm = (key: string) => {
    if (key === '*') {
      onSelectedPermsChange(isWildcard ? [] : ['*']);
      return;
    }
    if (safeSelected.includes(key)) {
      onSelectedPermsChange(safeSelected.filter((k) => k !== key && k !== '*'));
    } else {
      onSelectedPermsChange([...safeSelected.filter((k) => k !== '*'), key]);
    }
  };

  // Toggle all permissions in a group
  const toggleGroup = (group: PermissionGroup) => {
    if (group.group === 'super_admin') {
      togglePerm('*');
      return;
    }
    const keys = group.permissions.map((p) => p.key);
    const allChecked = keys.every((k) => safeSelected.includes(k));
    if (allChecked) {
      onSelectedPermsChange(safeSelected.filter((k) => !keys.includes(k) && k !== '*'));
    } else {
      onSelectedPermsChange(
        Array.from(new Set([...safeSelected.filter((k) => k !== '*'), ...keys]))
      );
    }
  };

  // Select only view permissions inside a group
  const selectGroupViewOnly = (group: PermissionGroup) => {
    const groupKeys = group.permissions.map((p) => p.key);
    const viewKeys = group.permissions.filter((p) => p.level === 'view').map((p) => p.key);
    const others = safeSelected.filter((k) => !groupKeys.includes(k) && k !== '*');
    onSelectedPermsChange(Array.from(new Set([...others, ...viewKeys])));
  };

  const selectAllGranular = () => {
    onSelectedPermsChange(Array.from(new Set(allGranularKeys)));
  };

  const selectReadOnlyPreset = () => {
    const existingGuards = safeSelected.filter((k) => k.startsWith('apps.'));
    const next = Array.from(new Set([...existingGuards, 'apps.dashboard', ...allViewKeys]));
    onSelectedPermsChange(next);
  };

  const clearAll = () => {
    onSelectedPermsChange([]);
  };

  const restoreRoleDefaults = () => {
    if (roleDefaultPerms.length > 0) {
      onSelectedPermsChange([...roleDefaultPerms]);
    }
  };

  // Filter helper for a permission item
  const matchesFilter = (perm: PermissionItem, group: PermissionGroup) => {
    const isChecked = isWildcard || safeSelected.includes(perm.key);
    if (statusFilter === 'enabled' && !isChecked) return false;
    if (statusFilter === 'disabled' && isChecked) return false;

    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      perm.label.toLowerCase().includes(q) ||
      perm.description.toLowerCase().includes(q) ||
      perm.key.toLowerCase().includes(q) ||
      (perm.note && perm.note.toLowerCase().includes(q)) ||
      group.label.toLowerCase().includes(q)
    );
  };

  // Compute per-module stats (enabled count & filtered count)
  const moduleStats = useMemo(() => {
    const map = new Map<
      string,
      { enabled: number; total: number; matching: number }
    >();
    ALL_GROUPS.forEach((g) => {
      const total = g.permissions.length;
      const enabled =
        g.group === 'super_admin'
          ? isWildcard
            ? 1
            : 0
          : g.permissions.filter((p) => isWildcard || safeSelected.includes(p.key)).length;
      const matching = g.permissions.filter((p) => matchesFilter(p, g)).length;
      map.set(g.group, { enabled, total, matching });
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeSelected, isWildcard, searchTerm, statusFilter]);

  const activeGroupsToRender = useMemo(() => {
    if (activeModuleId === '__all__' || searchTerm.trim() !== '') {
      return ALL_GROUPS.map((g) => ({
        group: g,
        permissions: g.permissions.filter((p) => matchesFilter(p, g))
      })).filter((entry) => entry.permissions.length > 0);
    }
    const found = ALL_GROUPS.find((g) => g.group === activeModuleId) ?? ALL_GROUPS[1];
    return [
      {
        group: found,
        permissions: found.permissions.filter((p) => matchesFilter(p, found))
      }
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModuleId, searchTerm, statusFilter, safeSelected, isWildcard]);

  const activeModulesCount = useMemo(() => {
    if (isWildcard) return PERMISSION_GROUPS.length;
    return PERMISSION_GROUPS.filter((g) =>
      g.permissions.some((p) => safeSelected.includes(p.key))
    ).length;
  }, [isWildcard, safeSelected]);

  const enabledGranularCount = isWildcard
    ? allGranularKeys.length
    : safeSelected.filter((k) => k !== '*').length;

  const userInitials = (user?.name || 'U')
    .split(' ')
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className='sm:max-w-5xl w-[95vw] h-[88vh] max-h-[840px] flex flex-col p-0 gap-0 overflow-hidden'
        dir='rtl'
      >
        {/* Top Header */}
        <DialogHeader className='px-5 py-4 border-b bg-gradient-to-l from-primary/5 via-background to-background shrink-0 text-right'>
          <div className='flex items-start justify-between gap-4'>
            <div className='flex items-center gap-3 min-w-0'>
              <Avatar className='size-11 border-2 border-primary/20 shadow-xs shrink-0'>
                <AvatarImage src={user?.google_avatar || user?.avatar} alt={user?.name} />
                <AvatarFallback className='bg-primary/10 text-primary font-bold text-sm'>
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className='min-w-0'>
                <DialogTitle className='flex items-center gap-2 text-base font-bold text-foreground flex-wrap'>
                  <Shield className='size-4.5 text-primary shrink-0' />
                  <span>تخصيص الصلاحيات الفردية</span>
                  <span className='text-muted-foreground font-normal'>—</span>
                  <span className='truncate text-primary'>{user?.name}</span>
                </DialogTitle>
                <DialogDescription className='text-xs mt-1 flex items-center gap-2 flex-wrap'>
                  <Badge variant='secondary' className='text-[11px] font-semibold h-5'>
                    {user?.role_obj?.display_name || user?.role}
                  </Badge>
                  {user?.branch?.name ? (
                    <span className='inline-flex items-center gap-1 text-muted-foreground'>
                      <Building2 className='size-3' />
                      {user.branch.name}
                    </span>
                  ) : (
                    <span className='inline-flex items-center gap-1 text-muted-foreground'>
                      <Globe className='size-3' />
                      كافة الفروع
                    </span>
                  )}
                  <span className='text-muted-foreground/70 hidden sm:inline'>•</span>
                  <span className='text-muted-foreground hidden sm:inline'>
                    تتفوق الصلاحيات المخصصة هنا على صلاحيات الدور الافتراضية
                  </span>
                </DialogDescription>
              </div>
            </div>

            <div className='flex items-center gap-2 shrink-0'>
              <div className='hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/60 border text-xs'>
                <span className='text-muted-foreground'>المفعّل:</span>
                <span className='font-mono font-bold text-primary'>
                  {isWildcard ? 'شامل (*)' : `${enabledGranularCount} / ${allGranularKeys.length}`}
                </span>
              </div>
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                onClick={() => onOpenChange(false)}
                aria-label='إغلاق'
                className='rounded-lg'
              >
                <X className='size-4' />
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Smart Search & Quick Actions Toolbar */}
        <div className='px-5 py-2.5 border-b bg-muted/30 shrink-0 flex flex-wrap items-center justify-between gap-2.5'>
          <div className='flex items-center gap-2 flex-1 min-w-[220px] max-w-md'>
            <div className='relative flex-1'>
              <Search className='size-3.5 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none' />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder='ابحث باسم الصلاحية، الوصف، أو المفتاح...'
                className='h-8 pr-8 pl-7 text-xs bg-background'
              />
              {searchTerm && (
                <button
                  type='button'
                  onClick={() => setSearchTerm('')}
                  className='absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                  aria-label='مسح البحث'
                >
                  <X className='size-3.5' />
                </button>
              )}
            </div>

            <div className='inline-flex items-center rounded-lg border bg-background p-0.5 text-[11px]'>
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'enabled', label: 'المفعّلة' },
                  { id: 'disabled', label: 'غير المفعّلة' }
                ] as { id: StatusFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type='button'
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    'px-2 py-1 rounded-md font-medium transition-colors',
                    statusFilter === tab.id
                      ? 'bg-primary text-primary-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className='flex items-center gap-1.5 flex-wrap'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={selectReadOnlyPreset}
              className='h-7 text-[11px] gap-1 bg-background'
              title='تفعيل كافة صلاحيات العرض فقط مع الإبقاء على الجاردات الحالية'
            >
              <Eye className='size-3 text-emerald-600' />
              <span>قراءة فقط</span>
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={selectAllGranular}
              className='h-7 text-[11px] gap-1 bg-background'
            >
              <CheckSquare className='size-3 text-primary' />
              <span>تحديد الكل</span>
            </Button>
            {roleDefaultPerms.length > 0 && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={restoreRoleDefaults}
                className='h-7 text-[11px] gap-1 bg-background'
              >
                <RotateCcw className='size-3 text-blue-600' />
                <span>استعادة الدور</span>
              </Button>
            )}
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={clearAll}
              className='h-7 text-[11px] gap-1 bg-background text-destructive hover:bg-destructive/10 hover:text-destructive'
            >
              <Square className='size-3' />
              <span>تفريغ</span>
            </Button>
          </div>
        </div>

        {/* Main Master-Detail Body:
            In dir="rtl", flex-row renders the FIRST child on the RIGHT (details)
            and the SECOND child on the LEFT (modules sidebar — "فى الشمال"). */}
        <div className='flex-1 flex flex-col-reverse md:flex-row min-h-0 overflow-hidden'>
          {/* RIGHT PANE: Detailed Permission Cards */}
          <ScrollArea className='flex-1 min-w-0 min-h-0 bg-background'>
            <div className='p-5 space-y-5'>
              {/* Wildcard active notice banner */}
              {isWildcard && (
                <div className='rounded-xl border border-purple-300/70 dark:border-purple-800 bg-purple-50/80 dark:bg-purple-950/30 p-3.5 flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex items-start gap-2.5'>
                    <Crown className='size-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5' />
                    <div className='space-y-0.5'>
                      <p className='text-xs font-bold text-purple-900 dark:text-purple-200'>
                        وضع المشرف العام الشامل (*) مفعّل لهذا الحساب
                      </p>
                      <p className='text-[11px] text-purple-800/80 dark:text-purple-300/80 leading-relaxed'>
                        يمتلك هذا المستخدم صلاحية كاملة على جميع الجاردات والموديولات والفروع تلقائياً.
                        للتحكم التفصيلي بصلاحيات محددة، قم بتبديل الوضع إلى التخصيص الدقيق.
                      </p>
                    </div>
                  </div>
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    onClick={selectAllGranular}
                    className='h-7 text-[11px] border-purple-300 dark:border-purple-700 bg-background hover:bg-purple-100/60 dark:hover:bg-purple-900/40'
                  >
                    التحويل إلى التخصيص التفصيلي
                  </Button>
                </div>
              )}

              {activeGroupsToRender.length === 0 ? (
                <div className='py-16 text-center space-y-2'>
                  <Search className='size-8 text-muted-foreground/40 mx-auto' />
                  <p className='text-sm font-semibold text-foreground'>لا توجد صلاحيات مطابقة</p>
                  <p className='text-xs text-muted-foreground'>
                    جرّب تعديل كلمة البحث أو تغيير فلتر الحالة (الكل / المفعّلة / غير المفعّلة).
                  </p>
                </div>
              ) : (
                activeGroupsToRender.map(({ group, permissions }) => {
                  const IconComp = GROUP_ICONS[group.group] || Shield;
                  const stats = moduleStats.get(group.group) || {
                    enabled: 0,
                    total: group.permissions.length,
                    matching: permissions.length
                  };
                  const groupScope = group.scope ? SCOPE_META[group.scope] : null;
                  const GroupScopeIcon = groupScope?.icon;
                  const allGroupChecked =
                    group.group === 'super_admin'
                      ? isWildcard
                      : group.permissions.every((p) => safeSelected.includes(p.key));
                  const hasViewAndWrite =
                    group.group !== 'super_admin' &&
                    group.permissions.some((p) => p.level === 'view') &&
                    group.permissions.some((p) => p.level !== 'view');
                  const pct =
                    stats.total > 0 ? Math.round((stats.enabled / stats.total) * 100) : 0;

                  return (
                    <section key={group.group} className='space-y-3'>
                      {/* Module Header Card */}
                      <div className='rounded-xl border bg-card p-4 shadow-2xs space-y-3'>
                        <div className='flex flex-wrap items-start justify-between gap-3'>
                          <div className='flex items-start gap-3 min-w-0'>
                            <div
                              className={cn(
                                'size-10 rounded-xl flex items-center justify-center shrink-0 border',
                                group.group === 'super_admin'
                                  ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-900'
                                  : group.group === 'guards'
                                    ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900'
                                    : 'bg-primary/10 text-primary border-primary/20'
                              )}
                            >
                              <IconComp className='size-5' />
                            </div>
                            <div className='space-y-1 min-w-0'>
                              <div className='flex items-center gap-2 flex-wrap'>
                                <h3 className='text-sm font-bold text-foreground'>
                                  {group.label}
                                </h3>
                                {groupScope && GroupScopeIcon && (
                                  <Badge
                                    variant='outline'
                                    className='text-[10px] h-5 gap-1 font-medium text-muted-foreground'
                                  >
                                    <GroupScopeIcon className='size-3' />
                                    <span>{groupScope.label}</span>
                                  </Badge>
                                )}
                                <Badge
                                  variant={stats.enabled > 0 ? 'default' : 'secondary'}
                                  className='text-[10px] h-5 font-mono'
                                >
                                  {stats.enabled} / {stats.total} مفعّلة
                                </Badge>
                              </div>
                              {group.description && (
                                <p className='text-xs text-muted-foreground leading-relaxed'>
                                  {group.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className='flex items-center gap-1.5 shrink-0'>
                            {hasViewAndWrite && (
                              <Button
                                type='button'
                                variant='outline'
                                size='sm'
                                onClick={() => selectGroupViewOnly(group)}
                                className='h-7 text-[11px] gap-1'
                              >
                                <Eye className='size-3 text-emerald-600' />
                                <span>عرض فقط</span>
                              </Button>
                            )}
                            <Button
                              type='button'
                              variant={allGroupChecked ? 'secondary' : 'outline'}
                              size='sm'
                              onClick={() => toggleGroup(group)}
                              className='h-7 text-[11px] gap-1'
                            >
                              {allGroupChecked ? 'إلغاء القسم' : 'تحديد كل القسم'}
                            </Button>
                          </div>
                        </div>

                        {/* Subtle progress bar */}
                        <div className='h-1.5 w-full rounded-full bg-muted overflow-hidden'>
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-300',
                              group.group === 'super_admin'
                                ? 'bg-purple-500'
                                : pct === 100
                                  ? 'bg-emerald-500'
                                  : 'bg-primary'
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Permission Cards Grid */}
                      <div className='grid grid-cols-1 gap-2.5'>
                        {permissions.map((perm) => {
                          const explicitChecked = safeSelected.includes(perm.key);
                          const effectiveChecked =
                            perm.key === '*' ? isWildcard : isWildcard || explicitChecked;
                          const levelInfo = perm.level ? LEVEL_META[perm.level] : null;
                          const scopeInfo = perm.scope ? SCOPE_META[perm.scope] : null;
                          const ScopeIcon = scopeInfo?.icon;
                          const isDestructive = perm.level === 'delete';

                          return (
                            <div
                              key={perm.key}
                              role='button'
                              tabIndex={0}
                              onClick={() => togglePerm(perm.key)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  togglePerm(perm.key);
                                }
                              }}
                              className={cn(
                                'group rounded-xl border p-3.5 transition-all cursor-pointer text-right select-none',
                                effectiveChecked
                                  ? perm.key === '*'
                                    ? 'bg-purple-500/8 border-purple-400/60 dark:border-purple-700 shadow-2xs'
                                    : isDestructive
                                      ? 'bg-rose-500/5 border-rose-300/70 dark:border-rose-800 shadow-2xs'
                                      : 'bg-primary/[0.04] border-primary/45 dark:bg-primary/10 shadow-2xs'
                                  : 'bg-card border-border/70 hover:border-border hover:bg-muted/30'
                              )}
                            >
                              <div className='flex items-start justify-between gap-3'>
                                <div className='space-y-1.5 min-w-0 flex-1'>
                                  {/* Title + Level + Scope Badges */}
                                  <div className='flex items-center gap-1.5 flex-wrap'>
                                    <span className='text-xs sm:text-[13px] font-bold text-foreground'>
                                      {perm.label}
                                    </span>
                                    {levelInfo && (
                                      <span
                                        className={cn(
                                          'inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-semibold leading-none',
                                          levelInfo.className
                                        )}
                                      >
                                        {levelInfo.label}
                                      </span>
                                    )}
                                    {scopeInfo && ScopeIcon && (
                                      <span className='inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground text-[10px] leading-none'>
                                        <ScopeIcon className='size-2.5' />
                                        <span>{scopeInfo.label}</span>
                                      </span>
                                    )}
                                  </div>

                                  {/* Full Multi-line Explanation */}
                                  <p className='text-xs text-muted-foreground leading-relaxed'>
                                    {perm.description}
                                  </p>

                                  {/* Optional Note / Warning + Technical Key */}
                                  <div className='flex items-center justify-between gap-2 flex-wrap pt-0.5'>
                                    {perm.note ? (
                                      <p
                                        className={cn(
                                          'text-[11px] flex items-center gap-1',
                                          isDestructive || perm.key === '*'
                                            ? 'text-amber-700 dark:text-amber-400'
                                            : 'text-muted-foreground/90'
                                        )}
                                      >
                                        {isDestructive || perm.key === '*' ? (
                                          <AlertTriangle className='size-3 shrink-0' />
                                        ) : (
                                          <Info className='size-3 shrink-0 text-primary/70' />
                                        )}
                                        <span>{perm.note}</span>
                                      </p>
                                    ) : (
                                      <span />
                                    )}

                                    <code
                                      dir='ltr'
                                      className='text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted/80 text-muted-foreground border border-border/50'
                                    >
                                      {perm.key}
                                    </code>
                                  </div>

                                  {isWildcard && perm.key !== '*' && (
                                    <p className='text-[10px] text-purple-600 dark:text-purple-400 flex items-center gap-1 pt-0.5'>
                                      <CheckCircle2 className='size-3' />
                                      <span>مفعّلة تلقائياً عبر صلاحية المشرف العام (*)</span>
                                    </p>
                                  )}
                                </div>

                                {/* Switch wrapped in dir="ltr" so thumb translation aligns cleanly in RTL */}
                                <div
                                  dir='ltr'
                                  className='pt-0.5 shrink-0'
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Switch
                                    checked={effectiveChecked}
                                    onCheckedChange={() => togglePerm(perm.key)}
                                    aria-label={perm.label}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })
              )}
            </div>
          </ScrollArea>

          {/* LEFT PANE ("فى الشمال"): Modules & Guards Navigation Sidebar */}
          <aside className='w-full md:w-72 lg:w-80 shrink-0 border-b md:border-b-0 md:border-r bg-muted/25 flex flex-col min-h-0 max-h-48 md:max-h-none'>
            <div className='px-4 py-3 border-b bg-muted/40 flex items-center justify-between shrink-0'>
              <div className='flex items-center gap-2'>
                <Layers className='size-4 text-primary' />
                <span className='text-xs font-bold text-foreground'>الموديولات والجاردات</span>
              </div>
              <Badge variant='outline' className='text-[10px] font-mono h-5 bg-background'>
                {activeModulesCount} / {PERMISSION_GROUPS.length} نشط
              </Badge>
            </div>

            <ScrollArea className='flex-1 min-h-0'>
              <div className='p-2.5 space-y-3'>
                {/* View All Modules button */}
                <button
                  type='button'
                  onClick={() => {
                    setActiveModuleId('__all__');
                    setSearchTerm('');
                  }}
                  className={cn(
                    'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all text-right border',
                    activeModuleId === '__all__' && !searchTerm
                      ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                      : 'bg-background/80 text-foreground border-border/60 hover:bg-accent'
                  )}
                >
                  <span className='flex items-center gap-2'>
                    <Layers className='size-3.5 shrink-0' />
                    <span>عرض جميع الموديولات</span>
                  </span>
                  <span
                    className={cn(
                      'font-mono text-[10px] px-1.5 py-0.5 rounded',
                      activeModuleId === '__all__' && !searchTerm
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {allGranularKeys.length}
                  </span>
                </button>

                {/* Grouped Modules List */}
                {SECTION_ORDER.map((sectionKey) => {
                  const sectionGroups = ALL_GROUPS.filter((g) => g.section === sectionKey);
                  if (sectionGroups.length === 0) return null;

                  return (
                    <div key={sectionKey} className='space-y-1'>
                      <p className='px-2.5 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground'>
                        {SECTION_LABELS[sectionKey]}
                      </p>
                      {sectionGroups.map((group) => {
                        const IconComp = GROUP_ICONS[group.group] || Shield;
                        const stats = moduleStats.get(group.group) || {
                          enabled: 0,
                          total: group.permissions.length,
                          matching: group.permissions.length
                        };
                        const isSelected = activeModuleId === group.group && !searchTerm;
                        const isFullyEnabled = stats.total > 0 && stats.enabled === stats.total;
                        const isPartiallyEnabled = stats.enabled > 0 && stats.enabled < stats.total;
                        const isDimmedBySearch = searchTerm.trim() !== '' && stats.matching === 0;

                        return (
                          <button
                            key={group.group}
                            type='button'
                            onClick={() => {
                              setActiveModuleId(group.group);
                              if (searchTerm) setSearchTerm('');
                            }}
                            className={cn(
                              'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-right transition-all border',
                              isSelected
                                ? 'bg-background border-primary/60 shadow-xs ring-1 ring-primary/20'
                                : 'border-transparent hover:bg-background/70 hover:border-border/60',
                              isDimmedBySearch && 'opacity-45'
                            )}
                          >
                            <div className='flex items-center gap-2.5 min-w-0'>
                              <div
                                className={cn(
                                  'size-7 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                                  isSelected
                                    ? 'bg-primary text-primary-foreground'
                                    : stats.enabled > 0
                                      ? group.group === 'super_admin'
                                        ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400'
                                        : 'bg-primary/12 text-primary'
                                      : 'bg-muted text-muted-foreground'
                                )}
                              >
                                <IconComp className='size-3.5' />
                              </div>
                              <div className='min-w-0'>
                                <p
                                  className={cn(
                                    'text-xs font-semibold truncate',
                                    isSelected ? 'text-primary' : 'text-foreground'
                                  )}
                                >
                                  {group.shortLabel || group.label}
                                </p>
                                {group.badge && (
                                  <span className='text-[10px] text-muted-foreground block leading-tight'>
                                    {group.badge}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className='flex items-center gap-1.5 shrink-0'>
                              <span
                                className={cn(
                                  'font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-md border',
                                  isFullyEnabled
                                    ? group.group === 'super_admin'
                                      ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-300/60 dark:border-purple-800'
                                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-300/60 dark:border-emerald-800'
                                    : isPartiallyEnabled
                                      ? 'bg-primary/10 text-primary border-primary/30'
                                      : 'bg-muted/70 text-muted-foreground border-transparent'
                                )}
                              >
                                {stats.enabled}/{stats.total}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </aside>
        </div>

        {/* Sticky Footer with Diff Indicator */}
        <DialogFooter className='m-0 px-5 py-3.5 border-t bg-muted/30 shrink-0 flex flex-row items-center justify-between sm:justify-between gap-3 rounded-none'>
          <div className='flex items-center gap-2 flex-wrap text-xs'>
            <span className='text-muted-foreground'>
              إجمالي المحدد:{' '}
              <strong className='font-mono text-foreground'>
                {isWildcard ? 'شامل (*)' : enabledGranularCount}
              </strong>
            </span>
            {diffStats.hasChanges ? (
              <div className='flex items-center gap-1.5'>
                {diffStats.added > 0 && (
                  <Badge
                    variant='outline'
                    className='text-[10px] h-5 font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-300/60 dark:border-emerald-800'
                  >
                    +{diffStats.added} مضافة
                  </Badge>
                )}
                {diffStats.removed > 0 && (
                  <Badge
                    variant='outline'
                    className='text-[10px] h-5 font-mono bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-300/60 dark:border-rose-800'
                  >
                    -{diffStats.removed} محذوفة
                  </Badge>
                )}
              </div>
            ) : (
              <span className='text-[11px] text-muted-foreground/80 hidden sm:inline'>
                (لا توجد تعديلات جديدة)
              </span>
            )}
          </div>

          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              onClick={() => {
                if (user) {
                  onSave(user.id, safeSelected);
                }
              }}
              disabled={isSaving}
              className='gap-2 font-bold shadow-xs'
            >
              {isSaving && <Icons.spinner className='size-4 animate-spin' />}
              حفظ الصلاحيات
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
