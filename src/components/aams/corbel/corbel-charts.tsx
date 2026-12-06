'use client';

import React, { useEffect, useId, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform
} from 'motion/react';
import { IN_OUT } from './corbel-styles';
import { CorbelCount } from './corbel-shell';

export { CorbelLensBarChart } from './corbel-lens-bar-chart';

const TICKS = 31;
const GAUGE_ARC = 'M30 125 A90 90 0 0 1 210 125';
const TICK_LINES = Array.from({ length: TICKS }, (_, i) => {
  const a = Math.PI - (i / (TICKS - 1)) * Math.PI;
  const r1 = 104;
  const r2 = i % 5 === 0 ? 113 : 109;
  return {
    x1: 120 + r1 * Math.cos(a),
    y1: 125 - r1 * Math.sin(a),
    x2: 120 + r2 * Math.cos(a),
    y2: 125 - r2 * Math.sin(a)
  };
});

export function CorbelGauge({ score, subtitle }: { score: number; subtitle?: string }) {
  const id = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const v = useMotionValue(0);
  useEffect(() => {
    if (reduce) {
      v.set(clamped);
      return;
    }
    const c = animate(v, clamped, { duration: 1.4, delay: 0.25, ease: IN_OUT });
    return () => c.stop();
  }, [clamped, reduce, v]);
  const len = useTransform(v, (x) => x / 100);
  const kx = useTransform(v, (x) => 120 + 90 * Math.cos(Math.PI - (x / 100) * Math.PI));
  const ky = useTransform(v, (x) => 125 - 90 * Math.sin(Math.PI - (x / 100) * Math.PI));
  const txt = useTransform(v, (x) => `${Math.round(x)}%`);
  const [lit, setLit] = useState(-1);
  useMotionValueEvent(v, 'change', (x) => {
    const n = x > 0.5 ? Math.round((x / 100) * (TICKS - 1)) : -1;
    setLit((p) => (p === n ? p : n));
  });

  return (
    <div className='relative mx-auto mt-1 w-full max-w-[270px]'>
      <svg
        viewBox='0 0 240 136'
        className='block h-auto w-full overflow-visible'
        role='img'
        aria-label={`${clamped}%`}
      >
        <defs>
          <linearGradient id={`${id}g`} x1='0' x2='1' y1='0' y2='0'>
            <stop offset='0' style={{ stopColor: 'var(--cb-c2)' }} />
            <stop offset='.55' style={{ stopColor: 'var(--cb-c1)' }} />
            <stop offset='1' style={{ stopColor: 'var(--cb-c4)' }} />
          </linearGradient>
        </defs>
        <g>
          {TICK_LINES.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke='var(--cb-primary)'
              strokeWidth={2}
              strokeLinecap='round'
              style={{ opacity: i <= lit ? 0.88 : 0.16, transition: 'opacity .25s' }}
            />
          ))}
        </g>
        <path
          d={GAUGE_ARC}
          fill='none'
          stroke='var(--cb-well)'
          strokeWidth={16}
          strokeLinecap='round'
        />
        <motion.path
          d={GAUGE_ARC}
          fill='none'
          stroke={`url(#${id}g)`}
          strokeWidth={16}
          strokeLinecap='round'
          style={{ pathLength: len }}
        />
        <motion.circle
          r={10}
          cx={kx}
          cy={ky}
          fill='var(--cb-surface)'
          stroke='var(--cb-primary)'
          strokeWidth={3}
        />
        <motion.circle r={4} cx={kx} cy={ky} fill='var(--cb-primary)' />
      </svg>
      <div className='absolute inset-x-0 bottom-0 grid justify-items-center gap-0.5'>
        <motion.b className='text-[36px] font-extrabold leading-none tracking-[-0.03em]'>
          {txt}
        </motion.b>
        {subtitle ? <small className='cb-faint text-xs font-semibold'>{subtitle}</small> : null}
      </div>
    </div>
  );
}

const GAP = 1.6;

