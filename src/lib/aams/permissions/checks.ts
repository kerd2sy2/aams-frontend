import type { Admin } from '@/types/aams';
import { getAdminUser } from '../auth';

/**
 * Check if a user is an executive administrator (SUPER_ADMIN, ADMIN, OWNER, GENERAL_MANAGER, or wildcard '*').
 */
export function isExecutiveAdmin(user?: Admin | null): boolean {
  if (!user) return false;
  const roleUpper = (user.role || '').toUpperCase().trim();
  const roleObjUpper = (user.role_obj?.name || '').toUpperCase().trim();
  const rawPerms = user.permissions as unknown;
  let perms: string[] = [];
  if (Array.isArray(rawPerms)) {
    perms = rawPerms;
  } else if (typeof rawPerms === 'string' && rawPerms.trim() !== '') {
    try {
      const parsed = JSON.parse(rawPerms);
      if (Array.isArray(parsed)) perms = parsed;
    } catch (_) {}
  }

  return (
    roleUpper === 'SUPER_ADMIN' ||
    roleUpper === 'OWNER' ||
    roleUpper === 'GENERAL_MANAGER' ||
    roleObjUpper === 'SUPER_ADMIN' ||
    roleObjUpper === 'OWNER' ||
    roleObjUpper === 'GENERAL_MANAGER' ||
    perms.includes('*')
  );
}

function extractUserPermissions(user: Admin): string[] {
  let perms: string[] = [];
  const rawPerms = user.permissions as unknown;
  if (Array.isArray(rawPerms)) {
    perms = [...rawPerms];
  } else if (typeof rawPerms === 'string' && rawPerms.trim() !== '') {
    try {
      const parsed = JSON.parse(rawPerms);
      if (Array.isArray(parsed)) {
        perms = [...parsed];
      }
    } catch (_) {}
  }

  // When permissions are explicitly configured, only the explicit permissions apply
  if (user.permissions_configured) {
    return perms;
  }

  // Legacy unconfigured account: fallback to role permissions
  if (user.role_obj?.permissions) {
    try {
      const parsed =
        typeof user.role_obj.permissions === 'string'
          ? JSON.parse(user.role_obj.permissions)
          : user.role_obj.permissions;
      if (Array.isArray(parsed)) {
        perms.push(...parsed);
      }
    } catch (_) {}
  }
  return perms;
}

/**
 * Check if a user has a specific permission
 */
export function hasPermission(permission?: string, user?: Admin | null): boolean {
  if (!permission) return true;
  const current = user ?? getAdminUser();
  if (!current) return false;

  if (isExecutiveAdmin(current)) {
    return true;
  }

  const perms = extractUserPermissions(current);
  if (perms.includes('*')) {
    return true;
  }

  return perms.includes(permission);
}

/**
 * Check if a user has ANY of the given permissions
 */
export function hasAnyPermission(permissions?: string[], user?: Admin | null): boolean {
  if (!permissions || permissions.length === 0) return true;
  const current = user ?? getAdminUser();
  if (!current) return false;

  if (isExecutiveAdmin(current)) {
    return true;
  }

  const perms = extractUserPermissions(current);
  if (perms.includes('*')) {
    return true;
  }

  return permissions.some((p) => perms.includes(p));
}

/**
 * Check if a user has ALL of the given permissions
 */
export function hasAllPermissions(permissions?: string[], user?: Admin | null): boolean {
  if (!permissions || permissions.length === 0) return true;
  const current = user ?? getAdminUser();
  if (!current) return false;

  if (isExecutiveAdmin(current)) {
    return true;
  }

  const perms = extractUserPermissions(current);
  if (perms.includes('*')) {
    return true;
  }

  return permissions.every((p) => perms.includes(p));
}
