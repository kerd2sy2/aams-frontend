'use client';

import React, { useEffect, type ReactNode } from 'react';
import {
  animate,
  motion,
  MotionConfig,
  useMotionValue,
  useReducedMotion,
  useTransform
} from 'motion/react';
import { Check } from 'lucide-react';
import {
  CORBEL_PALETTES,
  CORBEL_STYLE,
  EXPO,
  type CorbelPalette,
  type CorbelTheme
} from './corbel-styles';

export function CorbelShell({
  palette,
  theme,
  dir = 'rtl',
  children
}: {
  palette: CorbelPalette;
  theme: CorbelTheme;
  dir?: 'rtl' | 'ltr';
  children: ReactNode;
}) {
  return (
    <MotionConfig reducedMotion='user'>
      <div
        dir={dir}
        data-theme={theme}
        data-palette={palette}
        className='cb relative isolate w-full min-w-0 overflow-hidden rounded-3xl p-4 sm:p-6'
      >
        <style>{CORBEL_STYLE}</style>
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-3xl opacity-75'
        >
          <div
            className='absolute -left-24 -top-24 h-80 w-80 rounded-full blur-[70px]'
            style={{ background: 'radial-gradient(closest-side, var(--cb-mesh-a), transparent)' }}
          />
          <div
            className='absolute -bottom-24 -right-24 h-96 w-96 rounded-full blur-[80px]'
            style={{ background: 'radial-gradient(closest-side, var(--cb-mesh-b), transparent)' }}
          />
          <div
            className='absolute right-16 -top-16 h-64 w-64 rounded-full blur-[70px]'
            style={{ background: 'radial-gradient(closest-side, var(--cb-mesh-c), transparent)' }}
          />
        </div>
        {children}
      </div>
    </MotionConfig>
  );
}

export function CorbelCount({
  value,
  format = (n) => Math.round(n).toLocaleString('en-US'),
  duration = 1.1,
  delay = 0,
  className
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration, delay, ease: [0.33, 1, 0.68, 1] });
    return () => c.stop();
  }, [value, duration, delay, reduce, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

export function CorbelOdometer({ value }: { value: number }) {
  const s = Math.round(value).toLocaleString('en-US');
  return (
    <span
      className='inline-flex h-[1.3em] overflow-hidden leading-[1.3]'
      dir='ltr'
      aria-hidden='true'
    >
      {[...s].map((ch, i) =>
        /\d/.test(ch) ? (
          <span
            key={s.length - i}
            className='inline-block h-[1.3em] w-[.62em] overflow-hidden text-center'
          >
            <motion.span
              className='flex flex-col'
              initial={false}
              animate={{ y: `${-Number(ch) * 1.3}em` }}
              transition={{ duration: 0.85, ease: EXPO }}
            >
              {'0123456789'.split('').map((d) => (
                <span key={d} className='h-[1.3em]'>
                  {d}
                </span>
              ))}
            </motion.span>
          </span>
        ) : (
          <span key={`s${s.length - i}`}>{ch}</span>
        )
      )}
    </span>
  );
}

export function CorbelPalettePicker({
  value,
  onChange
}: {
  value: CorbelPalette;
  onChange: (p: CorbelPalette) => void;
}) {
  return (
    <div className='flex flex-wrap items-center gap-1.5 rounded-full bg-[var(--cb-glass-2)] p-1 shadow-[inset_0_0_0_1px_var(--cb-line)]'>
      {CORBEL_PALETTES.map((p) => {
        const active = p.id === value;
        return (
          <button
            key={p.id}
            type='button'
            onClick={() => onChange(p.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold transition-all ${
              active
                ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-xs'
                : 'cb-muted hover:text-[var(--cb-text)]'
            }`}
          >
            <span className='grid h-3.5 w-3.5 grid-cols-2 overflow-hidden rounded-full ring-1 ring-black/10'>
              {p.sw.map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
            </span>
            <span>{p.label}</span>
            {active ? <Check size={11} strokeWidth={3} /> : null}
          </button>
        );
      })}
    </div>
  );
}
