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
