'use client';

import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PERMISSION_GROUPS } from '@/lib/aams/permissions';
import { cn } from '@/lib/utils';
import { Layers, Shield } from 'lucide-react';
import {
  ALL_GROUPS,
  GROUP_ICONS,
  SECTION_LABELS,
  SECTION_ORDER,
  type ModulePermissionStats
} from './permissions-diff-utils';

interface PermissionsSidebarProps {
  activeModuleId: string;
  searchTerm: string;
  activeModulesCount: number;
  totalGranularCount: number;
  moduleStats: Map<string, ModulePermissionStats>;
  onSelectAllModules: () => void;
  onSelectModule: (groupId: string) => void;
}

export function PermissionsSidebar({
  activeModuleId,
  searchTerm,
  activeModulesCount,
  totalGranularCount,
  moduleStats,
  onSelectAllModules,
  onSelectModule
}: PermissionsSidebarProps) {
  return (
    <aside className='w-full md:w-72 lg:w-80 shrink-0 border-b md:border-b-0 md:border-r bg-muted/25 flex flex-col min-h-0 max-h-48 md:max-h-none'>
      <div className='px-4 py-3 border-b bg-muted/40 flex items-center justify-between shrink-0'>
        <div className='flex items-center gap-2'>
          <Layers className='size-4 text-primary' />
          <span className='text-xs font-bold text-foreground'>الموديولات والأقسام</span>
        </div>
        <Badge variant='outline' className='text-[10px] font-mono h-5 bg-background'>
          {activeModulesCount} / {PERMISSION_GROUPS.length} نشط
        </Badge>
      </div>

      <ScrollArea className='flex-1 min-h-0'>
        <div className='p-2.5 space-y-3'>
          <button
            type='button'
            onClick={onSelectAllModules}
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
              {totalGranularCount}
            </span>
          </button>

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
                      onClick={() => onSelectModule(group.group)}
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
  );
}
