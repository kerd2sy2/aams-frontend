import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import type { Employee, WorkSessionDetail } from '@/types/aams';

export type PeriodPreset = 'today' | 'week' | 'month' | 'custom';
export type ActivityFilter =
  | 'all'
  | 'target_achieved'
  | 'with_orders'
  | 'has_pending'
  | 'zero_orders';

export const DAILY_TARGET_ORDERS = 17;
export const MONTHLY_TARGET_ORDERS = 460;

export interface EmployeeOrdersRow {
  employee_id: string;
  employee_name: string;
  key_number: string;
  national_id: string;
  phone: string;
  personal_image: string;
  branch_name: string;
  application_type: string;
  application_id: string;
  job_role: string;
  approved_orders: number;
  pending_orders: number;
  total_orders: number;
  working_days_count: number;
  total_distance_km: number;
  total_fuel_cost: number;
  target_percent: number;
  work_status?: string;
  is_archived?: boolean;
  sessions: WorkSessionDetail[];
}

export function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getAppVisual(appType?: string, appId?: string) {
  const raw = `${appType || ''} ${appId || ''}`.toLowerCase();
  if (raw.includes('keeta') || raw.includes('كيتا')) {
    return { key: 'KEETA', label: 'كيتا', logo: '/keeta.png' };
  }
  if (raw.includes('ninja') || raw.includes('نينجا')) {
    return { key: 'NINJA', label: 'نينجا', logo: '/ninja.png' };
  }
  if (raw.includes('hunger') || raw.includes('هنجر') || raw.includes('هنقر')) {
    return { key: 'HUNGER', label: 'هنقرستيشن', logo: '/hungerstation.png' };
  }
  if (raw.includes('toyou') || raw.includes('toyo') || raw.includes('تو يو')) {
    return { key: 'TOYOU', label: 'تو يو', logo: '/toyou.png' };
  }
  return { key: 'OTHER', label: appType?.trim() || 'عام', logo: '' };
}