export function CorbelDonut({
  total,
  totalLabel,
  parts,
  hideTotalHeader = false
}: {
  total: number;
  totalLabel: string;
  parts: { label: string; value: number; color?: string; onClick?: () => void }[];
  hideTotalHeader?: boolean;
}) {
  const [focus, setFocus] = useState(-1);
  const partsSum = parts.reduce((s, p) => s + Math.max(0, p.value), 0);
  const safeTotal = Math.max(total, partsSum, 1);
  const pcts = (() => {
    if (partsSum <= 0) return parts.map(() => 0);
    const raw = parts.map((p) => (Math.max(0, p.value) / safeTotal) * 100);
    const floored = raw.map((r) => Math.floor(r));
    const targetSum = Math.round((partsSum / safeTotal) * 100);
    let remaining = Math.max(0, targetSum - floored.reduce((s, f) => s + f, 0));
    const order = parts
      .map((p, i) => ({ i, frac: raw[i] - floored[i], val: p.value }))
      .filter((x) => x.val > 0)
      .sort((a, b) => b.frac - a.frac || b.val - a.val);
    for (let k = 0; k < order.length && remaining > 0; k++) {
      floored[order[k].i] += 1;
      remaining -= 1;
    }
    return floored;
  })();
  let acc = 0;
  const segs = parts.map((p) => {
    const len = (p.value / safeTotal) * 100;
    const out = { start: acc, len };
    acc += len;
    return out;
  });
  const big = parts.reduce((b, p, j) => (p.value > (parts[b]?.value ?? 0) ? j : b), 0);
  const activeIdx = focus < 0 ? big : focus;
  const active = parts[activeIdx];

  return (
    <div className='grid grid-cols-1 items-center gap-5 sm:grid-cols-[minmax(0,1fr)_172px]'>
      <div className='min-w-0'>
        {!hideTotalHeader && (
          <div className='mb-3.5 flex items-baseline gap-2'>
            <p className='font-mono text-[28px] font-extrabold leading-[1.1] tracking-[-0.025em] tabular-nums'>
              <CorbelCount value={total} duration={1.1} />
            </p>
            <p className='cb-faint text-xs font-semibold'>{totalLabel}</p>
          </div>
        )}
        <ul className='m-0 grid list-none gap-1.5 p-0'>
          {parts.map((part, i) => {
            const color = part.color ?? `var(--cb-c${i + 1})`;
            const pct = pcts[i] ?? 0;
            const isFocused = focus === i;
            const isDimmed = focus >= 0 && focus !== i;
            return (
              <li key={part.label}>
                <button
                  type='button'
                  onPointerEnter={() => setFocus(i)}
                  onPointerLeave={() => setFocus(-1)}
                  onClick={() => {
                    if (part.onClick) {
                      part.onClick();
                    } else {
                      setFocus((f) => (f === i ? -1 : i));
                    }
                  }}
                  className={`flex min-h-10 w-full cursor-pointer touch-manipulation items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition-all active:scale-[0.99] ${
                    isFocused
                      ? 'border-border bg-muted/70 shadow-[0_1px_4px_-2px_rgba(0,0,0,0.08)]'
                      : 'border-border/50 bg-muted/25 hover:border-border/80 hover:bg-muted/55'
                  } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
                >
                  <i
                    className='h-2.5 w-2.5 flex-none rounded-full ring-2 ring-background'
                    style={{ background: color }}
                  />
                  <span className='flex-1 truncate text-start text-[12.5px] font-bold text-foreground'>
                    {part.label}
                  </span>
                  <span className='inline-flex items-baseline gap-1.5 tabular-nums'>
                    <b className='font-mono text-[13px] font-extrabold text-foreground'>
                      {part.value.toLocaleString('en-US')}
                    </b>
                    <span className='min-w-[30px] text-end font-mono text-[11px] font-semibold text-muted-foreground'>
                      {pct}%
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className='relative mx-auto aspect-square w-[168px]'>
        <svg viewBox='0 0 160 160' className='block h-full w-full overflow-visible'>
          <circle cx='80' cy='80' r='62' fill='none' stroke='var(--cb-well)' strokeWidth={18} />
          {segs.map((s, i) => {
            const color = parts[i]?.color ?? `var(--cb-c${i + 1})`;
            const visibleLen = s.len > 0 ? Math.max(0.8, s.len - GAP) : 0;
            return (
              <motion.circle
                key={i}
                cx='80'
                cy='80'
                r='62'
                fill='none'
                strokeWidth={focus === i ? 21 : 18}
                stroke={color}
                className='cursor-pointer'
                onPointerEnter={() => setFocus(i)}
                onPointerLeave={() => setFocus(-1)}
                onClick={() => {
                  const target = parts[i];
                  if (target?.onClick) {
                    target.onClick();
                  } else {
                    setFocus((f) => (f === i ? -1 : i));
                  }
                }}
                initial={{ pathLength: 0, rotate: -90 }}
                animate={{
                  pathLength: visibleLen / 100,
                  rotate: -90 + (s.start + GAP / 2) * 3.6,
                  opacity: focus < 0 || focus === i ? 1 : 0.3,
                  scale: focus === i ? 1.03 : 1
                }}
                transition={{ duration: 0.75, ease: IN_OUT }}
                style={{ originX: '50%', originY: '50%' }}
              />
            );
          })}
        </svg>
        <div className='pointer-events-none absolute inset-0 grid place-content-center px-4 text-center'>
          <b className='font-mono text-[24px] font-extrabold leading-none tabular-nums'>
            <CorbelCount
              value={pcts[activeIdx] ?? 0}
              format={(n) => `${Math.round(n)}%`}
              duration={0.6}
            />
          </b>
          <small className='cb-faint mt-1.5 max-w-[100px] truncate text-[11px] font-bold'>
            {active?.label}
          </small>
        </div>
      </div>
    </div>
  );
}
