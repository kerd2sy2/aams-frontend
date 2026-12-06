'use client';

import type { InvestigationResponse } from '@/types/aams';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { formatRiyadh } from '@/lib/aams/riyadh-time';

export const TEMPLATES = [
  {
    key: 'supervisor_report',
    label: 'تقرير مشرف',
    icon: Icons.fileText,
    color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/30'
  },
  {
    key: 'advance',
    label: 'سلفة',
    icon: Icons.dollarSign,
    color: 'text-green-600 bg-green-50 dark:bg-green-950/30'
  },
  {
    key: 'internet_advance',
    label: 'سلفة انترنت',
    icon: Icons.wifi,
    color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/30'
  },
  {
    key: 'absence',
    label: 'متابعة غياب',
    icon: Icons.calendar,
    color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/30'
  },
  {
    key: 'custody',
    label: 'استلام عهدة',
    icon: Icons.inventory,
    color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/30'
  }
];

export const TEMPLATE_LABELS: Record<string, string> = {};
TEMPLATES.forEach((t) => (TEMPLATE_LABELS[t.key] = t.label));

export function formatDate(d: string | null) {
  if (!d) return '';
  return formatRiyadh(new Date(d), 'yyyy/MM/dd');
}

export function formatReportDate(d: string | null | undefined) {
  if (!d) {
    const now = new Date();
    return `${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}`;
  }
  try {
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return d;
    return `${dt.getFullYear()}/${dt.getMonth() + 1}/${dt.getDate()}`;
  } catch {
    return d;
  }
}

export function parseDocEmployees(
  inv: InvestigationResponse | null | undefined
): Array<{ name: string; national_id: string }> {
  if (!inv) return [];

  if (inv.items && inv.items.length > 0 && inv.type !== 'custody') {
    const list: Array<{ name: string; national_id: string }> = [];
    for (const it of inv.items) {
      try {
        const parsed = JSON.parse(it);
        if (parsed && (parsed.name || parsed.national_id)) {
          list.push({
            name: parsed.name || '—',
            national_id: parsed.national_id || '—'
          });
        }
      } catch {
        // Not JSON
      }
    }
    if (list.length > 0) return list;
  }

  if (inv.employee_name && (inv.employee_name.includes(' ، ') || inv.employee_name.includes(','))) {
    const names = inv.employee_name.split(/ ، |,/);
    const nats = (inv.national_id || '').split(/ ، |,/);
    return names.map((name, i) => ({
      name: name.trim(),
      national_id: (nats[i] || '').trim() || '—'
    }));
  }

  return [
    {
      name: inv.employee_name || (inv as any).employee?.name || '—',
      national_id: inv.national_id || (inv as any).employee?.national_id || '—'
    }
  ];
}

export function formatDeductionMonth(value?: string | null) {
  if (!value) return '';
  const [year, month] = value.split('-');
  if (!year || !month) return value;
  return `${month}/${year}`;
}

export function renderBoldText(text: string) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className='font-black text-gray-900'>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function getDocumentUrl(docType: string, docId: string, withPhotos = false) {
  let origin = 'https://aams-frontend-lime.vercel.app';
  if (typeof window !== 'undefined') {
    origin = window.location.origin;
  }
  return `${origin}/doc/${docType || 'supervisor_report'}/${docId || ''}${withPhotos ? '?photos=1' : ''}`;
}

export function printInvestigationDocument(inv: InvestigationResponse, fallbackType: string) {
  if (typeof window !== 'undefined' && document.getElementById('printable-doc')) {
    const now = new Date();
    const empName = inv.employee_name?.trim() || 'وثيقة';
    const printTitle = `${empName} ${now.getDate()}-${now.getMonth() + 1}-${now.getFullYear()}`;
    const originalTitle = document.title;
    document.title = printTitle;
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 2500);
    return;
  }

  const url = getDocumentUrl(inv.type || fallbackType, inv.id);
  const now = new Date();
  const empName = inv.employee_name?.trim() || 'وثيقة';
  const printTitle = `${empName} ${now.getDate()}-${now.getMonth() + 1}-${now.getFullYear()}`;
  const originalTitle = document.title;

  document.title = printTitle;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  iframe.src = url;
  document.body.appendChild(iframe);

  let printed = false;
  const doPrint = () => {
    if (printed) return;
    printed = true;
    try {
      if (iframe.contentDocument) {
        iframe.contentDocument.title = printTitle;
      }
    } catch {
      // Cross-origin fallback
    }
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.title = originalTitle;
        window.removeEventListener('message', handleMessage);
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 3000);
    }, 200);
  };

  const handleMessage = (event: MessageEvent) => {
    if (event.data?.type === 'DOC_READY_TO_PRINT' && event.data?.docId === inv.id) {
      doPrint();
    }
  };

  window.addEventListener('message', handleMessage);

  iframe.onload = () => {
    setTimeout(() => {
      if (!printed) {
        doPrint();
      }
    }, 3500);
  };
}

export function ApprovalStatus({ inv }: { inv: InvestigationResponse }) {
  const isAdvance = inv.type === 'advance' || inv.type === 'internet_advance';
  if (!isAdvance) return null;

  const status = (inv.status || 'pending').toLowerCase();
  const statusLabel =
    status === 'disbursed'
      ? 'تم الصرف'
      : status === 'approved'
        ? 'موافق عليه'
        : status === 'rejected'
          ? 'مرفوض'
          : 'قيد الانتظار';
  const statusColor =
    status === 'disbursed'
      ? 'bg-sky-100 text-sky-700 border-sky-300'
      : status === 'approved'
        ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
        : status === 'rejected'
          ? 'bg-rose-100 text-rose-700 border-rose-300'
          : 'bg-amber-100 text-amber-700 border-amber-300';

  const byName =
    status === 'disbursed'
      ? (inv as any).disbursed_by_name || inv.approved_by_name
      : status === 'approved'
        ? inv.approved_by_name
        : status === 'rejected'
          ? inv.rejected_by_name
          : '';
  const at =
    status === 'disbursed'
      ? (inv as any).disbursed_at || inv.approved_at
      : status === 'approved'
        ? inv.approved_at
        : status === 'rejected'
          ? inv.rejected_at
          : null;

  return (
    <div className='mt-2 flex flex-wrap items-center gap-2' onClick={(e) => e.stopPropagation()}>
      <Badge variant='outline' className={cn('rounded-lg border text-xs font-bold', statusColor)}>
        {statusLabel}
      </Badge>
      {byName && (
        <span className='text-muted-foreground text-xs'>
          بواسطة: {byName}
          {at ? ` - ${formatRiyadh(new Date(at), 'yyyy/MM/dd hh:mm a')}` : ''}
        </span>
      )}
    </div>
  );
}
