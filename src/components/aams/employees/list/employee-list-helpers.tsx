'use client';

import { useState } from 'react';
import { getEmployeeWorkStatus, isAbscondedOrResigned } from '@/lib/aams/employee-status';
import type { Employee } from '@/types/aams';

export type DepartmentFilter =
  | 'ALL'
  | 'DRIVER'
  | 'SUPERVISOR'
  | 'MECHANIC'
  | 'CLEANER'
  | 'ACCOUNTANT'
  | 'OWNER';

export type WorkStatusFilter = 'ALL' | 'ACTIVE' | 'UNAVAILABLE' | 'ABSCONDED_RESIGNED';

export interface BranchGroup {
  id: string;
  name: string;
  subtitle: string;
  isSupport?: boolean;
  employees: Employee[];
}

export const SUPPORT_ROLES = new Set(['SUPERVISOR', 'MECHANIC', 'CLEANER', 'WORKER']);

export function getWhatsAppURL(phone?: string | null, text?: string): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (!digits || digits.length < 8) return null;
  if (digits.startsWith('05') && digits.length === 10) digits = `966${digits.slice(1)}`;
  else if (digits.startsWith('5') && digits.length === 9) digits = `966${digits}`;
  else if (digits.startsWith('00')) digits = digits.slice(2);
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export function getAppVisual(appType?: string, appId?: string, fallbackLabel = '') {
  const raw = `${appType || ''} ${appId || ''}`.toLowerCase();
  if (raw.includes('keeta') || raw.includes('كيتا')) {
    return { label: 'كيتا', logo: '/keeta.png' };
  }
  if (raw.includes('ninja') || raw.includes('نينجا')) {
    return { label: 'نينجا', logo: '/ninja.png' };
  }
  if (raw.includes('hunger') || raw.includes('هنجر') || raw.includes('هنقر')) {
    return { label: 'هنقرستيشن', logo: '/hungerstation.png' };
  }
  if (raw.includes('toyou') || raw.includes('toyo') || raw.includes('تو يو')) {
    return { label: 'تو يو', logo: '/toyou.png' };
  }
  if (raw.includes('jahez') || raw.includes('جاهز')) {
    return { label: 'جاهز', logo: '' };
  }
  if (raw.includes('mrsool') || raw.includes('مرسول')) {
    return { label: 'مرسول', logo: '' };
  }
  if (raw.includes('shgardi') || raw.includes('شقردي')) {
    return { label: 'شقردي', logo: '' };
  }
  return { label: appType?.trim() || fallbackLabel, logo: '' };
}

export function compareKeys(a?: string | null, b?: string | null): number {
  const cleanA = (a || '').trim();
  const cleanB = (b || '').trim();
  if (!cleanA && !cleanB) return 0;
  if (!cleanA) return 1;
  if (!cleanB) return -1;
  const numA = parseInt(cleanA.replace(/\D/g, ''), 10);
  const numB = parseInt(cleanB.replace(/\D/g, ''), 10);
  if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
    return numA - numB;
  }
  return cleanA.localeCompare(cleanB, undefined, { numeric: true, sensitivity: 'base' });
}

export function sortEmployeesByKey(a: Employee, b: Employee): number {
  const aOut = isAbscondedOrResigned(a);
  const bOut = isAbscondedOrResigned(b);
  if (aOut !== bOut) return aOut ? 1 : -1;
  const keyComp = compareKeys(a.key_number, b.key_number);
  if (keyComp !== 0) return keyComp;
  return (a.name || '').localeCompare(b.name || '', 'ar');
}

export function WorkStatusBadge({ emp }: { emp: Employee }) {
  const ws = getEmployeeWorkStatus(emp);
  if (ws === 'ABSCONDED_RESIGNED') {
    return (
      <span className='inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'>
        هروب / استقالة
      </span>
    );
  }
  if (ws === 'SICK_LEAVE') {
    return (
      <span className='inline-flex items-center rounded-full border border-amber-300/70 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'>
        مريض / حادث
      </span>
    );
  }
  if (ws === 'DOC_ISSUE') {
    return (
      <span className='inline-flex items-center rounded-full border border-rose-300/70 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'>
        مشكلة رخصة / إقامة
      </span>
    );
  }
  return null;
}

export function DepartmentPill({ role }: { role?: string }) {
  const r = (role || 'DRIVER').toUpperCase();
  if (r === 'OWNER' || r === 'MANAGEMENT') {
    return (
      <span className='inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300'>
        إدارة
      </span>
    );
  }
  if (r === 'SUPERVISOR') {
    return (
      <span className='inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300'>
        مشرف
      </span>
    );
  }
  if (r === 'ACCOUNTANT') {
    return (
      <span className='inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'>
        حسابات
      </span>
    );
  }
  if (r === 'MECHANIC') {
    return (
      <span className='inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300'>
        ميكانيكي
      </span>
    );
  }
  if (r === 'CLEANER' || r === 'WORKER') {
    return (
      <span className='inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'>
        كلينر
      </span>
    );
  }
  return (
    <span className='inline-flex items-center rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground'>
      مندوب
    </span>
  );
}

export function EmployeeAvatar({ emp }: { emp: Employee }) {
  const [imgErr, setImgErr] = useState(false);
  return (
    <div className='bg-muted relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/80'>
      {emp.personal_image && !imgErr ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={emp.personal_image}
          alt={emp.name}
          referrerPolicy='no-referrer'
          className='size-full object-cover'
          onError={() => setImgErr(true)}
        />
      ) : (
        <span className='text-xs font-extrabold text-muted-foreground'>
          {(emp.name || 'م').slice(0, 2)}
        </span>
      )}
    </div>
  );
}
