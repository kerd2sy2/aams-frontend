import type { WorkSessionDetail } from '@/types/aams';

export const PAGE_SIZE = 20;

export type ReviewFilter = 'ALL' | 'PENDING' | 'REVIEWED' | 'ACTIVE';

export function getWorkingDuration(row: WorkSessionDetail): string {
  if (row.working_duration && row.working_duration.trim() && row.working_duration !== '—') {
    return row.working_duration;
  }
  if (!row.start_time) return '—';
  const start = new Date(row.start_time);
  if (isNaN(start.getTime())) return '—';
  if (!row.end_time || row.status === 'ACTIVE') return 'قائم الآن';

  const end = new Date(row.end_time);
  if (isNaN(end.getTime())) return '—';
  const diffMs = end.getTime() - start.getTime();
  if (diffMs <= 0) return '0 د';

  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours} س ${minutes} د`;
  if (hours > 0) return `${hours} س`;
  return `${minutes} د`;
}

export function getErrorMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: { error?: string; message?: string }; status?: number };
    message?: string;
  };
  return (
    e?.response?.data?.error ||
    e?.response?.data?.message ||
    (e?.response?.status ? `خطأ في الخادم (${e.response.status})` : '') ||
    e?.message ||
    fallback
  );
}

export async function downloadExcelFile(url: string, filename: string): Promise<void> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });
  if (!res.ok) throw new Error('فشل التحميل');
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(objectUrl);
}

export function toRiyadhISO(localDatetimeStr: string): string | undefined {
  if (!localDatetimeStr) return undefined;
  if (localDatetimeStr.includes('Z') || localDatetimeStr.includes('+')) {
    return new Date(localDatetimeStr).toISOString();
  }
  const withSec = localDatetimeStr.length === 16 ? `${localDatetimeStr}:00` : localDatetimeStr;
  return new Date(`${withSec}+03:00`).toISOString();
}
