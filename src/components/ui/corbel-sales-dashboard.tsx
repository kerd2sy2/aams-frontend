'use client';

import React, { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  animate,
  motion,
  MotionConfig,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform
} from 'motion/react';
import { ArrowUpLeft, Check, Info } from 'lucide-react';

export type CorbelPalette = 'aams' | 'pastel' | 'ocean' | 'sage' | 'mono';
export type CorbelTheme = 'light' | 'dark';

const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
const BACK: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const CORBEL_PALETTES: { id: CorbelPalette; label: string; sw: string[] }[] = [
  { id: 'aams', label: 'AAMS', sw: ['#e15200', '#ff8d4c', '#ffe2ce', '#141416'] },
  { id: 'pastel', label: 'Pastel', sw: ['#a9d2f1', '#a7e1ca', '#f1e08f', '#f6b4a3'] },
  { id: 'ocean', label: 'Ocean', sw: ['#173f5f', '#9fcbef', '#9fdce0', '#8fc6d6'] },
  { id: 'sage', label: 'Sage', sw: ['#234a3a', '#bfe0c4', '#ece2a8', '#e9c9a7'] },
  { id: 'mono', label: 'Mono', sw: ['#121212', '#ffffff', '#e2e2de', '#a6a6a1'] }
];

const fillY = (v: number, max: number) => (max <= 0 ? 100 : (1 - Math.min(1, v / max)) * 100);

