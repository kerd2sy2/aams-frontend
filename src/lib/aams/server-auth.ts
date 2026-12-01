import { type NextRequest } from 'next/server';

const ALLOWED_REPORT_ROLES = new Set([
  'SUPER_ADMIN',
  'ADMIN',
  'OWNER',
  'GENERAL_MANAGER',
  'SUPERVISOR',
  'ACCOUNTANT',
  'OPERATIONS_MANAGER'
]);

export async function verifyAdminApiCaller(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ') || authHeader.length < 20) {
    return false;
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
    if (!check.ok) return false;
    const data = await check.json().catch(() => null);
    const role = String(data?.admin?.role || data?.user?.role || data?.role || '')
      .trim()
      .toUpperCase();
    if (!role || role === 'DRIVER' || role === 'EMPLOYEE') {
      return false;
    }
    return ALLOWED_REPORT_ROLES.has(role) || Boolean(data?.admin);
  } catch {
    return false;
  }
}
