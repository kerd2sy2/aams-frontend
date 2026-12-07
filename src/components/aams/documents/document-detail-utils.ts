import { Icons } from '@/components/icons';

export interface DocTypeConfig {
  label: string;
  icon: keyof typeof Icons;
  color: string;
}

export const DOC_TYPES: Record<string, DocTypeConfig> = {
  PROMISSORY_NOTE: {
    label: 'سند لأمر',
    icon: 'fileCertificate',
    color:
      'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300'
  },
  CONTRACT: {
    label: 'عقد عمل',
    icon: 'fileText',
    color: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300'
  },
  DRIVING_LICENSE: {
    label: 'رخصة قيادة',
    icon: 'certificate',
    color:
      'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
  },
  VEHICLE_REGISTRATION: {
    label: 'استمارة مركبة',
    icon: 'bike',
    color: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
  },
  CRIMINAL_RECORD: {
    label: 'خلو سوابق',
    icon: 'shieldAlert',
    color: 'bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300'
  },
  MEDICAL_INSURANCE: {
    label: 'تأمين طبي',
    icon: 'badgeCheck',
    color: 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300'
  },
  OTHER: {
    label: 'مستند آخر',
    icon: 'page',
    color: 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
  }
};

const SAFE_DATA_IMAGE_URI_RE = /^data:image\/(png|jpeg|webp|gif);base64,/i;
const SAFE_DATA_PDF_URI_RE = /^data:application\/pdf;base64,/i;

export function isSafeDataImageUri(url: string): boolean {
  return SAFE_DATA_IMAGE_URI_RE.test(url.trim());
}

export function isSafeDataPdfUri(url: string): boolean {
  return SAFE_DATA_PDF_URI_RE.test(url.trim());
}

export function isSafeDataUri(url: string): boolean {
  return isSafeDataImageUri(url) || isSafeDataPdfUri(url);
}

export function resolveFullUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  const lower = trimmed.toLowerCase();

  if (lower.startsWith('data:')) {
    return isSafeDataUri(trimmed) ? trimmed : '';
  }
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:')) {
    return '';
  }
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('blob:')) {
    return trimmed;
  }
  const backendBase = (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'https://api.kerd2sy.com'
  ).replace(/\/+$/, '');
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${backendBase}${cleanPath}`;
}

export interface ExpiryStatus {
  label: string;
  color: string;
  badgeVariant: 'default' | 'secondary' | 'destructive' | 'outline';
  daysText?: string;
  isExpired?: boolean;
}

export function computeExpiryStatus(
  expiryDate?: string | null,
  nowMs?: number | null
): ExpiryStatus {
  const defaultStatus: ExpiryStatus = {
    label: 'ساري وصالح',
    color:
      'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400',
    badgeVariant: 'default',
    isExpired: false
  };

  if (!expiryDate || !nowMs) return defaultStatus;

  const today = new Date(nowMs);
  today.setHours(0, 0, 0, 0);
  const expDate = new Date(expiryDate);
  expDate.setHours(0, 0, 0, 0);
  const diffTime = expDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: 'منتهي الصلاحية',
      color: 'text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400',
      badgeVariant: 'destructive',
      daysText: `منتهي منذ ${Math.abs(diffDays)} يوم`,
      isExpired: true
    };
  }
  if (diffDays <= 30) {
    return {
      label: 'ينتهي قريباً',
      color: 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400',
      badgeVariant: 'secondary',
      daysText: `متبقي ${diffDays} يوم`,
      isExpired: false
    };
  }
  return {
    label: 'ساري المفعول',
    color:
      'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400',
    badgeVariant: 'default',
    daysText: `متبقي ${diffDays} يوم`,
    isExpired: false
  };
}

export function getDocumentFileMeta(fileUrl?: string | null) {
  const rawFileUrl = fileUrl?.trim() || '';
  const fullFileUrl = resolveFullUrl(rawFileUrl);
  const hasValidUrl = fullFileUrl.length > 0;
  const cleanExtUrl = fullFileUrl.split('?')[0].toLowerCase();
  const isImage =
    hasValidUrl &&
    (isSafeDataImageUri(fullFileUrl) ||
      /\.(jpg|jpeg|png|gif|webp|bmp|jfif|avif)$/i.test(cleanExtUrl));
  const fileName = rawFileUrl ? rawFileUrl.split('/').pop()?.split('?')[0] || 'الملف المرفق' : '';

  return { rawFileUrl, hasValidUrl, fullFileUrl, isImage, fileName };
}
