'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import {
  getAlignedDigits,
  getPlateLetterSlots,
  parsePlateComponents,
  toEnglishDigits
} from '@/lib/aams/plate-utils';

export interface SaudiPlateProps {
  plate?: string | null;
  digits?: string;
  letters?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  hidePlaceholders?: boolean;
}

const SIZE_CONFIG = {
  xs: { width: 132, height: 62, scale: 0.388 },
  sm: { width: 164, height: 76, scale: 0.482 },
  md: { width: 244, height: 114, scale: 0.718 },
  lg: { width: 296, height: 138, scale: 0.87 }
} as const;

export function SaudiPlate({
  plate,
  digits: digitsProp,
  letters: lettersProp,
  size = 'md',
  className,
  hidePlaceholders = false
}: SaudiPlateProps) {
  const parsed = plate ? parsePlateComponents(plate) : { digits: '', letters: '' };
  const rawDigits = digitsProp !== undefined ? digitsProp : parsed.digits;
  const rawLetters = lettersProp !== undefined ? lettersProp : parsed.letters;

  const englishDigits = toEnglishDigits(rawDigits);
  const { enArray, arArray, isEmptyDigits } = getAlignedDigits(englishDigits);
  const { arSlots, enSlots, isThreeLetters } = getPlateLetterSlots(rawLetters);
  const cfg = SIZE_CONFIG[size];

  return (
    <div
      dir='ltr'
      className={cn('relative inline-flex shrink-0 items-center justify-center select-none', className)}
      style={{ width: cfg.width, height: cfg.height }}
      aria-label={plate || `${englishDigits} ${rawLetters}`.trim() || 'Saudi license plate'}
    >
      <div
        className='flex shrink-0 overflow-hidden rounded-[12px] border-2 border-[#111827] bg-[#111827] p-[1px] shadow-sm dark:shadow-[0_6px_14px_rgba(0,0,0,0.45)]'
        style={{
          width: 340,
          minWidth: 340,
          height: 158,
          minHeight: 158,
          transform: `scale(${cfg.scale})`,
          transformOrigin: 'center center'
        }}
      >
        {/* Left 2x2 Quadrant Grid */}
        <div className='flex flex-1 flex-col'>
          {/* Top Row: Arabic Digits + Arabic Letters */}
          <div className='flex flex-1'>
            <div className='flex flex-[1.5] items-center justify-center rounded-[8px] border border-[#111827] bg-white px-1'>
              <div className='flex w-full items-center justify-center'>
                {arArray.map((d, i) => (
                  <span
                    key={`ar-d-${i}`}
                    className={cn(
                      'inline-flex w-[33px] items-center justify-center text-center text-[36px] leading-none font-black text-[#111827]',
                      isEmptyDigits && 'opacity-25'
                    )}
                  >
                    {isEmptyDigits ? (hidePlaceholders ? '' : '٠') : d}
                  </span>
                ))}
              </div>
            </div>

            <div
              className={cn(
                'flex items-center justify-center rounded-[8px] border border-[#111827] bg-white px-1',
                isThreeLetters ? 'flex-[1.15]' : 'flex-1'
              )}
            >
              <div className='flex w-full items-center justify-center gap-0.5'>
                {arSlots.map((ch, i) => (
                  <span
                    key={`ar-l-${i}`}
                    className={cn(
                      'inline-flex min-w-[28px] items-center justify-center text-center leading-none font-black text-[#111827]',
                      isThreeLetters ? 'text-[26px]' : 'text-[34px]',
                      !ch && 'opacity-25'
                    )}
                  >
                    {ch || (hidePlaceholders ? '' : 'ـ')}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Row: English Digits + English Letters */}
          <div className='flex flex-1'>
            <div className='flex flex-[1.5] items-center justify-center rounded-[8px] border border-[#111827] bg-white px-1'>
              <div className='flex w-full items-center justify-center'>
                {enArray.map((d, i) => (
                  <span
                    key={`en-d-${i}`}
                    className={cn(
                      'inline-flex w-[33px] items-center justify-center font-mono text-center text-[36px] leading-none font-black text-[#111827]',
                      isEmptyDigits && 'opacity-25'
                    )}
                  >
                    {isEmptyDigits ? (hidePlaceholders ? '' : '0') : d}
                  </span>
                ))}
              </div>
            </div>

            <div
              className={cn(
                'flex items-center justify-center rounded-[8px] border border-[#111827] bg-white px-1',
                isThreeLetters ? 'flex-[1.15]' : 'flex-1'
              )}
            >
              <div className='flex w-full items-center justify-center gap-0.5'>
                {enSlots.map((ch, i) => (
                  <span
                    key={`en-l-${i}`}
                    className={cn(
                      'inline-flex min-w-[28px] items-center justify-center font-mono text-center leading-none font-black text-[#111827]',
                      isThreeLetters ? 'text-[26px]' : 'text-[35px]',
                      !ch && 'opacity-25'
                    )}
                  >
                    {ch || (hidePlaceholders ? '' : '-')}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right KSA Sidebar */}
        <div className='flex w-[44px] shrink-0 items-center justify-center bg-[#111827]'>
          <div className='flex h-full w-full flex-col items-center justify-between rounded-[8px] border border-[#111827] bg-white px-[2px] py-[6px]'>
            <img
              src='/saudi_plate_emblem.svg'
              alt='KSA'
              className='h-[28px] w-[28px] object-contain'
              draggable={false}
            />
            <span className='text-[9.5px] leading-none font-black tracking-tight text-[#0f172a]'>
              السعودية
            </span>
            <div className='flex flex-col items-center justify-center gap-[2px]'>
              <span className='text-[13px] leading-[13px] font-black text-[#0f172a]'>K</span>
              <span className='text-[13px] leading-[13px] font-black text-[#0f172a]'>S</span>
              <span className='text-[13px] leading-[13px] font-black text-[#0f172a]'>A</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