export const CORBEL_STYLE = `
.cb{
  --cb-bg:transparent;--cb-mesh-a:#bcd9f2;--cb-mesh-b:#bfe6d6;--cb-mesh-c:#f6cfc7;
  --cb-glass:rgba(255,255,255,.68);--cb-glass-2:rgba(255,255,255,.82);--cb-glass-3:rgba(255,255,255,.94);--cb-rim:rgba(20,32,42,.08);
  --cb-float:#fbfcfd;--cb-surface:#fbfcfd;--cb-surface-2:rgba(255,255,255,.55);
  --cb-well:rgba(20,32,42,.06);--cb-line:rgba(20,32,42,.09);--cb-line-2:rgba(20,32,42,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.75) inset,0 20px 44px -28px rgba(28,60,82,.22);
  --cb-shadow-pop:0 20px 50px -18px rgba(20,40,56,.28),0 2px 6px rgba(20,40,56,.08);
  --cb-text:#14202a;--cb-muted:#4c5a65;--cb-faint:#5f6d78;
  --cb-primary:#2a6f9a;--cb-primary-2:#8ec3ea;--cb-primary-ink:#1d5578;--cb-primary-soft:#d6e8f5;
  --cb-pill:#14202a;--cb-on-pill:#f3f7f8;
  --cb-sky:#a9d2f1;--cb-mint:#a7e1ca;--cb-coral:#f6b4a3;--cb-lemon:#f1e08f;
  --cb-ocean:#1f4d6a;--cb-oc-1:#a9d2f1;--cb-oc-2:#a7e1ca;--cb-oc-3:#f1e08f;
  --cb-c1:#2a6f9a;--cb-c2:#8ec3ea;--cb-c3:#2f9a7e;--cb-c4:#df7659;--cb-c5:#cf9426;
  --cb-hatch:rgba(42,111,154,.22);--cb-hatch-bg:rgba(42,111,154,.05);
  --cb-up:#22735c;--cb-up-soft:#d5eee4;--cb-down:#b1412a;--cb-down-soft:#f8e1da;
  --cb-sea:#1b6e78;--cb-sea-soft:#d3ecee;
  color:var(--cb-text);font-variant-numeric:tabular-nums;
}
.cb[data-theme="dark"]{
  --cb-mesh-a:rgba(70,140,200,.24);--cb-mesh-b:rgba(46,160,128,.18);--cb-mesh-c:rgba(230,120,95,.12);
  --cb-glass:rgba(255,255,255,.045);--cb-glass-2:rgba(255,255,255,.08);--cb-glass-3:#1d272e;--cb-rim:rgba(255,255,255,.09);
  --cb-float:#1a242b;--cb-surface:#172129;--cb-surface-2:rgba(255,255,255,.06);
  --cb-well:rgba(255,255,255,.07);--cb-line:rgba(255,255,255,.09);--cb-line-2:rgba(255,255,255,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 24px 48px -30px rgba(0,0,0,.7);
  --cb-shadow-pop:0 24px 60px -18px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.08);
  --cb-text:#e8eef1;--cb-muted:#a7b3bb;--cb-faint:#8d9aa3;
  --cb-primary:#79b6e3;--cb-primary-2:#a9d2f1;--cb-primary-ink:#a9d2f1;--cb-primary-soft:rgba(121,182,227,.15);
  --cb-pill:#e8eef1;--cb-on-pill:#0f171c;--cb-ocean:#24597a;
  --cb-c1:#79b6e3;--cb-c2:#b8daf3;--cb-c3:#5fcaa8;--cb-c4:#f09a82;--cb-c5:#e7b552;
  --cb-hatch:rgba(140,195,235,.26);--cb-hatch-bg:rgba(140,195,235,.06);
  --cb-up:#6fd3b0;--cb-up-soft:rgba(111,211,176,.14);--cb-down:#f2937c;--cb-down-soft:rgba(242,147,124,.14);
  --cb-sea:#6ccbd3;--cb-sea-soft:rgba(108,203,211,.14);
}
.cb[data-palette="aams"]{
  --cb-mesh-a:rgba(255,141,76,.32);--cb-mesh-b:rgba(255,226,206,.65);--cb-mesh-c:rgba(225,82,0,.16);
  --cb-primary:#e15200;--cb-primary-2:#ff8d4c;--cb-primary-ink:#c2410c;--cb-primary-soft:#ffe2ce;
  --cb-pill:#e15200;--cb-on-pill:#ffffff;
  --cb-sky:#ffe2ce;--cb-mint:#d1fae5;--cb-lemon:#fef3c7;--cb-coral:#ffedd5;
  --cb-ocean:#181210;--cb-oc-1:#ff8d4c;--cb-oc-2:#e15200;--cb-oc-3:#fde047;
  --cb-c1:#e15200;--cb-c2:#ff8d4c;--cb-c3:#10b981;--cb-c4:#f59e0b;--cb-c5:#0ea5e9;
  --cb-hatch:rgba(225,82,0,.22);--cb-hatch-bg:rgba(225,82,0,.05);
  --cb-sea:#c2410c;--cb-sea-soft:#ffedd5;
}
.cb[data-palette="aams"][data-theme="dark"]{
  --cb-mesh-a:rgba(225,82,0,.24);--cb-mesh-b:rgba(255,141,76,.14);--cb-mesh-c:rgba(225,82,0,.12);
  --cb-glass:#141416;--cb-glass-2:#1c1c1f;--cb-glass-3:#242428;--cb-rim:#26262a;
  --cb-primary:#ff8d4c;--cb-primary-2:#ffb07c;--cb-primary-ink:#ff8d4c;--cb-primary-soft:rgba(225,82,0,.2);
  --cb-pill:#e15200;--cb-on-pill:#ffffff;
  --cb-sky:#ffcfb0;--cb-mint:#a7f3d0;--cb-lemon:#fde68a;--cb-coral:#fed7aa;
  --cb-ocean:#141110;--cb-oc-1:#ff8d4c;--cb-oc-2:#e15200;--cb-oc-3:#fde047;
  --cb-c1:#ff8d4c;--cb-c2:#e15200;--cb-c3:#34d399;--cb-c4:#fbbf24;--cb-c5:#38bdf8;
  --cb-hatch:rgba(255,141,76,.26);--cb-hatch-bg:rgba(225,82,0,.08);
  --cb-sea:#ff8d4c;--cb-sea-soft:rgba(225,82,0,.2);
}
.cb[data-palette="mono"]{
  --cb-mesh-a:#e1e1de;--cb-mesh-b:#f4f4f1;--cb-mesh-c:#e6e6e3;
  --cb-primary:#121212;--cb-primary-2:#a3a39e;--cb-primary-ink:#121212;--cb-primary-soft:#e4e4e1;
  --cb-pill:#121212;--cb-on-pill:#f6f6f4;
  --cb-sky:#121212;--cb-mint:#ffffff;--cb-lemon:#e2e2de;--cb-coral:#d2d2cd;
  --cb-ocean:#121212;--cb-oc-1:#ffffff;--cb-oc-2:#8e8e89;--cb-oc-3:#cfcfca;
  --cb-c1:#121212;--cb-c2:#b4b4af;--cb-c3:#6a6a66;--cb-c4:#8e8e89;--cb-c5:#c8c8c3;
  --cb-hatch:rgba(0,0,0,.16);--cb-hatch-bg:rgba(0,0,0,.035);
}
.cb[data-palette="mono"][data-theme="dark"]{
  --cb-mesh-a:rgba(255,255,255,.05);--cb-mesh-b:rgba(255,255,255,.025);--cb-mesh-c:rgba(255,255,255,.035);
  --cb-primary:#ededeb;--cb-primary-2:#6c6c68;--cb-primary-ink:#ffffff;--cb-primary-soft:rgba(255,255,255,.1);
  --cb-pill:#ededeb;--cb-on-pill:#111111;
  --cb-sky:#f0f0ee;--cb-mint:#d6d6d2;--cb-lemon:#c2c2bd;--cb-coral:#ababa6;--cb-ocean:#222222;
  --cb-c1:#ededeb;--cb-c2:#6c6c68;--cb-c3:#a9a9a5;--cb-c4:#8e8e8a;--cb-c5:#c4c4bf;
  --cb-hatch:rgba(255,255,255,.2);--cb-hatch-bg:rgba(255,255,255,.04);
}
.cb[data-palette="ocean"]{
  --cb-mesh-a:#b4d3ef;--cb-mesh-b:#b6e2e6;--cb-mesh-c:#cfe0f3;
  --cb-sky:#9fcbef;--cb-mint:#9fdce0;--cb-lemon:#cfe3f5;--cb-coral:#8fc6d6;
  --cb-ocean:#173f5f;--cb-oc-1:#9fcbef;--cb-oc-2:#9fdce0;--cb-oc-3:#ffffff;
}
.cb[data-palette="ocean"][data-theme="dark"]{
  --cb-mesh-a:rgba(60,130,200,.28);--cb-mesh-b:rgba(40,160,170,.2);--cb-mesh-c:rgba(90,140,210,.14);
  --cb-ocean:#1e4c70;
}
.cb[data-palette="sage"]{
  --cb-mesh-a:#cfe3c8;--cb-mesh-b:#e6e2c6;--cb-mesh-c:#c9e2d6;
  --cb-primary:#2f6b4f;--cb-primary-2:#9ccdb2;--cb-primary-ink:#245640;--cb-primary-soft:#dcede3;
  --cb-sky:#bfe0c4;--cb-mint:#a9dcc6;--cb-lemon:#ece2a8;--cb-coral:#e9c9a7;
  --cb-ocean:#234a3a;--cb-oc-1:#bfe0c4;--cb-oc-2:#ece2a8;--cb-oc-3:#ffffff;
  --cb-c1:#2f6b4f;--cb-c2:#9ccdb2;--cb-c3:#5c9a3e;--cb-c4:#d0864f;--cb-c5:#c79a2a;
  --cb-hatch:rgba(47,107,79,.22);--cb-hatch-bg:rgba(47,107,79,.05);
}
.cb[data-palette="sage"][data-theme="dark"]{
  --cb-mesh-a:rgba(80,160,110,.22);--cb-mesh-b:rgba(200,180,90,.12);--cb-mesh-c:rgba(60,150,130,.16);
  --cb-primary:#8fd1ad;--cb-primary-2:#b9e3c8;--cb-primary-ink:#b9e3c8;--cb-primary-soft:rgba(143,209,173,.15);--cb-ocean:#2a5845;
  --cb-c1:#8fd1ad;--cb-c2:#c9e8d3;--cb-c3:#a6d36f;--cb-c4:#f0a576;--cb-c5:#e7c159;
  --cb-hatch:rgba(150,215,175,.26);--cb-hatch-bg:rgba(150,215,175,.06);
}
.cb-muted{color:var(--cb-muted)}.cb-faint{color:var(--cb-faint)}
.cb-pane{position:relative;min-width:0;border-radius:22px;background:var(--cb-glass);box-shadow:inset 0 0 0 1px var(--cb-rim),var(--cb-shadow);backdrop-filter:blur(12px)}
.cb-well{background:var(--cb-well)}
.cb-tile{
  --cb-text:#14202a;--cb-muted:rgba(20,32,42,.78);--cb-faint:rgba(20,32,42,.7);
  --cb-well:rgba(20,32,42,.09);--cb-line:rgba(20,32,42,.12);--cb-line-2:rgba(20,32,42,.2);
  --cb-surface:rgba(255,255,255,.72);--cb-primary:#14202a;--cb-primary-ink:#14202a;
  --cb-c1:#14202a;--cb-c2:rgba(20,32,42,.32);--cb-c3:#14202a;
  color:var(--cb-text);border-radius:22px;box-shadow:0 12px 30px -18px rgba(20,32,42,.22);
}
.cb-sky{background:var(--cb-sky)}.cb-mint{background:var(--cb-mint)}.cb-lemon{background:var(--cb-lemon)}.cb-coral{background:var(--cb-coral)}
.cb-ocean,.cb[data-palette="mono"]:not([data-theme="dark"]) .cb-sky{
  --cb-text:#f3f7f8;--cb-muted:rgba(243,247,248,.8);--cb-faint:rgba(243,247,248,.7);
  --cb-well:rgba(255,255,255,.14);--cb-line:rgba(255,255,255,.16);--cb-line-2:rgba(255,255,255,.26);
  --cb-surface:var(--cb-ocean);--cb-primary:#f3f7f8;--cb-primary-ink:#f3f7f8;
  --cb-c1:var(--cb-oc-1);--cb-c2:var(--cb-oc-2);--cb-c4:var(--cb-oc-3);
  color:var(--cb-text);
}
.cb-ocean{background:var(--cb-ocean);border-radius:22px;box-shadow:0 18px 40px -22px rgba(15,35,50,.45)}
.cb-hatch{background:repeating-linear-gradient(-45deg,var(--cb-hatch) 0 2px,transparent 2px 7px),var(--cb-hatch-bg)}
.cb-lens{background:linear-gradient(180deg,var(--cb-primary-2),var(--cb-primary) 42%,var(--cb-primary-ink));box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
.cb-tip{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:var(--cb-shadow-pop)}
.cb-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:38px;padding:0 15px;border-radius:999px;background:var(--cb-glass-2);box-shadow:inset 0 0 0 1px var(--cb-line-2);font-weight:600;font-size:13px;white-space:nowrap;transition:background-color .2s,color .2s;cursor:pointer}
.cb-btn:hover{background:var(--cb-glass-3)}
.cb-btn-ink{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:none}
.cb-btn-ink:hover{opacity:.9}
.cb-ping::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1.5px solid currentColor;opacity:0;animation:cb-ping 2.2s cubic-bezier(.2,.6,.3,1) infinite}
@keyframes cb-ping{0%{transform:scale(.4);opacity:.9}80%,100%{transform:scale(1.5);opacity:0}}
@media (prefers-reduced-motion:reduce){.cb-ping::after{animation:none}}
`;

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
