'use client';

import type { InvestigationResponse } from '@/types/aams';
import { Calendar, CreditCard, User, Users } from 'lucide-react';
import { formatDate, formatReportDate } from './public-doc-utils';

interface PublicDocEmployeeSectionProps {
  doc: InvestigationResponse;
  employees: Array<{ name: string; national_id: string }>;
  isReport: boolean;
  isGroupReport: boolean;
}

export function PublicDocEmployeeSection({
  doc: t,
  employees,
  isReport,
  isGroupReport
}: PublicDocEmployeeSectionProps) {
  if (isReport) {
    return (
      <div className='px-10 my-4 text-right' dir='rtl'>
        {isGroupReport ? (
          <div className='border-y border-slate-200/80 py-3 space-y-3'>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <div className='size-8 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                  <Users className='size-4' />
                </div>
                <span className='font-black text-slate-950 text-base'>
                  الموظفون المشمولون بالتقرير ({employees.length})
                </span>
              </div>
              <div className='flex items-center gap-2'>
                <div className='size-7 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                  <Calendar className='size-3.5' />
                </div>
                <span className='font-bold font-mono text-slate-900 text-sm sm:text-base'>
                  {formatReportDate(t.created_at)}
                </span>
              </div>
            </div>
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1'>
              {employees.map((emp, idx) => (
                <div
                  key={idx}
                  className='flex items-center justify-between py-1.5 px-3 rounded-lg border border-slate-200/60 text-xs sm:text-sm font-bold'
                >
                  <div className='flex items-center gap-2'>
                    <User className='size-3.5 text-[#f97316]' />
                    <span className='text-slate-950'>{emp.name}</span>
                  </div>
                  <div className='flex items-center gap-1.5 font-mono text-slate-600'>
                    <CreditCard className='size-3 text-slate-400' />
                    <span>{emp.national_id}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className='flex flex-wrap items-center justify-between border-y border-slate-200/80 py-3 gap-4'>
            <div className='flex items-center gap-2.5'>
              <div className='size-8 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                <User className='size-4' />
              </div>
              <span className='font-black text-slate-950 text-base'>
                {t.employee_name || (t as any).employee?.name || '—'}
              </span>
            </div>

            <div className='flex items-center gap-2.5'>
              <div className='size-8 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                <CreditCard className='size-4' />
              </div>
              <span className='font-bold font-mono text-slate-900 text-base tracking-wider'>
                {t.national_id || (t as any).employee?.national_id || '—'}
              </span>
            </div>

            <div className='flex items-center gap-2.5'>
              <div className='size-8 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                <Calendar className='size-4' />
              </div>
              <span className='font-bold font-mono text-slate-900 text-base'>
                {formatReportDate(t.created_at)}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (isGroupReport) {
    return (
      <div className='px-8 py-3 sm:px-12'>
        <div className='flex items-center justify-between mb-2'>
          <div className='flex items-center gap-2'>
            <span className='inline-block size-2.5 rounded-full bg-[#f97316]'></span>
            <h3 className='text-xs sm:text-sm font-black text-slate-950'>
              الموظفون المشمولون بهذا التقرير المجمع ({employees.length} موظفين):
            </h3>
          </div>
          <div className='flex items-center gap-2'>
            <span className='text-xs font-bold text-slate-500 font-mono'>
              تاريخ الإنشاء: {formatDate(t.created_at)}
            </span>
          </div>
        </div>

        <div className='overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 shadow-2xs'>
          <table className='w-full text-xs text-right border-collapse' dir='rtl'>
            <thead>
              <tr className='bg-slate-100/90 border-b border-slate-200 text-slate-700 font-black'>
                <th className='p-2.5 w-12 text-center'>#</th>
                <th className='p-2.5'>اسم الموظف / المندوب</th>
                <th className='p-2.5 font-mono'>رقم الهوية الوطنية / الإقامة</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-200/70'>
              {employees.map((emp, idx) => (
                <tr key={idx} className='hover:bg-slate-100/50 transition-colors'>
                  <td className='p-2.5 text-center font-bold text-slate-500 font-mono'>
                    {idx + 1}
                  </td>
                  <td className='p-2.5 font-black text-slate-900'>{emp.name}</td>
                  <td className='p-2.5 font-mono font-bold text-slate-700'>{emp.national_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className='px-8 py-3 sm:px-12'>
      <div className='flex items-center justify-between gap-6'>
        <div className='space-y-1.5 text-sm'>
          <div className='flex items-center gap-2'>
            <span className='text-xs text-slate-500 font-medium min-w-[75px]'>اسم الموظف:</span>
            <span className='font-bold text-slate-950'>
              {t.employee_name || (t as any).employee?.name || '—'}
            </span>
          </div>
          <div className='flex items-center gap-2'>
            <span className='text-xs text-slate-500 font-medium min-w-[75px]'>رقم الهوية:</span>
            <span className='font-mono font-bold text-slate-950 tracking-wider'>
              {t.national_id || (t as any).employee?.national_id || '—'}
            </span>
          </div>
          <div className='flex items-center gap-2'>
            <span className='text-xs text-slate-500 font-medium min-w-[75px]'>تاريخ الإنشاء:</span>
            <span className='font-mono font-bold text-slate-900'>{formatDate(t.created_at)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
