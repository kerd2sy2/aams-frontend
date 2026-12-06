'use client';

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
import { Icons } from '@/components/icons';
import type { Admin } from '@/types/aams';
import { cn } from '@/lib/utils';
import {
  Building2,
  CheckSquare,
  Crown,
  Eye,
  Globe,
  RotateCcw,
  Search,
  Shield,
  Square,
  X
} from 'lucide-react';
import type { StatusFilter } from './permissions/permissions-diff-utils';
import { useIndividualPermissions } from './permissions/use-individual-permissions';
import { PermissionGroupSection } from './permissions/permission-group-section';
import { PermissionsSidebar } from './permissions/permissions-sidebar';

interface IndividualPermissionsDialogProps {
  user: Admin | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedPerms: string[];
  onSelectedPermsChange: (perms: string[]) => void;
  onSave: (userId: string, permissions: string[]) => void;
  isSaving: boolean;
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
  const {
    activeModuleId,
    setActiveModuleId,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    safeSelected,
    isWildcard,
    allGranularKeys,
    roleDefaultPerms,
    diffStats,
    togglePerm,
    toggleGroup,
    selectGroupViewOnly,
    selectAllGranular,
    selectReadOnlyPreset,
    clearAll,
    restoreRoleDefaults,
    moduleStats,
    activeGroupsToRender,
    activeModulesCount,
    enabledGranularCount
  } = useIndividualPermissions({
    user,
    open,
    selectedPerms,
    onSelectedPermsChange
  });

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
              title='تفعيل كافة صلاحيات العرض فقط عبر جميع الموديولات'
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

        {/* Main Master-Detail Body */}
        <div className='flex-1 flex flex-col-reverse md:flex-row min-h-0 overflow-hidden'>
          {/* RIGHT PANE: Detailed Permission Cards */}
          <ScrollArea className='flex-1 min-w-0 min-h-0 bg-background'>
            <div className='p-5 space-y-5'>
              {isWildcard && (
                <div className='rounded-xl border border-purple-300/70 dark:border-purple-800 bg-purple-50/80 dark:bg-purple-950/30 p-3.5 flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex items-start gap-2.5'>
                    <Crown className='size-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5' />
                    <div className='space-y-0.5'>
                      <p className='text-xs font-bold text-purple-900 dark:text-purple-200'>
                        وضع المشرف العام الشامل (*) مفعّل لهذا الحساب
                      </p>
                      <p className='text-[11px] text-purple-800/80 dark:text-purple-300/80 leading-relaxed'>
                        يمتلك هذا المستخدم صلاحية كاملة على جميع الموديولات والشاشات والفروع تلقائياً.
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
                activeGroupsToRender.map(({ group, permissions }) => (
                  <PermissionGroupSection
                    key={group.group}
                    group={group}
                    permissions={permissions}
                    stats={
                      moduleStats.get(group.group) || {
                        enabled: 0,
                        total: group.permissions.length,
                        matching: permissions.length
                      }
                    }
                    safeSelected={safeSelected}
                    isWildcard={isWildcard}
                    onTogglePerm={togglePerm}
                    onToggleGroup={toggleGroup}
                    onSelectGroupViewOnly={selectGroupViewOnly}
                  />
                ))
              )}
            </div>
          </ScrollArea>

          {/* LEFT PANE: Modules & Guards Navigation Sidebar */}
          <PermissionsSidebar
            activeModuleId={activeModuleId}
            searchTerm={searchTerm}
            activeModulesCount={activeModulesCount}
            totalGranularCount={allGranularKeys.length}
            moduleStats={moduleStats}
            onSelectAllModules={() => {
              setActiveModuleId('__all__');
              setSearchTerm('');
            }}
            onSelectModule={(groupId) => {
              setActiveModuleId(groupId);
              if (searchTerm) setSearchTerm('');
            }}
          />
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
