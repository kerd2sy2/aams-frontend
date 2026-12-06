'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { EXPO, fillY } from './corbel-styles';

export function CorbelLensBarChart({
  data,
  unitLabel = 'طلب',
  avgLabel = 'المتوسط',
  distanceUnit = 'كم',
  fuelUnit = 'ر.س',
  accentGradient = 'linear-gradient(180deg, #ff8d4c 0%, #e15200 100%)',
  accentShadow = 'none',
  externalActiveIndex = null,
  focusedSeries: controlledSeries,
  onFocusedSeriesChange
}: {
  data: { label: string; fullLabel?: string; value: number; distance?: number; fuel?: number }[];
  unitLabel?: string;
  avgLabel?: string;
  distanceUnit?: string;
  fuelUnit?: string;
  accentGradient?: string;
  accentShadow?: string;
  externalActiveIndex?: number | null;
  focusedSeries?: 'all' | 'orders' | 'distance' | 'fuel';
  onFocusedSeriesChange?: (next: 'all' | 'orders' | 'distance' | 'fuel') => void;
}) {
  const safeData = data.length > 0 ? data : [{ label: '—', fullLabel: '—', value: 0 }];
  const latestNonZeroIdx = (() => {
    for (let i = safeData.length - 1; i >= 0; i--) {
      if ((safeData[i]?.value ?? 0) > 0) return i;
    }
    return safeData.length - 1;
  })();
  const [pinned, setPinned] = useState(latestNonZeroIdx);
  const [shown, setShown] = useState(latestNonZeroIdx);
  const [isFocusedDay, setIsFocusedDay] = useState(false);
  const [internalSeries, setInternalSeries] = useState<'all' | 'orders' | 'distance' | 'fuel'>(
    'all'
  );
  const focusedSeries = controlledSeries ?? internalSeries;
  const colsRef = useRef<HTMLDivElement>(null);

  const toggleSeries = (s: 'orders' | 'distance' | 'fuel') => {
    const next = focusedSeries === s ? 'all' : s;
    setInternalSeries(next);
    onFocusedSeriesChange?.(next);
  };

  useEffect(() => {
    setPinned(latestNonZeroIdx);
    setShown(latestNonZeroIdx);
    setIsFocusedDay(false);
  }, [latestNonZeroIdx, safeData.length]);

  const maxRaw = Math.max(...safeData.map((d) => d.value), 10);
  const max = Math.ceil(maxRaw / 10) * 10 || 10;
  const maxDist = Math.max(...safeData.map((d) => d.distance ?? 0), 10);
  const maxFuel = Math.max(...safeData.map((d) => d.fuel ?? 0), 10);
  const nonZeroDays = safeData.filter((d) => d.value > 0);
  const avg =
    nonZeroDays.length > 0 ? nonZeroDays.reduce((s, d) => s + d.value, 0) / nonZeroDays.length : 0;
  const hasExternal =
    typeof externalActiveIndex === 'number' &&
    externalActiveIndex >= 0 &&
    externalActiveIndex < safeData.length;
  const activeIdx = hasExternal ? externalActiveIndex : Math.min(shown, safeData.length - 1);
  const effectiveFocused = hasExternal || isFocusedDay;
  const active = safeData[activeIdx] ?? {
    label: '',
    fullLabel: '',
    value: 0,
    distance: 0,
    fuel: 0
  };
  const H = 300;

  const nearest = (x: number) => {
    const box = colsRef.current?.getBoundingClientRect();
    if (!box || !box.width) return activeIdx;
    return Math.max(
      0,
      Math.min(safeData.length - 1, Math.floor(((x - box.left) / box.width) * safeData.length))
    );
  };

  const isDense = safeData.length > 16;

  return (
    <div className='flex min-h-0 flex-1 flex-col justify-between gap-2.5'>
      <div
        className='flex min-h-0 w-full flex-1 flex-col overflow-x-auto overscroll-x-contain'
        dir='ltr'
      >
        <div
          className={`relative flex min-h-0 flex-1 flex-col pt-3 pb-8 ${isDense ? 'min-w-[880px]' : ''}`}
        >
          <div className='relative min-h-[220px] flex-1'>
            <div className='absolute inset-0 flex flex-col justify-between' aria-hidden='true'>
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className='relative h-0 pl-12'>
                  <div className='border-t border-dashed border-[var(--cb-line-2)]' />
                  <span className='cb-faint absolute -top-2 left-0 w-10 text-right font-mono text-[11px] font-semibold tabular-nums'>
                    {Math.round(max * (1 - i / 4))}
                  </span>
                </div>
              ))}
            </div>

            {avg > 0 && (
              <motion.div
                className='pointer-events-none absolute left-12 right-0 top-0 z-[2] h-0 border-t-[1.5px] border-dashed border-[var(--cb-c4)]'
                initial={{ opacity: 0, y: H }}
                animate={{ opacity: 1, y: H * (1 - avg / max) }}
                transition={{ duration: 0.9, ease: EXPO }}
                aria-hidden='true'
              >
                <span className='absolute -top-[22px] right-0 rounded-full bg-[var(--cb-sea-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--cb-sea)]'>
                  {avgLabel}: {Math.round(avg).toLocaleString('en-US')}
                </span>
              </motion.div>
            )}

            <div
              ref={colsRef}
              className='absolute inset-y-0 left-12 right-0 grid'
              style={{ gridTemplateColumns: `repeat(${safeData.length}, minmax(0, 1fr))` }}
              onPointerMove={(e) => {
                if (e.pointerType === 'mouse') {
                  setIsFocusedDay(true);
                  const idx = nearest(e.clientX);
                  if (idx !== shown) setShown(idx);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') {
                  setShown(pinned);
                  setIsFocusedDay(false);
                }
              }}
              onClick={(e) => {
                const idx = nearest(e.clientX);
                setPinned(idx);
                setShown(idx);
                setIsFocusedDay(true);
              }}
            >
              {/* Soft Column Backdrop on Selected Day */}
              <motion.div
                className='pointer-events-none absolute inset-y-0 left-0 z-0 flex justify-center'
                style={{ width: `calc(100% / ${safeData.length})` }}
                animate={{ x: `${activeIdx * 100}%`, opacity: effectiveFocused ? 1 : 0.45 }}
                transition={{ duration: 0.3, ease: EXPO }}
                aria-hidden='true'
              >
                <span className='h-full w-[88%] rounded-xl bg-foreground/[0.04] dark:bg-white/[0.05]' />
              </motion.div>

              {safeData.map((item, i) => {
                const isActive = i === activeIdx;
                const baseOpacity = isActive ? (effectiveFocused ? 1 : 0.85) : 0.45;
                const seriesOpacity = (s: 'orders' | 'distance' | 'fuel') => {
                  if (focusedSeries === 'all') return baseOpacity;
                  if (focusedSeries === s) return isActive ? 1 : 0.82;
                  return 0.12;
                };
                const distVal = item.distance ?? 0;
                const fuelVal = item.fuel ?? 0;

                return (
                  <button
                    key={`${item.label}-${i}`}
                    type='button'
                    onFocus={() => {
                      setShown(i);
                      setIsFocusedDay(true);
                    }}
                    onBlur={() => {
                      setShown(pinned);
                      setIsFocusedDay(false);
                    }}
                    className='group relative z-[1] flex h-full cursor-pointer items-end justify-center gap-[3px] px-0.5'
                  >
                    {/* Bar 1: Orders (Orange) */}
                    <span className='relative h-full w-[min(10px,28%)] overflow-hidden rounded-t-md rounded-b-xs'>
                      <motion.span
                        className='absolute inset-0 rounded-t-md rounded-b-xs'
                        style={{
                          background: accentGradient,
                          boxShadow:
                            isActive && (isFocusedDay || focusedSeries === 'orders')
                              ? accentShadow
                              : 'none'
                        }}
                        initial={{ y: '100%', opacity: 0.3 }}
                        animate={{
                          y: `${fillY(item.value, max)}%`,
                          opacity: seriesOpacity('orders')
                        }}
                        transition={{ duration: 0.45, ease: EXPO }}
                      />
                    </span>

                    {/* Bar 2: Distance (Purple) */}
                    <span className='relative h-full w-[min(10px,28%)] overflow-hidden rounded-t-md rounded-b-xs'>
                      <motion.span
                        className='absolute inset-0 rounded-t-md rounded-b-xs'
                        style={{
                          background: 'linear-gradient(180deg, #a78bfa 0%, #7c3aed 100%)'
                        }}
                        initial={{ y: '100%', opacity: 0.3 }}
                        animate={{
                          y: `${fillY(distVal, maxDist)}%`,
                          opacity: seriesOpacity('distance')
                        }}
                        transition={{ duration: 0.45, ease: EXPO }}
                      />
                    </span>

                    {/* Bar 3: Fuel (Amber) */}
                    <span className='relative h-full w-[min(10px,28%)] overflow-hidden rounded-t-md rounded-b-xs'>
                      <motion.span
                        className='absolute inset-0 rounded-t-md rounded-b-xs'
                        style={{
                          background: 'linear-gradient(180deg, #fbbf24 0%, #d97706 100%)'
                        }}
                        initial={{ y: '100%', opacity: 0.3 }}
                        animate={{
                          y: `${fillY(fuelVal, maxFuel)}%`,
                          opacity: seriesOpacity('fuel')
                        }}
                        transition={{ duration: 0.45, ease: EXPO }}
                      />
                    </span>

                    <span
                      className={`absolute -bottom-[28px] whitespace-nowrap font-mono text-[11px] tabular-nums transition-colors ${
                        isActive
                          ? 'rounded-md bg-[#212121] px-1.5 py-0.5 font-extrabold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                          : 'cb-faint font-semibold'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Indicator Bar — Click any of the 3 colored squares to isolate that series */}
      <div className='flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-border/60 pt-3 text-xs'>
        <span className='font-mono font-bold text-muted-foreground' dir='ltr'>
          {active.fullLabel || active.label}
        </span>

        <span className='text-border'>|</span>

        <button
          type='button'
          onClick={() => toggleSeries('orders')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 transition-opacity ${
            focusedSeries === 'all' || focusedSeries === 'orders'
              ? 'opacity-100'
              : 'opacity-35 hover:opacity-75'
          }`}
        >
          <span className='size-2.5 shrink-0 rounded-[3px] bg-[#e15200]' />
          <span className='font-mono text-sm font-black tabular-nums text-foreground'>
            {active.value.toLocaleString('en-US')}
          </span>
          <span className='text-xs font-bold text-[#e15200] dark:text-[#ff8d4c]'>{unitLabel}</span>
        </button>

        <button
          type='button'
          onClick={() => toggleSeries('distance')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 transition-opacity ${
            focusedSeries === 'all' || focusedSeries === 'distance'
              ? 'opacity-100'
              : 'opacity-35 hover:opacity-75'
          }`}
        >
          <span className='size-2.5 shrink-0 rounded-[3px] bg-[#7c3aed]' />
          <span className='font-mono text-sm font-black tabular-nums text-foreground'>
            {Math.round(active.distance ?? 0).toLocaleString('en-US')}
          </span>
          <span className='text-xs font-bold text-purple-600 dark:text-purple-400'>
            {distanceUnit}
          </span>
        </button>

        <button
          type='button'
          onClick={() => toggleSeries('fuel')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 transition-opacity ${
            focusedSeries === 'all' || focusedSeries === 'fuel'
              ? 'opacity-100'
              : 'opacity-35 hover:opacity-75'
          }`}
        >
          <span className='size-2.5 shrink-0 rounded-[3px] bg-[#d97706]' />
          <span className='font-mono text-sm font-black tabular-nums text-foreground'>
            {Math.round(active.fuel ?? 0).toLocaleString('en-US')}
          </span>
          <span className='text-xs font-bold text-amber-600 dark:text-amber-400'>{fuelUnit}</span>
        </button>
      </div>
    </div>
  );
}
