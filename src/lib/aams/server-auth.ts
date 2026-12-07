import { type NextRequest } from 'next/server';

const EXECUTIVE_ROLES = new Set(['SUPER_ADMIN', 'OWNER', 'GENERAL_MANAGER']);

const ALLOWED_ADMIN_ROLES = new Set([
  'SUPER_ADMIN',
  'ADMIN',
  'OWNER',
  'GENERAL_MANAGER',
  'SUPERVISOR',
  'ACCOUNTANT',
  'OPERATIONS_MANAGER',
  'HR',
  'CUSTODY'
]);

interface VerifiedAdminCaller {
  role: string;
  roleObjName: string;
  permissions: string[];
  permissionsConfigured: boolean;
  isExecutive: boolean;
  isAdminObject: boolean;
}

function parsePermissionList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === 'string');
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      return [];
    }
  }
  return [];
}

async function fetchVerifiedAdminCaller(req: NextRequest): Promise<VerifiedAdminCaller | null> {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ') || authHeader.length < 20) {
    return null;
  }

  const backendBase = (
    process.env.BACKEND_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'https://api.kerd2sy.com'
  ).replace(/\/+$/, '');

  try {
    const check = await fetch(`${backendBase}/api/v1/me`, {
      method: 'GET',
      headers: { Authorization: authHeader },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000)
    });
    if (!check.ok) return null;

    const data = await check.json().catch(() => null);
    if (!data || typeof data !== 'object') return null;

    const subject = data.admin || data.user || data;
    const role = String(subject?.role || data?.role || '')
      .trim()
      .toUpperCase();
    const roleObjName = String(subject?.role_obj?.name || '')
      .trim()
      .toUpperCase();

    if (!role || role === 'DRIVER' || role === 'EMPLOYEE') {
      return null;
    }

    const permissionsConfigured = Boolean(subject?.permissions_configured);
    const explicitPerms = parsePermissionList(subject?.permissions);
    const rolePerms = permissionsConfigured
      ? []
      : parsePermissionList(subject?.role_obj?.permissions);
    const permissions = Array.from(new Set([...explicitPerms, ...rolePerms]));

    const isExecutive =
      EXECUTIVE_ROLES.has(role) || EXECUTIVE_ROLES.has(roleObjName) || permissions.includes('*');

    return {
      role,
      roleObjName,
      permissions,
      permissionsConfigured,
      isExecutive,
      isAdminObject: Boolean(data?.admin)
    };
  } catch {
    return null;
  }
}

export async function verifyAdminApiCaller(req: NextRequest): Promise<boolean> {
  const caller = await fetchVerifiedAdminCaller(req);
  if (!caller) return false;
  return caller.isExecutive || ALLOWED_ADMIN_ROLES.has(caller.role) || caller.isAdminObject;
}

export async function verifyReportsApiCaller(
  req: NextRequest,
  requireManage = false
): Promise<{ ok: boolean; status: 200 | 401 | 403 }> {
  const caller = await fetchVerifiedAdminCaller(req);
  if (!caller) {
    return { ok: false, status: 401 };
  }

  if (caller.isExecutive) {
    return { ok: true, status: 200 };
  }

  const hasManage = caller.permissions.includes('reports.manage');
  const hasView = caller.permissions.includes('reports.view') || hasManage;

  if (requireManage) {
    return hasManage ? { ok: true, status: 200 } : { ok: false, status: 403 };
  }

  return hasView ? { ok: true, status: 200 } : { ok: false, status: 403 };
}
