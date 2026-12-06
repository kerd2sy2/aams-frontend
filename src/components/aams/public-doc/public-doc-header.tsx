'use client';

import { QRCodeImage } from '@/components/aams/employee-codes';
import { TEMPLATES } from './public-doc-utils';

interface PublicDocHeaderProps {
  brandLogo: string;
  isReport: boolean;
  docType: string;
  docUrl: string;
}

export function PublicDocWatermark({ brandLogo }: { brandLogo: string }) {
  return (
    <div
      className='absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden select-none'
      aria-hidden='true'
    >
      <div className='flex flex-col items-center justify-center opacity-[0.08]'>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={brandLogo} alt='' className='w-32 h-32 object-contain' />
        <span className='text-6xl sm:text-7xl font-black tracking-[0.16em] text-slate-950 font-sans leading-none mt-3 pl-[0.16em] block'>
          AAMS
        </span>
        <span className='text-2xl sm:text-3xl font-black tracking-[0.38em] text-slate-700 font-sans leading-none mt-2 pl-[0.38em] uppercase block'>
          LOGISTICS
        </span>
      </div>
    </div>
  );
}

export function PublicDocHeader({ brandLogo, isReport, docType, docUrl }: PublicDocHeaderProps) {
  return (
    <>
      {/* Top Accent Line */}
      {isReport ? (
        <div className='flex h-3 w-full shrink-0 gap-1.5' dir='ltr'>
          <div className='h-full w-[18%] bg-[#e25b29]'></div>
          <div className='h-full w-[82%] bg-[#1a1a1a]'></div>
        </div>
      ) : (
        <div className='flex h-2.5 w-full shrink-0' dir='rtl'>
          <div className='h-full w-1/4 bg-[#f97316]'></div>
          <div className='h-full w-3/4 bg-slate-950'></div>
        </div>
      )}

      {/* Header */}
      {isReport ? (
        <div className='flex items-center justify-between px-8 pt-4 pb-2' dir='rtl'>
          <div className='flex items-center gap-3 shrink-0' dir='ltr'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={brandLogo}
              alt='AAMS LOGISTICS'
              className='h-14 w-auto object-contain shrink-0'
            />
            <div className='flex flex-col items-stretch justify-center select-none text-center min-w-[80px]'>
              <span className='text-[22px] font-black tracking-[0.16em] text-slate-950 font-sans leading-none pl-[0.16em] block'>
                AAMS
              </span>
              <span className='text-[8px] font-black tracking-[0.38em] text-slate-700 font-sans leading-none mt-1 pl-[0.38em] uppercase block'>
                LOGISTICS
              </span>
            </div>
          </div>

          {/* Clickable QR Code */}
          {docUrl && (
            <a
              href={docUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='flex flex-col items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105'
              title='انقر للانتقال إلى الوثيقة'
            >
              <QRCodeImage value={docUrl} size={68} />
            </a>
          )}
        </div>
      ) : (
        <div className='px-6 pb-2 pt-3 sm:px-10' dir='rtl'>
          <div className='flex items-center justify-between gap-4 pb-1'>
            <div className='flex items-center gap-3 shrink-0' dir='ltr'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={brandLogo}
                alt='AAMS LOGISTICS'
                className='h-12 w-auto object-contain shrink-0'
              />
              <div className='flex flex-col items-stretch justify-center select-none text-center min-w-[76px]'>
                <span className='text-[20px] font-black tracking-[0.16em] text-slate-950 font-sans leading-none pl-[0.16em] block'>
                  AAMS
                </span>
                <span className='text-[7.5px] font-black tracking-[0.37em] text-slate-700 font-sans leading-none mt-1 pl-[0.37em] uppercase block'>
                  LOGISTICS
                </span>
              </div>
            </div>

            {/* Clickable QR Code */}
            <a
              href={docUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='flex flex-col items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105'
              title='انقر للانتقال إلى الوثيقة'
            >
              <QRCodeImage value={docUrl} size={68} />
            </a>
          </div>
        </div>
      )}

      {/* Document Title */}
      {isReport ? (
        <div className='text-center my-3'>
          <h1 className='text-xl sm:text-2xl font-black tracking-wide text-slate-950 inline-block border-b-2 border-[#f97316] pb-1 px-10'>
            تقرير مشرف
          </h1>
        </div>
      ) : (
        <div className='text-center my-3'>
          <h1 className='text-xl sm:text-2xl font-black tracking-wide text-slate-950 inline-block border-b-2 border-[#f97316] pb-1 px-8'>
            {TEMPLATES[docType] || 'تقرير رسمي'}
          </h1>
        </div>
      )}
    </>
  );
}
