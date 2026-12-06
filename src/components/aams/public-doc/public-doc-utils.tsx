import React from 'react';
import type { InvestigationResponse } from '@/types/aams';
import { formatRiyadh } from '@/lib/aams/riyadh-time';

export const TEMPLATES: Record<string, string> = {
  investigation: 'محضر تحقيق رسمي',
  supervisor_report: 'تقرير مشرف',
  advance: 'طلب سلفة مالية',
  internet_advance: 'طلب سلفة باقة إنترنت',
  absence: 'محضر إثبات غياب',
  custody: 'محضر استلام عهدة'
};

export function formatDate(d: string | null | undefined) {
  if (!d) return '—';
  return formatRiyadh(new Date(d), 'yyyy/MM/dd');
}

export function formatDeductionMonth(value?: string | null) {
  if (!value) return '';
  const [year, month] = value.split('-');
  if (!year || !month) return value;
  return `${month}/${year}`;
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

export function renderBoldText(text: string) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className='font-black text-slate-950'>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

// Extract employees for group reports
export function parseDocEmployees(
  inv: InvestigationResponse
): Array<{ name: string; national_id: string }> {
  if (!inv) return [];

  // Check if items contain JSON serialized employee objects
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

  // Check if employee_name has multiple comma-separated names
  if (inv.employee_name && (inv.employee_name.includes(' ، ') || inv.employee_name.includes(','))) {
    const names = inv.employee_name.split(/ ، |,/);
    const nats = (inv.national_id || '').split(/ ، |,/);
    return names.map((name, i) => ({
      name: name.trim(),
      national_id: (nats[i] || '').trim() || '—'
    }));
  }

  // Single employee fallback
  return [
    {
      name: inv.employee_name || (inv as any).employee?.name || '—',
      national_id: inv.national_id || (inv as any).employee?.national_id || '—'
    }
  ];
}
