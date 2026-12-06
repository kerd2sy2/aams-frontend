'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { PermissionGroup, PermissionItem } from '@/types/aams';
import { AlertTriangle, CheckCircle2, Eye, Info, Shield } from 'lucide-react';
import {
  GROUP_ICONS,
  LEVEL_META,
  SCOPE_META,
  type ModulePermissionStats
} from './permissions-diff-utils';

interface PermissionGroupSectionProps {
  group: PermissionGroup;
  permissions: PermissionItem[];
  stats: ModulePermissionStats;
  safeSelected: string[];
  isWildcard: boolean;
  onTogglePerm: (key: string) => void;
  onToggleGroup: (group: PermissionGroup) => void;
  onSelectGroupViewOnly: (group: PermissionGroup) => void;
}

export function PermissionGroupSection({
  group,
  permissions,
  stats,
  safeSelected,
  isWildcard,
  onTogglePerm,
  onToggleGroup,
  onSelectGroupViewOnly
}: PermissionGroupSectionProps) {
  const IconComp = GROUP_ICONS[group.group] || Shield;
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
  const pct = stats.total > 0 ? Math.round((stats.enabled / stats.total) * 100) : 0;

  return (
    <section className='space-y-3'>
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
                <h3 className='text-sm font-bold text-foreground'>{group.label}</h3>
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
                <p className='text-xs text-muted-foreground leading-relaxed'>{group.description}</p>
              )}
            </div>
          </div>

          <div className='flex items-center gap-1.5 shrink-0'>
            {hasViewAndWrite && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => onSelectGroupViewOnly(group)}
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
              onClick={() => onToggleGroup(group)}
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
          const effectiveChecked = perm.key === '*' ? isWildcard : isWildcard || explicitChecked;
          const levelInfo = perm.level ? LEVEL_META[perm.level] : null;
          const scopeInfo = perm.scope ? SCOPE_META[perm.scope] : null;
          const ScopeIcon = scopeInfo?.icon;
          const isDestructive = perm.level === 'delete';

          return (
            <div
              key={perm.key}
              role='button'
              tabIndex={0}
              onClick={() => onTogglePerm(perm.key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onTogglePerm(perm.key);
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

                  <p className='text-xs text-muted-foreground leading-relaxed'>
                    {perm.description}
                  </p>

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
                <div dir='ltr' className='pt-0.5 shrink-0' onClick={(e) => e.stopPropagation()}>
                  <Switch
                    checked={effectiveChecked}
                    onCheckedChange={() => onTogglePerm(perm.key)}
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
}
