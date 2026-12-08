import { apiClient } from '@/lib/aams/axios';

export function formatArabicDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('ar-SA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

export function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isToday(dateStr: string): boolean {
  return dateStr === formatDateInput(new Date());
}

export function getInitialReportDate(): string {
  const now = new Date();
  // Compute current time in Riyadh timezone (UTC+3); operational day rolls over at 06:00 AM Riyadh
  const riyadh = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  if (riyadh.getUTCHours() < 6) {
    const yesterday = new Date(riyadh.getTime() - 24 * 60 * 60 * 1000);
    return yesterday.toISOString().split('T')[0];
  }
  return riyadh.toISOString().split('T')[0];
}

export function getAppVisual(rawApp?: string) {
  const up = String(rawApp || '')
    .trim()
    .toUpperCase();
  if (up.includes('KEETA') || up.includes('كيتا')) {
    return { key: 'KEETA', label: 'كيتا', logo: '/keeta.png', color: '#ea580c' };
  }
  if (up.includes('NINJA') || up.includes('نينجا')) {
    return { key: 'NINJA', label: 'نينجا', logo: '/ninja.png', color: '#10b981' };
  }
  if (up.includes('HUNGER') || up.includes('هنجر') || up.includes('هنقر')) {
    return { key: 'HUNGER', label: 'هنقرستيشن', logo: '/hungerstation.png', color: '#f59e0b' };
  }
  if (up.includes('TOYOU') || up.includes('TOYO') || up.includes('تو يو')) {
    return { key: 'TOYOU', label: 'تو يو', logo: '/toyou.png', color: '#ef4444' };
  }
  return { key: up || 'OTHER', label: rawApp?.trim() || 'عام', logo: '', color: '#64748b' };
}

export function parseKeyNumberSortValue(raw?: string): number | null {
  const s = String(raw || '').trim();
  if (!s) return null;
  const normalized = s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  const digits = normalized.replace(/[^0-9]/g, '');
  if (!digits) return null;
  const num = Number.parseInt(digits, 10);
  return Number.isNaN(num) ? null : num;
}

export function compareDailyKeyOrder(
  a: { branch_name?: string; key_number?: string; employee_name?: string },
  b: { branch_name?: string; key_number?: string; employee_name?: string }
): number {
  const branchA = String(a.branch_name || '').trim();
  const branchB = String(b.branch_name || '').trim();
  if (branchA !== branchB) return branchA.localeCompare(branchB, 'ar');

  const numA = parseKeyNumberSortValue(a.key_number);
  const numB = parseKeyNumberSortValue(b.key_number);
  if (numA !== null && numB !== null && numA !== numB) return numA - numB;
  if (numA !== null && numB === null) return -1;
  if (numA === null && numB !== null) return 1;

  const keyA = String(a.key_number || '').trim();
  const keyB = String(b.key_number || '').trim();
  if (keyA !== keyB) return keyA.localeCompare(keyB, 'ar');

  return String(a.employee_name || '').localeCompare(String(b.employee_name || ''), 'ar');
}

export type AbsenceColorCategory = 'sick' | 'leave' | 'absent';

export function classifyAbsenceCategory(status?: string, reason?: string): AbsenceColorCategory {
  const st = String(status || '')
    .trim()
    .toLowerCase();
  const rs = String(reason || '').trim();
  if (
    st === 'sick' ||
    st === 'sick_leave' ||
    st === 'sick_without_report' ||
    rs.includes('مريض') ||
    rs.includes('مرض') ||
    rs.includes('مستشفى')
  ) {
    return 'sick';
  }
  if (
    st === 'leave' ||
    st === 'off' ||
    st === 'excused' ||
    st === 'annual' ||
    st === 'annual_leave' ||
    st === 'emergency' ||
    rs.includes('إجازة') ||
    rs.includes('اجازة')
  ) {
    return 'leave';
  }
  return 'absent';
}

export function formatAbsentStatusAr(status?: string): string {
  switch (
    String(status || '')
      .trim()
      .toLowerCase()
  ) {
    case 'absent':
      return 'غياب';
    case 'excused':
      return 'غياب بعذر';
    case 'sick_without_report':
      return 'غياب مرضي (بدون تقرير)';
    case 'sick':
    case 'sick_leave':
      return 'إجازة مرضية';
    case 'no_shift':
      return 'بدون شفت';
    case 'leave':
    case 'off':
      return 'إجازة';
    default:
      return 'غياب';
  }
}

export async function downloadExcelFile(
  dateStr: string,
  filename: string,
  branchId?: string
): Promise<void> {
  const params: Record<string, string> = { date: dateStr };
  if (branchId && branchId !== 'ALL') {
    params.branch_id = branchId;
  }
  const res = await apiClient.get('/reports/daily/export', {
    params,
    responseType: 'blob'
  });
  const blob = new Blob([res.data], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
