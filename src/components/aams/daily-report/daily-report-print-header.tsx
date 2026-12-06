'use client';

import React from 'react';
import { Calendar } from 'lucide-react';
import { QRCodeImage } from '@/components/aams/employee-codes';
import { formatArabicDate } from './daily-report-utils';

interface DailyReportPrintHeaderProps {
  brandName: string;
  brandLogo: string;
  selectedDate: string;
  directReportUrl: string;
}

export function DailyReportPrintHeader({
  brandName,
  brandLogo,
  selectedDate,
  directReportUrl
}: DailyReportPrintHeaderProps) {
  return (
    <div className='hidden rounded-xl border border-border bg-[#212121] p-4 text-white print:block'>
      <div className='flex items-center justify-between gap-4'>
        <div className='flex items-center gap-3.5 text-start'>
          {brandLogo && (
            <img
              src={brandLogo}
              alt={brandName}
              className='h-12 w-auto max-w-[50px] shrink-0 rounded-xl bg-white/10 p-1 object-contain'
            />
          )}
          <div>
            <h1 className='text-lg font-black tracking-wide text-white'>{brandName}</h1>
            <div className='mt-1 flex items-center gap-2'>
              <span className='rounded-full border border-[#ff8d4c]/40 bg-[#ff8d4c]/15 px-2.5 py-0.5 text-xs font-bold text-[#ff8d4c]'>
                تقرير المشرف اليومي
              </span>
              <span className='flex items-center gap-1 text-xs font-medium text-white/75'>
                <Calendar className='size-3.5 text-[#ff8d4c]' />
                {formatArabicDate(selectedDate)}
              </span>
            </div>
          </div>
        </div>

        <div className='flex shrink-0 items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 p-2'>
          <div className='rounded-lg bg-white p-1'>
            <QRCodeImage value={directReportUrl} size={52} />
          </div>
          <div className='pe-1 text-start leading-tight'>
            <span className='block font-mono text-[10px] text-white/75'>DATE: {selectedDate}</span>
            <span className='block font-mono text-[9px] font-bold text-[#ff8d4c]'>
              DAILY SHIFT REPORT
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
