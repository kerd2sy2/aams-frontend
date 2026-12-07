'use client';

import { useState } from 'react';
import { resolveUploadUrl } from '@/lib/aams/upload-url';
export { getAppVisual } from '../list/employee-list-helpers';

export const resolveEmployeeImageUrl = (rawUrl?: string, useDirectBackend = false) =>
  resolveUploadUrl(rawUrl, useDirectBackend, false);

export function EmployeeDocImage({
  src,
  alt,
  className
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [useDirectBackend, setUseDirectBackend] = useState(false);
  const resolvedSrc = resolveEmployeeImageUrl(src, useDirectBackend);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy='no-referrer'
      onError={() => {
        if (!useDirectBackend) setUseDirectBackend(true);
      }}
      className={className}
    />
  );
}

export function getWorkStatusMeta(wsRaw?: string) {
  const ws = String(wsRaw || 'ACTIVE').toUpperCase();
  if (ws === 'SICK_LEAVE') {
    return {
      label: 'مريض / حادث',
      dot: 'bg-amber-400',
      pill: 'bg-amber-400/15 text-amber-200 border-amber-400/25'
    };
  }
  if (ws === 'DOC_ISSUE') {
    return {
      label: 'مشكلة رخصة / إقامة',
      dot: 'bg-rose-400',
      pill: 'bg-rose-400/15 text-rose-200 border-rose-400/25'
    };
  }
  if (ws === 'ABSCONDED_RESIGNED') {
    return {
      label: 'هروب / استقالة',
      dot: 'bg-zinc-400',
      pill: 'bg-white/10 text-zinc-300 border-white/15'
    };
  }
  return {
    label: 'نشط في الميدان',
    dot: 'bg-emerald-400',
    pill: 'bg-emerald-400/15 text-emerald-200 border-emerald-400/25'
  };
}

export function getExpiryMeta(dateStr?: string | null) {
  if (!dateStr) {
    return {
      label: 'غير محدد',
      badgeCls: 'bg-muted text-muted-foreground'
    };
  }
  const parsed = new Date(dateStr.slice(0, 10));
  if (Number.isNaN(parsed.getTime())) {
    return {
      label: 'غير محدد',
      badgeCls: 'bg-muted text-muted-foreground'
    };
  }
  const days = Math.ceil((parsed.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days < 0) {
    return {
      label: `منتهية (${Math.abs(days)} يوم)`,
      badgeCls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
    };
  }
  if (days <= 30) {
    return {
      label: `متبقي ${days} يوم`,
      badgeCls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
    };
  }
  return {
    label: 'سارية',
    badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
  };
}

export function getRoleLabel(jobRole?: string) {
  if (jobRole === 'SUPERVISOR') return 'مشرف وردية';
  if (jobRole === 'MECHANIC') return 'ميكانيكي';
  if (jobRole === 'ACCOUNTANT') return 'حسابات';
  if (jobRole === 'OWNER' || jobRole === 'MANAGEMENT') return 'إدارة';
  if (jobRole === 'CLEANER' || jobRole === 'WORKER') return 'كلينر';
  return 'مندوب توصيل';
}

export function getShiftLabel(shift?: string) {
  if (shift === 'flexible') return 'مرن (كيتا)';
  if (shift === 'evening' || shift === 'night') return 'مسائي (12 ظ – 12 ص)';
  return 'صباحي (6 ص – 6 م)';
}