export function computePeriodRange(
  periodPreset: PeriodPreset,
  selectedMonth: string,
  customStartDate: string,
  customEndDate: string,
  todayStr: string
) {
  if (!todayStr) {
    return {
      start_date: '',
      end_date: '',
      periodTarget: MONTHLY_TARGET_ORDERS,
      periodTargetLabel: `تارجت الشهر (${MONTHLY_TARGET_ORDERS} طلب)`
    };
  }

  if (periodPreset === 'today') {
    return {
      start_date: todayStr,
      end_date: todayStr,
      periodTarget: DAILY_TARGET_ORDERS,
      periodTargetLabel: `تارجت اليوم (${DAILY_TARGET_ORDERS} طلب)`
    };
  }

  if (periodPreset === 'week') {
    const [year, monthNum, dayOfMonth] = todayStr.split('-').map(Number);
    const monthIdx = monthNum - 1;
    const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
    const weekIndex = Math.floor((dayOfMonth - 1) / 7);
    const startDay = weekIndex * 7 + 1;
    const endDay = Math.min(daysInMonth, startDay + 6);
    const startD = new Date(year, monthIdx, startDay);
    const endD = new Date(year, monthIdx, endDay);
    const elapsedDaysInWeek = Math.max(1, dayOfMonth - startDay + 1);
    const target = Math.min(MONTHLY_TARGET_ORDERS, elapsedDaysInWeek * DAILY_TARGET_ORDERS);
    return {
      start_date: formatDateInput(startD),
      end_date: formatDateInput(endD),
      periodTarget: target,
      periodTargetLabel: `الأسبوع ${weekIndex + 1} (${startDay}–${endDay}) · التارجت ${target} طلب`
    };
  }

  if (periodPreset === 'custom') {
    const sStr = customStartDate || todayStr;
    const eStr = customEndDate || sStr;
    const sDt = new Date(sStr + 'T00:00:00');
    const eDt = new Date(eStr + 'T00:00:00');
    const diffDays = Math.max(
      1,
      Math.round(Math.abs(eDt.getTime() - sDt.getTime()) / (1000 * 60 * 60 * 24)) + 1
    );
    const target =
      diffDays >= 27
        ? MONTHLY_TARGET_ORDERS
        : Math.min(MONTHLY_TARGET_ORDERS, diffDays * DAILY_TARGET_ORDERS);
    return {
      start_date: sStr,
      end_date: eStr,
      periodTarget: target,
      periodTargetLabel:
        diffDays === 1
          ? `تارجت اليوم (${DAILY_TARGET_ORDERS} طلب)`
          : `تارجت ${diffDays} أيام (${target} طلب)`
    };
  }

  const effectiveMonth = selectedMonth || todayStr.slice(0, 7);
  const [y, m] = effectiveMonth.split('-').map(Number);
  const startStr = `${y}-${String(m).padStart(2, '0')}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const endStr = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return {
    start_date: startStr,
    end_date: endStr,
    periodTarget: MONTHLY_TARGET_ORDERS,
    periodTargetLabel: `تارجت الشهر (${MONTHLY_TARGET_ORDERS} طلب)`
  };
}

export function aggregateEmployeeOrders(
  employees: Employee[],
  sessions: WorkSessionDetail[],
  periodTarget: number
): EmployeeOrdersRow[] {
  const empWorkStatusMap = new Map<string, string>();
  const map = new Map<string, EmployeeOrdersRow>();
  const daysMap = new Map<string, Set<string>>();

  for (const emp of employees) {
    const ws = (emp as { work_status?: string }).work_status;
    if (emp.id && ws) empWorkStatusMap.set(emp.id, ws);
    map.set(emp.id, {
      employee_id: emp.id,
      employee_name: emp.name || 'مندوب',
      key_number: emp.key_number || '',
      national_id: emp.national_id || '',
      phone: emp.phone || '',
      personal_image: emp.personal_image || '',
      branch_name: emp.branch?.name || '',
      application_type: emp.application_type || '',
      application_id: emp.application_id || '',
      job_role: emp.job_role || 'DRIVER',
      work_status: ws,
      approved_orders: 0,
      pending_orders: 0,
      total_orders: 0,
      working_days_count: 0,
      total_distance_km: 0,
      total_fuel_cost: 0,
      target_percent: 0,
      sessions: []
    });
    daysMap.set(emp.id, new Set<string>());
  }

  for (const s of sessions) {
    const empId = s.employee_id || s.employee?.id;
    if (!empId) continue;
    const rawSession = s as WorkSessionDetail & {
      key_number?: string;
      national_id?: string;
      employee_phone?: string;
      employee_image?: string;
      employee_archived?: boolean;
    };
    let row = map.get(empId);
    if (!row) {
      row = {
        employee_id: empId,
        employee_name: s.employee_name || s.employee?.name || 'مندوب',
        key_number: rawSession.key_number || s.employee?.key_number || '',
        national_id: rawSession.national_id || s.employee?.national_id || '',
        phone: rawSession.employee_phone || s.employee?.phone || '',
        personal_image: rawSession.employee_image || s.employee?.personal_image || '',
        branch_name: s.branch_name || '',
        application_type: s.application_type || '',
        application_id: s.application_id || '',
        job_role: 'DRIVER',
        work_status: empWorkStatusMap.get(empId),
        approved_orders: 0,
        pending_orders: 0,
        total_orders: 0,
        working_days_count: 0,
        total_distance_km: 0,
        total_fuel_cost: 0,
        target_percent: 0,
        is_archived: rawSession.employee_archived ?? true,
        sessions: []
      };
      map.set(empId, row);
      daysMap.set(empId, new Set<string>());
    }

    const orders = Number(s.orders_count || 0);
    row.total_orders += orders;
    if (s.is_reviewed) row.approved_orders += orders;
    else if (s.status !== 'ACTIVE') row.pending_orders += orders;

    row.total_distance_km += Number(s.distance || 0);
    row.total_fuel_cost += Number(s.fuel_cost || 0);
    if (s.start_time) daysMap.get(empId)?.add(String(s.start_time).slice(0, 10));
    row.sessions.push(s);
  }

  const result: EmployeeOrdersRow[] = [];
  map.forEach((row, empId) => {
    const hasRecordedData =
      row.sessions.length > 0 ||
      row.total_orders > 0 ||
      row.total_distance_km > 0 ||
      row.total_fuel_cost > 0;
    if (isAbscondedOrResigned({ work_status: row.work_status }) && !hasRecordedData) {
      return;
    }
    row.working_days_count = daysMap.get(empId)?.size || 0;
    row.target_percent =
      periodTarget > 0 ? Math.min(100, Math.round((row.total_orders / periodTarget) * 100)) : 0;
    row.sessions.sort(
      (a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
    );
    result.push(row);
  });

  return result.sort((a, b) => b.total_orders - a.total_orders);
}
