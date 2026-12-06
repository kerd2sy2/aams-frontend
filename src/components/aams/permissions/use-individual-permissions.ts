'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { PERMISSION_GROUPS } from '@/lib/aams/permissions';
import type { Admin, PermissionGroup } from '@/types/aams';
import {
  ALL_GROUPS,
  computePermissionDiff,
  matchesPermissionFilter,
  parseRolePermissions,
  type ModulePermissionStats,
  type StatusFilter
} from './permissions-diff-utils';

interface UseIndividualPermissionsOptions {
  user: Admin | null;
  open: boolean;
  selectedPerms: string[];
  onSelectedPermsChange: (perms: string[]) => void;
}

export function useIndividualPermissions({
  user,
  open,
  selectedPerms,
  onSelectedPermsChange
}: UseIndividualPermissionsOptions) {
  const [activeModuleId, setActiveModuleId] = useState<string>('branches');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [initialPerms, setInitialPerms] = useState<string[]>([]);

  useEffect(() => {
    if (open && user) {
      setActiveModuleId('branches');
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

  const diffStats = useMemo(
    () => computePermissionDiff(initialPerms, safeSelected),
    [initialPerms, safeSelected]
  );

  const togglePerm = useCallback(
    (key: string) => {
      if (key === '*') {
        onSelectedPermsChange(isWildcard ? [] : ['*']);
        return;
      }
      if (safeSelected.includes(key)) {
        onSelectedPermsChange(safeSelected.filter((k) => k !== key && k !== '*'));
      } else {
        onSelectedPermsChange([...safeSelected.filter((k) => k !== '*'), key]);
      }
    },
    [isWildcard, onSelectedPermsChange, safeSelected]
  );

  const toggleGroup = useCallback(
    (group: PermissionGroup) => {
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
    },
    [onSelectedPermsChange, safeSelected, togglePerm]
  );

  const selectGroupViewOnly = useCallback(
    (group: PermissionGroup) => {
      const groupKeys = group.permissions.map((p) => p.key);
      const viewKeys = group.permissions.filter((p) => p.level === 'view').map((p) => p.key);
      const others = safeSelected.filter((k) => !groupKeys.includes(k) && k !== '*');
      onSelectedPermsChange(Array.from(new Set([...others, ...viewKeys])));
    },
    [onSelectedPermsChange, safeSelected]
  );

  const selectAllGranular = useCallback(() => {
    onSelectedPermsChange(Array.from(new Set(allGranularKeys)));
  }, [allGranularKeys, onSelectedPermsChange]);

  const selectReadOnlyPreset = useCallback(() => {
    onSelectedPermsChange(Array.from(new Set(allViewKeys)));
  }, [allViewKeys, onSelectedPermsChange]);

  const clearAll = useCallback(() => {
    onSelectedPermsChange([]);
  }, [onSelectedPermsChange]);

  const restoreRoleDefaults = useCallback(() => {
    if (roleDefaultPerms.length > 0) {
      onSelectedPermsChange([...roleDefaultPerms]);
    }
  }, [onSelectedPermsChange, roleDefaultPerms]);

  const moduleStats = useMemo(() => {
    const map = new Map<string, ModulePermissionStats>();
    const filterOpts = { isWildcard, safeSelected, statusFilter, searchTerm };
    ALL_GROUPS.forEach((g) => {
      const total = g.permissions.length;
      const enabled =
        g.group === 'super_admin'
          ? isWildcard
            ? 1
            : 0
          : g.permissions.filter((p) => isWildcard || safeSelected.includes(p.key)).length;
      const matching = g.permissions.filter((p) =>
        matchesPermissionFilter(p, g, filterOpts)
      ).length;
      map.set(g.group, { enabled, total, matching });
    });
    return map;
  }, [safeSelected, isWildcard, searchTerm, statusFilter]);

  const activeGroupsToRender = useMemo(() => {
    const filterOpts = { isWildcard, safeSelected, statusFilter, searchTerm };
    if (activeModuleId === '__all__' || searchTerm.trim() !== '') {
      return ALL_GROUPS.map((g) => ({
        group: g,
        permissions: g.permissions.filter((p) => matchesPermissionFilter(p, g, filterOpts))
      })).filter((entry) => entry.permissions.length > 0);
    }
    const found = ALL_GROUPS.find((g) => g.group === activeModuleId) ?? ALL_GROUPS[1];
    return [
      {
        group: found,
        permissions: found.permissions.filter((p) => matchesPermissionFilter(p, found, filterOpts))
      }
    ];
  }, [activeModuleId, searchTerm, statusFilter, safeSelected, isWildcard]);

  const activeModulesCount = useMemo(() => {
    if (isWildcard) return PERMISSION_GROUPS.length;
    return PERMISSION_GROUPS.filter((g) => g.permissions.some((p) => safeSelected.includes(p.key)))
      .length;
  }, [isWildcard, safeSelected]);

  const enabledGranularCount = isWildcard
    ? allGranularKeys.length
    : safeSelected.filter((k) => k !== '*').length;

  return {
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
  };
}
