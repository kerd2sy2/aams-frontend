import type { Admin, Role } from '@/types/aams';

export interface UserFormData {
  name: string;
  email: string;
  username: string;
  phone: string;
  password: string;
  roleId: string;
  branchId: string;
}

export interface UserStats {
  total: number;
  superAdmins: number;
  supervisors: number;
  branchCount: number;
}

export function getErrorMessage(err: unknown): string {
  const e = err as {
    response?: { data?: { error?: string; details?: string } };
    message?: string;
  };
  return (
    e?.response?.data?.error || e?.response?.data?.details || e?.message || 'حدث خطأ غير متوقع'
  );
}

const AVATAR_COLORS = [
  'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900',
  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900',
  'bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-900',
  'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900',
  'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900',
  'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900'
];

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function getRoleDisplayName(admin: Admin, roles: Role[]): string {
  if (admin.role_obj?.display_name) return admin.role_obj.display_name;
  const matched = roles.find(
    (r) => r.id === admin.role_id || r.name.toUpperCase() === (admin.role || '').toUpperCase()
  );
  if (matched) return matched.display_name;
  if (admin.role === 'ADMIN' || admin.role === 'SUPER_ADMIN') return 'مدير عام';
  if (admin.role === 'SUPERVISOR') return 'مشرف وردية';
  return admin.role;
}

export function extractInitialUserPermissions(user: Admin): string[] {
  let perms: string[] = [];
  const rawPerms = (user as unknown as { permissions?: unknown })?.permissions;
  if (Array.isArray(rawPerms)) {
    perms = [...rawPerms];
  } else if (typeof rawPerms === 'string' && rawPerms.trim() !== '') {
    try {
      const parsed = JSON.parse(rawPerms);
      if (Array.isArray(parsed)) perms = parsed;
    } catch {
      perms = [];
    }
  }
  // If not configured, load role permissions as initial suggestion
  if (!user.permissions_configured && Array.isArray(user.role_obj?.permissions)) {
    perms = [...user.role_obj.permissions];
  }
  if (!Array.isArray(perms)) perms = [];
  // If user has specific permissions alongside '*', clean out '*' in the modal
  if (perms.length > 1 && perms.includes('*')) {
    perms = perms.filter((p) => p !== '*');
  }
  return perms;
}

export function countCustomPermissions(permissions: Admin['permissions']): number {
  if (Array.isArray(permissions)) return permissions.length;
  if (typeof permissions === 'string') {
    try {
      const parsed = JSON.parse(permissions);
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  }
  return 0;
}
