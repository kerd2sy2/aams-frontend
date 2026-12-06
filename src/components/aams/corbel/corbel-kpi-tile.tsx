'use client';

import React, { useId, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { ArrowUpLeft, Info } from 'lucide-react';
import { BACK, EXPO, fillY, IN_OUT } from './corbel-styles';
import { CorbelCount } from './corbel-shell';

export function CorbelKpiTile({
  i,
  tone,
  label,
  tip,
  value,
  format,
  subText,
  moreLabel,
  onMore,
  children
}: {
  i: number;
  tone: 'sky' | 'mint' | 'lemon' | 'coral';
  label: string;
  tip: string;
  value: number;
  format?: (n: number) => string;
  subText: string;
  moreLabel: string;
  onMore?: () => void;
  children: ReactNode;
}) {
  return (
    <motion.article
      className={`cb-tile cb-${tone} grid min-w-0 gap-3 px-5 pb-4 pt-[18px]`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.08 + i * 0.07 }}
      whileHover={{ y: -3, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
    >
      <div className='cb-muted flex items-center justify-between gap-1.5 text-[13px] font-bold'>
        <span>{label}</span>
        <span title={tip} className='cb-faint'>
          <Info size={14} aria-hidden='true' />
        </span>
      </div>
      <div className='flex items-end justify-between gap-3'>
        <div className='grid min-w-0 gap-1'>
          <p className='whitespace-nowrap text-[28px] font-extrabold leading-[1.1] tracking-[-0.025em]'>
            <CorbelCount value={value} format={format} duration={1.15} delay={0.18} />
          </p>
          <p className='cb-faint truncate text-xs font-semibold'>{subText}</p>
        </div>
        <div
          className='hidden h-11 w-[84px] flex-none items-end justify-end sm:flex'
          aria-hidden='true'
        >
          {children}
        </div>
      </div>
      {onMore ? (
        <button
          type='button'
          onClick={onMore}
          className='cb-muted inline-flex w-full items-center justify-between gap-1.5 border-t border-dashed border-[var(--cb-line-2)] pt-2.5 text-xs font-bold hover:opacity-100'
        >
          <span>{moreLabel}</span>
          <ArrowUpLeft size={14} aria-hidden='true' />
        </button>
      ) : null}
    </motion.article>
  );
}

export function CorbelMiniBars({ values }: { values: number[] }) {
  const safe = values.length > 0 ? values : [1, 2, 3];
  const max = Math.max(...safe, 1);
  return (
    <span className='flex h-[42px] items-stretch gap-[5px]'>
      {safe.map((v, i) => (
        <span key={i} className='cb-well relative w-[13px] overflow-hidden rounded-[5px]'>
          <motion.span
            className='absolute inset-0 rounded-[5px]'
            style={{ background: i === safe.length - 1 ? 'var(--cb-primary)' : 'var(--cb-c2)' }}
            initial={{ y: '100%' }}
            animate={{ y: `${fillY(Math.max(v, max * 0.12), max)}%` }}
            transition={{ duration: 0.9, ease: EXPO, delay: 0.25 + i * 0.08 }}
          />
        </span>
      ))}
    </span>
  );
}

export function CorbelSpark({ values }: { values: number[] }) {
  const id = useId().replace(/:/g, '');
  const pts = values.length >= 2 ? values.slice(-8) : [0, 1, 2, 1, 3];
  const lo = Math.min(...pts) * 0.85;
  const hi = Math.max(...pts, lo + 1);
  const xy = pts.map(
    (v, i) =>
      [4 + i * (76 / Math.max(pts.length - 1, 1)), 34 - ((v - lo) / (hi - lo)) * 28] as const
  );
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const end = xy[xy.length - 1] ?? [80, 20];
  return (
    <svg viewBox='0 0 84 40' className='h-10 w-[84px] overflow-visible'>
      <defs>
        <linearGradient id={`${id}g`} x1='0' x2='0' y1='0' y2='1'>
          <stop offset='0' style={{ stopColor: 'var(--cb-c1)', stopOpacity: 0.28 }} />
          <stop offset='1' style={{ stopColor: 'var(--cb-c1)', stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <motion.path
        d={`${line} L80 40 L4 40 Z`}
        fill={`url(#${id}g)`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.45 }}
      />
      <motion.path
        d={line}
        fill='none'
        stroke='var(--cb-c1)'
        strokeWidth={2.2}
        strokeLinecap='round'
        strokeLinejoin='round'
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, ease: IN_OUT, delay: 0.25 }}
      />
      <motion.circle
        cx={end[0]}
        cy={end[1]}
        r={3.2}
        fill='var(--cb-surface)'
        stroke='var(--cb-c1)'
        strokeWidth={2.2}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.45, ease: BACK, delay: 0.9 }}
      />
    </svg>
  );
}

export function CorbelMiniRing({ share }: { share: number }) {
  const clamped = Math.max(0, Math.min(1, share));
  return (
    <span className='relative h-[46px] w-[46px]'>
      <svg viewBox='0 0 44 44' className='h-full w-full -rotate-90'>
        <circle cx='22' cy='22' r='17' fill='none' strokeWidth={5} stroke='var(--cb-well)' />
        <motion.circle
          cx='22'
          cy='22'
          r='17'
          fill='none'
          strokeWidth={5}
          stroke='var(--cb-c3)'
          strokeLinecap='round'
          initial={{ pathLength: 0 }}
          animate={{ pathLength: clamped }}
          transition={{ duration: 1.2, ease: IN_OUT, delay: 0.25 }}
        />
      </svg>
      <b className='absolute inset-0 grid place-items-center text-[11px] font-bold'>
        <CorbelCount
          value={clamped * 100}
          format={(n) => `${Math.round(n)}%`}
          duration={1.1}
          delay={0.25}
        />
      </b>
    </span>
  );
}

export function CorbelEqualiser({ values }: { values: number[] }) {
  const safe = values.length > 0 ? values : [0.4, 0.65, 0.5, 0.8, 0.6, 0.9, 0.75, 0.95];
  return (
    <span className='flex h-[42px] items-stretch gap-[3px]'>
      {safe.map((v, i) => (
        <span key={i} className='cb-well relative w-[5px] overflow-hidden rounded-[3px]'>
          <motion.span
            className='absolute inset-0 rounded-[3px]'
            style={{ background: i === safe.length - 1 ? 'var(--cb-primary)' : 'var(--cb-c2)' }}
            initial={{ y: '100%' }}
            animate={{ y: `${fillY(v, 1)}%` }}
            transition={{ duration: 0.85, ease: EXPO, delay: 0.25 + i * 0.04 }}
          />
        </span>
      ))}
    </span>
  );
}
