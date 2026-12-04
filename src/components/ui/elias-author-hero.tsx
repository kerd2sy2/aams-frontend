'use client';

/**
 * Elias Editorial Hero — adapted to AAMS Logistics palette (#f8f9fa, #212121, #e15200, #ffe9db)
 * with giant English display typography, seamless 3D fleet centerpiece, interactive 3D capability cards,
 * self-writing B2B partnership letter, ink splash intro, and ink-spotlight cursor.
 */

import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore
} from 'react';
import type { PointerEvent as ReactPointerEvent, SVGProps } from 'react';
import {
  animate,
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform
} from 'motion/react';
import type { MotionStyle, Transition } from 'motion/react';
import { ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react';

const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ');

/* ------------------------------ Props ------------------------------ */

export interface EliasNavItem {
  label: string;
  href: string;
  active?: boolean;
}

export interface EliasBook {
  label: string;
  title: string;
  coverLines: string[];
  topics: string[];
  art: 'sunrise' | 'lamp' | 'path' | 'days';
  colors: { cover: string; type: string; spine: string };
  chapter: string;
  chapterTitle: string;
  text: string;
}

export interface EliasLetter {
  eyebrow: string;
  greeting: string;
  stamp: string;
  postmark: string;
  seal: string;
  sealing: string;
  messages: string[];
  counter: string;
}

export interface EliasSocialLink {
  label: string;
  href: string;
}

export interface EliasMotion {
  delays: {
    nav: number;
    first: number;
    last: number;
    portrait: number;
    book: number;
    pad: number;
    intro: number;
    socials: number;
  };
  letterStagger: number;
  depth: { portrait: number; first: number; last: number };
  letter: {
    perCharacter: number;
    pauseAfterPunctuation: number;
    beforeSeal: number;
    press: number;
    sealHold: number;
  };
  bookTilt: number;
  bookOpen: number;
  bookCycle: number;
  spotlight: { radius: number; readyAfter: number };
  cursor: { dot: number; ring: number; disc: number; readLabel: string };
}

export interface EliasSplash {
  drawAt: number;
  drawDuration: number;
  floodAt: number;
  floodDuration: number;
  openAt: number;
  openDuration: number;
  fontTimeout: number;
}

type Overrides<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] };

export interface EliasProps {
  brand?: { name: string; href: string };
  navLinks?: { left: EliasNavItem[]; right: EliasNavItem[] };
  navCta?: { label: string; href: string };
  navStatus?: { label: string; detail: string };
  name?: { first: string; last: string };
  intro?: { roles: string[]; headline: string[]; description: string };
  portrait?: { src: string; alt: string; width: number; height: number };
  books?: EliasBook[];
  bookCard?: { href: string; open: string; close: string; folio: string };
  letter?: EliasLetter;
  socialLinks?: EliasSocialLink[];
  motion?: Overrides<EliasMotion>;
  splash?: Partial<EliasSplash>;
  reducedMotion?: boolean;
  className?: string;
}

/* ----------------------------- Defaults ----------------------------- */

const EASE = [0.16, 1, 0.3, 1] as const;

const DEFAULT_MOTION: EliasMotion = {
  delays: {
    nav: 0,
    first: 0.1,
    last: 0.25,
    portrait: 0.4,
    book: 0.6,
    pad: 0.7,
    intro: 0.8,
    socials: 1.15
  },
  letterStagger: 0.055,
  depth: { portrait: 14, first: 6, last: 9 },
  letter: {
    perCharacter: 0.055,
    pauseAfterPunctuation: 0.28,
    beforeSeal: 1.4,
    press: 0.8,
    sealHold: 4.5
  },
  bookTilt: 14,
  bookOpen: 34,
  bookCycle: 3.4,
  spotlight: { radius: 145, readyAfter: 1.8 },
  cursor: { dot: 10, ring: 44, disc: 72, readLabel: 'استعراض' }
};

const DEFAULT_SPLASH: EliasSplash = {
  drawAt: 0.08,
  drawDuration: 0.65,
  floodAt: 0.6,
  floodDuration: 0.55,
  openAt: 1.25,
  openDuration: 0.8,
  fontTimeout: 1.0
};

const MEDIA = {
  finePointer: '(hover: hover) and (pointer: fine)',
  composition: '(min-width: 1024px) and (min-aspect-ratio: 5/4)',
  reducedMotion: '(prefers-reduced-motion: reduce)'
};

interface EliasContextValue {
  BRAND: { name: string; href: string };
  NAV_LINKS: { left: EliasNavItem[]; right: EliasNavItem[] };
  NAV_CTA: { label: string; href: string } | undefined;
  NAV_STATUS: { label: string; detail: string };
  NAME: { first: string; last: string };
  INTRO: { roles: string[]; headline: string[]; description: string };
  IMAGES: { portrait: { src: string; alt: string; width: number; height: number } | undefined };
  BOOKS: EliasBook[];
  BOOK_CARD: { href: string; open: string; close: string; folio: string };
  LETTER: EliasLetter;
  SOCIAL_LINKS: EliasSocialLink[];
  MOTION: EliasMotion;
  SPLASH: EliasSplash;
  REDUCED: boolean | undefined;
}

const EMPTY_LETTER: EliasLetter = {
  eyebrow: '',
  greeting: '',
  stamp: '',
  postmark: '',
  seal: '',
  sealing: '',
  messages: [],
  counter: ''
};

const EliasContext = createContext<EliasContextValue | null>(null);

const useElias = () => {
  const value = useContext(EliasContext);
  if (!value) throw new Error('Elias parts must render inside <Elias>');
  return value;
};

const useReduce = () => {
  const { REDUCED } = useElias();
  const system = useReducedMotion();
  return REDUCED ?? system;
};

/* ----------------------------- Parts ----------------------------- */

const IntroContext = createContext(true);
const useIntroStarted = () => useContext(IntroContext);

const OnScreenContext = createContext(true);
const useHeroOnScreen = () => useContext(OnScreenContext);

const useMediaQuery = (query: string) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
};

const reveal = (reduceMotion: boolean | null, delay: number, duration = 1): Transition => {
  return reduceMotion ? { duration: 0 } : { delay, duration, ease: EASE };
};

const AuthorInkFilters = (props: SVGProps<SVGSVGElement>) => {
  return (
    <svg width='0' height='0' aria-hidden focusable='false' className='absolute' {...props}>
      <filter id='ea-ink-duotone' colorInterpolationFilters='sRGB'>
        <feColorMatrix
          type='matrix'
          values='0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0'
        />
        <feComponentTransfer>
          <feFuncR type='table' tableValues='0.129 0.28 0.882 0.973' />
          <feFuncG type='table' tableValues='0.129 0.24 0.322 0.976' />
          <feFuncB type='table' tableValues='0.129 0.22 0.000 0.980' />
        </feComponentTransfer>
      </filter>

      <filter id='ea-ink-outline'>
        <feMorphology in='SourceAlpha' operator='erode' radius='2' result='inside' />
        <feComposite in='SourceGraphic' in2='inside' operator='out' />
      </filter>
    </svg>
  );
};

const AuthorCoverDays = (props: SVGProps<SVGSVGElement>) => {
  const days = Array.from({ length: 20 }, (_, index) => ({
    x: 20 + (index % 5) * 15,
    y: 84 + Math.floor(index / 5) * 11,
    marked: index === 12
  }));

  return (
    <svg viewBox='0 0 100 139' preserveAspectRatio='xMidYMid slice' aria-hidden {...props}>
      <rect width='100' height='139' fill='#eef2f7' />
      {days.map((day) => (
        <circle
          key={`${day.x}-${day.y}`}
          cx={day.x}
          cy={day.y}
          r={day.marked ? 5 : 3.4}
          fill={day.marked ? '#e15200' : '#c6d1df'}
        />
      ))}
    </svg>
  );
};

const AuthorCoverLamp = (props: SVGProps<SVGSVGElement>) => {
  return (
    <svg viewBox='0 0 100 139' preserveAspectRatio='xMidYMid slice' aria-hidden {...props}>
      <rect width='100' height='139' fill='#212121' />
      <circle cx='70' cy='86' r='30' fill='#2d2d30' />
      <circle cx='70' cy='86' r='14' fill='#e15200' opacity='0.85' />
      <rect x='12' y='112' width='56' height='10' rx='1.5' fill='#38383c' />
      <rect x='18' y='102' width='46' height='10' rx='1.5' fill='#4b4b50' />
      <rect x='14' y='92' width='40' height='10' rx='1.5' fill='#ffe2ce' />
      <rect x='0' y='122' width='100' height='17' fill='#171719' />
    </svg>
  );
};

const AuthorCoverPath = (props: SVGProps<SVGSVGElement>) => {
  return (
    <svg viewBox='0 0 100 139' preserveAspectRatio='xMidYMid slice' aria-hidden {...props}>
      <rect width='100' height='139' fill='#f3f4f6' />
      <circle cx='84' cy='30' r='7' fill='#e15200' />
      <path
        d='M92 139c-10-14-34-14-30-28s24-12 14-26-46-6-50-18'
        fill='none'
        stroke='#d1d5db'
        strokeWidth='8'
        strokeLinecap='round'
      />
      <g fill='#212121'>
        <circle cx='79' cy='128' r='1.8' />
        <circle cx='65' cy='116' r='1.8' />
        <circle cx='73' cy='100' r='1.8' />
        <circle cx='60' cy='88' r='1.8' />
        <circle cx='42' cy='82' r='1.8' />
      </g>
    </svg>
  );
};

const AuthorCoverSunrise = (props: SVGProps<SVGSVGElement>) => {
  return (
    <svg viewBox='0 0 100 139' preserveAspectRatio='xMidYMid slice' aria-hidden {...props}>
      <rect width='100' height='139' fill='#ffe9db' />
      <circle cx='50' cy='96' r='38' fill='#fff3eb' />
      <path d='M20 96a30 30 0 0 1 60 0Z' fill='#e15200' />
      <rect y='96' width='100' height='43' fill='#ffd4b8' />
      <rect x='14' y='104' width='72' height='2.4' rx='1.2' fill='#f2a87c' />
      <rect x='24' y='112' width='52' height='2.4' rx='1.2' fill='#f2a87c' />
      <rect x='34' y='120' width='32' height='2.4' rx='1.2' fill='#f2a87c' />
    </svg>
  );
};

type InkButtonProps = {
  label: string;
  icon?: 'right' | 'up-right';
  href?: string;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
};

const InkButton = ({
  label,
  icon = 'right',
  href,
  disabled = false,
  onClick,
  className
}: InkButtonProps) => {
  const Arrow = icon === 'up-right' ? ArrowUpRightIcon : ArrowRightIcon;
  const classes = cn('ea-cta', icon === 'up-right' && 'ea-cta-diagonal', className);

  const content = (
    <>
      <span className='ea-cta-label'>{label}</span>
      <span aria-hidden className='ea-cta-mark'>
        <Arrow className='ea-cta-arrow ea-cta-arrow-out' strokeWidth={2} />
        <Arrow className='ea-cta-arrow ea-cta-arrow-in' strokeWidth={2} />
      </span>
    </>
  );

  if (href) {
    return (
      <a href={href} className={classes}>
        {content}
      </a>
    );
  }

  return (
    <button type='button' className={classes} disabled={disabled} onClick={onClick}>
      {content}
    </button>
  );
};

type MaskedWordProps = {
  text: string;
  delay: number;
  from: 'below' | 'above';
  reverse?: boolean;
};

const measureKerning = (element: HTMLElement, text: string) => {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return [];

  const style = getComputedStyle(element);
  const shown = style.textTransform === 'uppercase' ? text.toUpperCase() : text;
  context.font = `${style.fontWeight} 100px ${style.fontFamily}`;

  const width = (value: string) => context.measureText(value).width;

  return [...shown].map((letter, index) => {
    const next = shown[index + 1];
    return next ? (width(letter + next) - width(letter) - width(next)) / 100 : 0;
  });
};

const MaskedWord = ({ text, delay, from, reverse = false }: MaskedWordProps) => {
  const { MOTION } = useElias();
  const [kerning, setKerning] = useState<number[]>([]);
  const wordRef = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReduce();
  const started = useIntroStarted();

  const letters = [...text];
  const offset = from === 'below' ? '105%' : '-105%';

  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (active && wordRef.current) setKerning(measureKerning(wordRef.current, text));
    });
    return () => {
      active = false;
    };
  }, [text]);

  return (
    <span ref={wordRef} aria-hidden className='inline-block whitespace-nowrap'>
      {letters.map((letter, index) => {
        const order = reverse ? letters.length - 1 - index : index;
        return (
          <span
            key={`${letter}-${index}`}
            className='ea-letter-mask inline-block'
            style={kerning[index] ? { marginRight: `${kerning[index]}em` } : undefined}
          >
            <m.span
              className='inline-block'
              initial={{ transform: `translateY(${offset})` }}
              animate={started ? { transform: 'translateY(0%)' } : undefined}
              transition={reveal(reduceMotion, delay + order * MOTION.letterStagger, 1.05)}
            >
              {letter}
            </m.span>
          </span>
        );
      })}
    </span>
  );
};

type CursorMode = 'dot' | 'link' | 'read';

const TRAIL_SPRING = { stiffness: 420, damping: 34, mass: 0.5 };

const modeFor = (target: EventTarget | null): CursorMode => {
  if (!(target instanceof Element)) return 'dot';
  if (target.closest('.ea-book-frame')) return 'read';
  if (target.closest('a, button')) return 'link';
  return 'dot';
};

const InkCursor = () => {
  const [mode, setMode] = useState<CursorMode>('dot');
  const rootRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<CursorMode>('dot');

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const visible = useMotionValue(0);
  const trailX = useSpring(x, TRAIL_SPRING);
  const trailY = useSpring(y, TRAIL_SPRING);

  const { MOTION } = useElias();
  const { dot, ring, disc, readLabel } = MOTION.cursor;

  useEffect(() => {
    const hero = rootRef.current?.parentElement;
    if (!hero) return;

    const handleMove = (event: PointerEvent) => {
      const rect = hero.getBoundingClientRect();
      const next = modeFor(event.target);

      x.set(event.clientX - rect.left);
      y.set(event.clientY - rect.top);
      visible.set(1);

      if (next !== modeRef.current) {
        modeRef.current = next;
        setMode(next);
      }
    };

    const handleLeave = () => visible.set(0);

    hero.addEventListener('pointermove', handleMove, { passive: true });
    hero.addEventListener('pointerleave', handleLeave);

    return () => {
      hero.removeEventListener('pointermove', handleMove);
      hero.removeEventListener('pointerleave', handleLeave);
    };
  }, [x, y, visible]);

  return (
    <div
      ref={rootRef}
      aria-hidden
      className='pointer-events-none absolute inset-0 z-[60] overflow-hidden'
    >
      <m.div className='absolute top-0 left-0' style={{ x: trailX, y: trailY, opacity: visible }}>
        <m.div
          className='border-ea-accent absolute rounded-full border-[1.5px]'
          style={{ width: ring, height: ring, left: -ring / 2, top: -ring / 2 }}
          initial={{ transform: 'scale(0.2)', opacity: 0 }}
          animate={
            mode === 'link'
              ? { transform: 'scale(1)', opacity: 1 }
              : { transform: 'scale(0.2)', opacity: 0 }
          }
          transition={{ duration: 0.35, ease: EASE }}
        />
        <m.div
          className='bg-ea-accent text-ea-page absolute grid place-items-center rounded-full text-[11px] font-bold tracking-normal'
          style={{ width: disc, height: disc, left: -disc / 2, top: -disc / 2 }}
          initial={{ transform: 'scale(0)', opacity: 0 }}
          animate={
            mode === 'read'
              ? { transform: 'scale(1)', opacity: 1 }
              : { transform: 'scale(0)', opacity: 0 }
          }
          transition={{ duration: 0.4, ease: EASE }}
        >
          {readLabel}
        </m.div>
      </m.div>

      <m.div className='absolute top-0 left-0' style={{ x, y, opacity: visible }}>
        <m.div
          className='bg-ea-accent ring-ea-page absolute rounded-full ring-2'
          style={{ width: dot, height: dot, left: -dot / 2, top: -dot / 2 }}
          animate={{
            transform: mode === 'dot' ? 'scale(1)' : mode === 'link' ? 'scale(0.5)' : 'scale(0)'
          }}
          transition={{ duration: 0.3, ease: EASE }}
        />
      </m.div>
    </div>
  );
};

const SWEEP_EASE = [0.76, 0, 0.24, 1] as const;
const FLOOD = { fromRadius: 70, toRadius: 760 };

type InkSplashProps = { onOpen: () => void };

const InkSplash = ({ onOpen }: InkSplashProps) => {
  const { INTRO, NAME, SPLASH } = useElias();
  const [tracing, setTracing] = useState(false);
  const [done, setDone] = useState(false);
  const openedRef = useRef(false);

  const clipId = useId();
  const hole = useMotionValue(0);
  const holeEdge = useTransform(hole, (value) => value - 1);
  const maskImage = useMotionTemplate`radial-gradient(circle ${hole}px at 50% 50%, transparent ${holeEdge}px, #000 ${hole}px)`;
  const wipeId = useId();

  const open = useCallback(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    onOpen();
    const radius = Math.hypot(window.innerWidth, window.innerHeight) / 2 + 24;
    animate(hole, radius, { duration: SPLASH.openDuration, ease: SWEEP_EASE }).then(() =>
      setDone(true)
    );
  }, [hole, onOpen, SPLASH.openDuration]);

  useEffect(() => {
    let active = true;
    const timeout = new Promise((resolve) =>
      window.setTimeout(resolve, SPLASH.fontTimeout * 1000)
    );
    Promise.race([document.fonts.ready, timeout]).then(() => {
      if (active) setTracing(true);
    });
    return () => {
      active = false;
    };
  }, [SPLASH.fontTimeout]);

  useEffect(() => {
    if (!tracing) return;
    const timer = window.setTimeout(open, SPLASH.openAt * 1000);
    return () => window.clearTimeout(timer);
  }, [tracing, open, SPLASH.openAt]);

  useEffect(() => {
    if (done) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    window.addEventListener('keydown', open);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener('keydown', open);
    };
  }, [done, open]);

  if (done) return null;

  const lastFontSize = NAME.last.length > 7 ? 155 : 196;

  return (
    <m.div
      aria-hidden
      className='ea-splash bg-ea-ink fixed top-0 left-0 z-50 flex h-svh w-full flex-col'
      style={{ maskImage, WebkitMaskImage: maskImage }}
      onPointerDown={open}
    >
      <div className='ea-wrap flex h-19 shrink-0 items-center justify-end' dir='rtl'>
        <m.p
          className='text-ea-page/70 flex gap-[0.6em] text-xs font-semibold'
          initial={{ opacity: 0 }}
          animate={tracing ? { opacity: 1 } : undefined}
          transition={{ delay: 0.2, duration: 0.8 }}
        >
          {INTRO.roles.map((role, index) => (
            <Fragment key={role}>
              {index > 0 && <span className='text-ea-accent'>/</span>}
              <span>{role}</span>
            </Fragment>
          ))}
        </m.p>
      </div>

      <div className='pointer-events-none absolute inset-0 flex items-center justify-center'>
        <svg viewBox='0 23 1000 414' className='ea-splash-name font-ea-display font-black'>
          <defs>
            <clipPath id={wipeId}>
              <m.rect
                x={0}
                y={0}
                width={1000}
                height={440}
                style={{ originX: 0 }}
                initial={{ scaleX: 0 }}
                animate={tracing ? { scaleX: 1 } : undefined}
                transition={{ delay: SPLASH.drawAt, duration: SPLASH.drawDuration, ease: EASE }}
              />
            </clipPath>
            <clipPath id={clipId}>
              <m.circle
                cx={0}
                cy={230}
                r={FLOOD.fromRadius}
                initial={{ x: -260, scale: 1 }}
                animate={
                  tracing
                    ? { x: 500, scale: FLOOD.toRadius / FLOOD.fromRadius }
                    : undefined
                }
                transition={{
                  delay: SPLASH.floodAt,
                  duration: SPLASH.floodDuration,
                  ease: SWEEP_EASE
                }}
              />
            </clipPath>
          </defs>

          <g clipPath={`url(#${wipeId})`} filter='url(#ea-ink-outline)' textAnchor='middle'>
            <text
              x={500}
              y={255}
              fontSize={290}
              letterSpacing='0.02em'
              fill='var(--color-ea-accent)'
            >
              {NAME.first.toUpperCase()}
            </text>
            <text
              x={500}
              y={415}
              fontSize={lastFontSize}
              letterSpacing='0.02em'
              fill='var(--color-ea-page)'
            >
              {NAME.last.toUpperCase()}
            </text>
          </g>

          <g clipPath={`url(#${clipId})`} textAnchor='middle'>
            <text
              x={500}
              y={255}
              fontSize={290}
              letterSpacing='0.02em'
              fill='var(--color-ea-accent)'
            >
              {NAME.first.toUpperCase()}
            </text>
            <text
              x={500}
              y={415}
              fontSize={lastFontSize}
              letterSpacing='0.02em'
              fill='var(--color-ea-page)'
            >
              {NAME.last.toUpperCase()}
            </text>
          </g>
        </svg>
      </div>
    </m.div>
  );
};

type NavLinkProps = { label: string; href: string; active?: boolean; step: number };

const NavLink = ({ label, href, active = false, step }: NavLinkProps) => {
  const { MOTION } = useElias();
  const reduceMotion = useReduce();
  const started = useIntroStarted();

  return (
    <m.li
      initial={{ opacity: 0, transform: 'translateY(8px)' }}
      animate={started ? { opacity: 1, transform: 'translateY(0px)' } : undefined}
      transition={reveal(reduceMotion, MOTION.delays.nav + 0.15 + step * 0.08, 0.8)}
    >
      <a
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'ea-nav-link inline-flex min-h-10 items-center gap-2 font-semibold',
          active ? 'text-ea-accent' : 'text-ea-ink'
        )}
      >
        <span className='ea-roll'>
          <span>{label}</span>
          <span aria-hidden>{label}</span>
        </span>
      </a>
    </m.li>
  );
};

const HeroNavbar = () => {
  const { BRAND, MOTION, NAV_CTA, NAV_LINKS, NAV_STATUS } = useElias();
  const reduceMotion = useReduce();
  const started = useIntroStarted();
  const { left, right } = NAV_LINKS;

  return (
    <header className='ea-wrap'>
      <nav aria-label='Main' className='ea-nav'>
        <a
          href={BRAND.href}
          className='ea-nav-logo font-ea-display text-ea-accent overflow-y-clip leading-none font-black tracking-[-0.045em] uppercase'
        >
          <m.span
            className='block'
            initial={{ transform: 'translateY(105%)' }}
            animate={started ? { transform: 'translateY(0%)' } : undefined}
            transition={reveal(reduceMotion, MOTION.delays.nav, 0.9)}
          >
            {BRAND.name}
          </m.span>
        </a>

        <m.p
          className='ea-nav-status'
          dir='rtl'
          initial={{ opacity: 0 }}
          animate={started ? { opacity: 1 } : undefined}
          transition={reveal(reduceMotion, MOTION.delays.nav + 0.5, 0.8)}
        >
          <span aria-hidden className='ea-nav-status-dot' />
          {NAV_STATUS.label}
          <span aria-hidden className='text-ea-accent'>
            ·
          </span>
          <span className='text-ea-ink'>{NAV_STATUS.detail}</span>
        </m.p>

        <ul className='ea-nav-left'>
          {left.map((link, index) => (
            <NavLink key={link.label} {...link} step={left.length - 1 - index} />
          ))}
        </ul>

        <ul className='ea-nav-right'>
          {right.map((link, index) => (
            <NavLink key={link.label} {...link} step={index} />
          ))}
        </ul>

        <m.div
          className='ea-nav-cta'
          initial={{ opacity: 0, transform: 'translateY(8px)' }}
          animate={started ? { opacity: 1, transform: 'translateY(0px)' } : undefined}
          transition={reveal(reduceMotion, MOTION.delays.nav + 0.15 + right.length * 0.08, 0.8)}
        >
          {NAV_CTA && <InkButton label={NAV_CTA.label} href={NAV_CTA.href} icon='up-right' />}
        </m.div>
      </nav>
    </header>
  );
};

const WRITTEN = {
  hidden: { opacity: 0, transform: 'translateY(0.45em)', clipPath: 'inset(0% 0% 100% 0%)' },
  shown: { opacity: 1, transform: 'translateY(0em)', clipPath: 'inset(-20% -5% -35% -5%)' }
};

const AuthorIntro = () => {
  const { INTRO, MOTION } = useElias();
  const reduceMotion = useReduce();
  const started = useIntroStarted();
  const start = MOTION.delays.intro;

  return (
    <div className='ea-intro' dir='rtl'>
      <m.p
        className='ea-intro-roles text-ea-ink font-semibold'
        initial={WRITTEN.hidden}
        animate={started ? WRITTEN.shown : undefined}
        transition={reveal(reduceMotion, start, 0.9)}
      >
        {INTRO.roles.map((role, index) => (
          <Fragment key={role}>
            {index > 0 && (
              <span aria-hidden className='text-ea-accent'>
                /
              </span>
            )}
            <span>{role}</span>
          </Fragment>
        ))}
      </m.p>

      <p className='ea-intro-headline text-ea-ink font-extrabold'>
        {INTRO.headline.map((line, index) => (
          <m.span
            key={line}
            className='block'
            initial={WRITTEN.hidden}
            animate={started ? WRITTEN.shown : undefined}
            transition={reveal(reduceMotion, start + 0.1 + index * 0.09, 1)}
          >
            {line}
          </m.span>
        ))}
      </p>

      <m.hr
        className='ea-intro-rule bg-ea-accent origin-right border-0'
        initial={{ transform: 'scaleX(0)' }}
        animate={started ? { transform: 'scaleX(1)' } : undefined}
        transition={reveal(reduceMotion, start + 0.45, 0.9)}
      />

      <m.p
        className='ea-intro-description text-ea-muted font-normal'
        initial={{ opacity: 0, transform: 'translateY(10px)' }}
        animate={started ? { opacity: 1, transform: 'translateY(0px)' } : undefined}
        transition={reveal(reduceMotion, start + 0.55, 0.9)}
      >
        {INTRO.description}
      </m.p>
    </div>
  );
};

const SocialLinks = () => {
  const { MOTION, SOCIAL_LINKS } = useElias();
  const reduceMotion = useReduce();
  const started = useIntroStarted();
  const enter = (step: number) => reveal(reduceMotion, MOTION.delays.socials + step * 0.07, 0.8);

  if (SOCIAL_LINKS.length === 0) return null;

  return (
    <ul
      aria-label='Quick links'
      dir='rtl'
      className='ea-socials text-ea-ink flex items-center gap-2.5 text-[13px] font-semibold lg:gap-2'
    >
      {SOCIAL_LINKS.map((link, index) => (
        <Fragment key={link.label}>
          {index > 0 && (
            <m.li
              aria-hidden
              className='text-ea-accent'
              initial={{ opacity: 0 }}
              animate={started ? { opacity: 1 } : undefined}
              transition={enter(index * 2 - 1)}
            >
              /
            </m.li>
          )}
          <m.li
            initial={{ opacity: 0, transform: 'translateY(8px)' }}
            animate={started ? { opacity: 1, transform: 'translateY(0px)' } : undefined}
            transition={enter(index * 2)}
          >
            <a href={link.href} className='ea-link inline-flex min-h-10 items-center'>
              {link.label}
            </a>
          </m.li>
        </Fragment>
      ))}
    </ul>
  );
};

type Stage = 'typing' | 'pressing' | 'sealing';

const todayLabel = () => {
  const date = new Date();
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const pad = (value: number) => String(value).padStart(2, '0');

type EnvelopeProps = { date: string };

const Envelope = ({ date }: EnvelopeProps) => {
  const { LETTER } = useElias();
  const reduceMotion = useReduce();

  const timing = (delay: number, duration: number) =>
    reduceMotion ? { duration: 0 } : { delay, duration, ease: EASE };

  return (
    <span aria-hidden className='ea-envelope'>
      <m.span
        className='ea-envelope-letter'
        initial={{ transform: 'translateY(-78%)' }}
        animate={{ transform: 'translateY(6%)' }}
        transition={timing(0.2, 1.05)}
      />
      <span className='ea-envelope-side ea-envelope-left' />
      <span className='ea-envelope-side ea-envelope-right' />
      <span className='ea-envelope-bottom' />
      <m.span
        className='ea-envelope-flap'
        initial={{ transform: 'rotateX(180deg)', opacity: 0 }}
        animate={{ transform: 'rotateX(0deg)', opacity: 1 }}
        transition={timing(1.2, 0.95)}
      >
        <span className='ea-envelope-flap-shape' />
      </m.span>
      <m.span
        className='ea-wax-seal font-ea-display'
        initial={{ transform: 'scale(2.2)', opacity: 0 }}
        animate={{ transform: 'scale(1)', opacity: 1 }}
        transition={timing(2.25, 0.55)}
      >
        {LETTER.seal}
      </m.span>
      <m.span
        className='ea-postmark'
        initial={{ transform: 'scale(1.7) rotate(-34deg)', opacity: 0 }}
        animate={{ transform: 'scale(1) rotate(-12deg)', opacity: 1 }}
        transition={timing(2.75, 0.55)}
      >
        <span>{LETTER.postmark}</span>
        <span className='ea-postmark-date'>{date}</span>
      </m.span>
    </span>
  );
};

const TomorrowLetter = () => {
  const { LETTER, MOTION } = useElias();
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const [stage, setStage] = useState<Stage>('typing');
  const waitedRef = useRef({ step: '', ms: 0 });

  const reduceMotion = useReduce();
  const started = useIntroStarted();
  const onScreen = useHeroOnScreen();

  const timing = MOTION.letter;
  const message = LETTER.messages[index] ?? '';
  const shown = reduceMotion ? message : message.slice(0, typed);
  const finished = shown.length === message.length;
  const swap = reduceMotion ? { duration: 0 } : { duration: 0.75, ease: EASE };

  useEffect(() => {
    if (!started || reduceMotion || !onScreen || !message) return;

    let delay: number;
    let step: () => void;

    if (stage === 'typing' && typed < message.length) {
      const previous = message[typed - 1] ?? '';
      delay = timing.perCharacter + (/[,.،.]/.test(previous) ? timing.pauseAfterPunctuation : 0);
      step = () => setTyped((count) => count + 1);
    } else if (stage === 'typing') {
      delay = timing.beforeSeal;
      step = () => setStage('pressing');
    } else if (stage === 'pressing') {
      delay = timing.press;
      step = () => setStage('sealing');
    } else {
      delay = timing.sealHold;
      step = () => {
        setIndex((current) => (current + 1) % LETTER.messages.length);
        setTyped(0);
        setStage('typing');
      };
    }

    const key = `${index}:${stage}:${typed}`;
    const waited = waitedRef.current.step === key ? waitedRef.current.ms : 0;
    const begun = performance.now() - waited;
    const timer = window.setTimeout(step, Math.max(0, delay * 1000 - waited));

    return () => {
      waitedRef.current = { step: key, ms: performance.now() - begun };
      window.clearTimeout(timer);
    };
  }, [started, reduceMotion, onScreen, index, stage, typed, message, timing, LETTER.messages.length]);

  return (
    <m.section
      aria-label={LETTER.eyebrow}
      className='ea-pad'
      initial={{ clipPath: 'inset(0% 0% 0% 100%)' }}
      animate={started ? { clipPath: 'inset(-10% -10% 0% -10%)' } : undefined}
      transition={reveal(reduceMotion, MOTION.delays.pad, 1.15)}
    >
      <p className='sr-only'>{`${LETTER.greeting} ${LETTER.messages[0] ?? ''}`}</p>

      <div aria-hidden className='ea-pad-inner'>
        <AnimatePresence mode='wait' initial={false}>
          {stage !== 'sealing' ? (
            <m.div
              key={`sheet-${index}`}
              dir='rtl'
              className='ea-letter-sheet'
              initial={{ opacity: 0, transform: 'translateY(28px) rotate(-1.4deg)' }}
              animate={{ opacity: 1, transform: 'translateY(0px) rotate(-1.4deg)' }}
              exit={{ opacity: 0, transform: 'translateY(40px) scale(0.94) rotate(-1.4deg)' }}
              transition={swap}
            >
              <p className='ea-letter-eyebrow'>{LETTER.eyebrow}</p>
              <span
                className={cn(
                  'ea-letter-stamp',
                  finished && 'is-ready',
                  stage === 'pressing' && 'is-pressed'
                )}
              >
                {LETTER.stamp}
              </span>
              <p className='ea-letter-greeting'>{LETTER.greeting}</p>
              <p className='ea-letter-field ea-letter-read'>
                {shown}
                {stage === 'typing' && !reduceMotion && <span className='ea-letter-caret' />}
              </p>
              <p className='ea-letter-meta'>
                {LETTER.counter} {pad(index + 1)} / {pad(LETTER.messages.length)}
              </p>
            </m.div>
          ) : (
            <m.div
              key={`envelope-${index}`}
              className='ea-letter-envelope-view'
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: '70%', rotate: 8 }}
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.9, ease: [0.6, 0, 0.35, 1] }
              }
            >
              <p className='ea-letter-eyebrow' dir='rtl'>
                {LETTER.sealing} · {todayLabel()}
              </p>
              <Envelope date={todayLabel()} />
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </m.section>
  );
};

const COVER_ART = {
  sunrise: AuthorCoverSunrise,
  lamp: AuthorCoverLamp,
  path: AuthorCoverPath,
  days: AuthorCoverDays
};

const TURN_SPRING = { stiffness: 160, damping: 20, mass: 0.7 };
const OPEN_SPRING = { stiffness: 90, damping: 17, mass: 0.9 };
const REST = { rotateY: -24, rotateX: 6 };

const FeaturedBook = () => {
  const { BOOK_CARD, BOOKS, MOTION, NAME } = useElias();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [cycled, setCycled] = useState(false);
  const [hovered, setHovered] = useState(false);

  const swapRef = useRef<number | null>(null);
  const shownRef = useRef<{ index: number; ms: number } | null>(null);

  const reduceMotion = useReduce();
  const started = useIntroStarted();
  const onScreen = useHeroOnScreen();
  const finePointer = useMediaQuery(MEDIA.finePointer);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const peek = useMotionValue(0);
  const openness = useMotionValue(0);
  const springX = useSpring(pointerX, TURN_SPRING);
  const springY = useSpring(pointerY, TURN_SPRING);
  const springPeek = useSpring(peek, TURN_SPRING);
  const springOpen = useSpring(openness, OPEN_SPRING);

  const rotateY = useTransform(
    [springX, springOpen],
    ([x, o]: number[]) => (REST.rotateY + x * MOTION.bookTilt) * (1 - o) + x * 3 * o
  );

  const rotateX = useTransform(
    [springY, springOpen],
    ([y, o]: number[]) => (REST.rotateX - y * MOTION.bookTilt * 0.5) * (1 - o) - y * 2 * o
  );

  const shiftX = useTransform(springOpen, (value) => `${value * 50}%`);
  const scale = useTransform(springOpen, (value) => 1 + value * 0.2);
  const shadowScale = useTransform(springOpen, (value) => 1 + value * 1.1);

  const coverRotate = useTransform(
    [springPeek, springOpen],
    ([p, o]: number[]) => -Math.max(p * MOTION.bookOpen, o * 178)
  );

  const turnActive = finePointer && !reduceMotion;
  const { delays } = MOTION;
  const book = BOOKS[index];
  const CoverArt = COVER_ART[book.art as keyof typeof COVER_ART];

  const coverStyle = {
    rotateY,
    rotateX,
    x: shiftX,
    scale,
    '--ea-cover': book.colors.cover,
    '--ea-cover-type': book.colors.type,
    '--ea-spine': book.colors.spine
  } as MotionStyle;

  const closeBook = () => {
    setOpen(false);
    openness.set(0);
  };

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeBook();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  useEffect(() => {
    return () => {
      if (swapRef.current) window.clearTimeout(swapRef.current);
    };
  }, []);

  const handleClick = () => {
    peek.set(0);
    if (!open) {
      setOpen(true);
      if (reduceMotion) springOpen.jump(1);
      openness.set(1);
      return;
    }

    closeBook();
    if (reduceMotion) springOpen.jump(0);

    swapRef.current = window.setTimeout(
      () => {
        setCycled(true);
        setIndex((current) => (current + 1) % BOOKS.length);
      },
      reduceMotion ? 0 : 650
    );
  };

  useEffect(() => {
    if (!started || hovered || open || reduceMotion || !onScreen) return;

    const shown = shownRef.current?.index === index ? shownRef.current.ms : 0;
    const begun = performance.now() - shown;

    const timer = window.setTimeout(
      () => {
        setCycled(true);
        setIndex((current) => (current + 1) % BOOKS.length);
      },
      Math.max(0, MOTION.bookCycle * 1000 - shown)
    );

    return () => {
      shownRef.current = { index, ms: performance.now() - begun };
      window.clearTimeout(timer);
    };
  }, [started, hovered, open, reduceMotion, onScreen, index, BOOKS.length, MOTION.bookCycle]);

  useEffect(() => {
    shownRef.current = null;
  }, [hovered, open]);

  const handlePointerEnter = () => {
    setHovered(true);
    if (turnActive && !open) peek.set(1);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!turnActive) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - rect.left) / rect.width) * 2 - 1);
    pointerY.set(((event.clientY - rect.top) / rect.height) * 2 - 1);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    pointerX.set(0);
    pointerY.set(0);
    peek.set(0);
  };

  return (
    <figure className='ea-book'>
      <m.button
        type='button'
        aria-expanded={open}
        aria-label={`${open ? BOOK_CARD.close : BOOK_CARD.open} ${book.title}`}
        className='ea-book-frame block w-full overflow-hidden'
        initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
        animate={started ? { clipPath: 'inset(0% 0% 0% 0%)' } : undefined}
        transition={reveal(reduceMotion, delays.book, 1.05)}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick}
      >
        <span aria-hidden className='ea-book-stage'>
          <m.span className='ea-book-shadow' style={{ scaleX: shadowScale }} />

          <AnimatePresence initial={false}>
            <m.span
              key={index}
              className='ea-book-slot'
              initial={{ transform: 'translateX(100%)' }}
              animate={{ transform: 'translateX(0%)' }}
              exit={{ transform: 'translateX(-100%)' }}
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.9, ease: [0.65, 0, 0.35, 1] }
              }
            >
              <m.span
                className='ea-book-3d'
                style={coverStyle}
                initial={cycled ? false : { y: '18%', opacity: 0 }}
                animate={started ? { y: '0%', opacity: 1 } : undefined}
                transition={reveal(reduceMotion, delays.book + 0.35, 1.1)}
              >
                <span className='ea-book-back' />
                <span className='ea-book-edge' />
                <span className='ea-book-spine'>
                  <span>{book.title}</span>
                </span>
                <span className='ea-book-page' dir='rtl'>
                  <span className='ea-book-page-text'>{book.text}</span>
                  <span className='ea-book-folio'>{BOOK_CARD.folio}</span>
                </span>
                <span className='ea-book-hinge'>
                  <m.span className='ea-book-cover' style={{ rotateY: coverRotate }}>
                    <span className='ea-book-cover-front' dir='rtl'>
                      <CoverArt className='ea-book-art' />
                      <span className='ea-book-title'>
                        {book.coverLines.map((line) => (
                          <span key={line} className='block'>
                            {line}
                          </span>
                        ))}
                      </span>
                      <span className='ea-book-byline'>
                        <span>{`${NAME.first} ${NAME.last}`.trim()}</span>
                      </span>
                    </span>
                    <span className='ea-book-cover-inside' dir='rtl'>
                      <span className='ea-book-page-chapter'>{book.chapter}</span>
                      <span className='ea-book-inside-title'>{book.chapterTitle}</span>
                    </span>
                  </m.span>
                </span>
              </m.span>
            </m.span>
          </AnimatePresence>
        </span>
      </m.button>
      <p className='sr-only' aria-live='polite'>
        {open ? `${book.title}. ${book.chapter}: ${book.chapterTitle}. ${book.text}` : ''}
      </p>

      <figcaption className='ea-book-caption flex items-center gap-3' dir='rtl'>
        <m.span
          className='ea-book-label text-ea-ink ms-0 me-auto text-[15px] font-bold whitespace-nowrap'
          initial={{ opacity: 0, transform: 'translateX(12px)' }}
          animate={started ? { opacity: 1, transform: 'translateX(0px)' } : undefined}
          transition={reveal(reduceMotion, delays.book + 0.45, 0.8)}
        >
          <m.span
            key={index}
            className='block'
            initial={{ opacity: 0, transform: 'translateY(6px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
          >
            {book.label}
          </m.span>
        </m.span>
        <m.span
          className='ea-book-topics text-ea-muted text-[13px] whitespace-nowrap'
          initial={{ opacity: 0 }}
          animate={started ? { opacity: 1 } : undefined}
          transition={reveal(reduceMotion, delays.book + 0.6, 0.8)}
        >
          <m.span
            key={index}
            className='block'
            initial={{ opacity: 0, transform: 'translateY(6px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
          >
            {book.topics.map((topic, position) => (
              <Fragment key={topic}>
                {position > 0 && (
                  <span aria-hidden className='text-ea-accent'>
                    {' / '}
                  </span>
                )}
                {topic}
              </Fragment>
            ))}
          </m.span>
        </m.span>
        <m.a
          href={BOOK_CARD.href}
          aria-label={book.title}
          className='ea-book-arrow relative shrink-0 rounded-full after:absolute after:-inset-2'
          initial={{ transform: 'scale(0) rotate(-90deg)' }}
          animate={started ? { transform: 'scale(1) rotate(0deg)' } : undefined}
          transition={reveal(reduceMotion, delays.book + 0.7, 0.7)}
        >
          <span className='ea-cta-mark ea-cta-diagonal'>
            <ArrowUpRightIcon
              aria-hidden
              className='ea-cta-arrow ea-cta-arrow-out'
              strokeWidth={2}
            />
            <ArrowUpRightIcon
              aria-hidden
              className='ea-cta-arrow ea-cta-arrow-in'
              strokeWidth={2}
            />
          </span>
        </m.a>
      </figcaption>
    </figure>
  );
};

const DEPTH_SPRING = { stiffness: 50, damping: 18, mass: 0.9 };
const SPOT_SPRING = { stiffness: 380, damping: 36, mass: 0.6 };

const HeroSection = () => {
  const { BOOKS, IMAGES, LETTER: letter, MOTION, NAME, REDUCED } = useElias();
  const [opened, setOpened] = useState(false);
  const [spotReady, setSpotReady] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const spotOpenRef = useRef(false);

  const reduceMotion = useReduce();
  const finePointer = useMediaQuery(MEDIA.finePointer);
  const composition = useMediaQuery(MEDIA.composition);
  const mediaReduced = useMediaQuery(MEDIA.reducedMotion);
  const prefersReduced = REDUCED ?? mediaReduced;
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const depthX = useSpring(pointerX, DEPTH_SPRING);
  const depthY = useSpring(pointerY, DEPTH_SPRING);
  const firstX = useTransform(depthX, (value) => value * -MOTION.depth.first);
  const firstY = useTransform(depthY, (value) => value * -MOTION.depth.first * 0.4);
  const lastX = useTransform(depthX, (value) => value * -MOTION.depth.last);
  const lastY = useTransform(depthY, (value) => value * -MOTION.depth.last * 0.3);
  const portraitX = useTransform(depthX, (value) => value * MOTION.depth.portrait);

  const spotX = useMotionValue(0);
  const spotY = useMotionValue(0);
  const spotRadius = useMotionValue(0);
  const spotCentreX = useSpring(spotX, SPOT_SPRING);
  const spotCentreY = useSpring(spotY, SPOT_SPRING);
  const spotXVar = useMotionTemplate`${spotCentreX}px`;
  const spotYVar = useMotionTemplate`${spotCentreY}px`;
  const spotRadiusVar = useMotionTemplate`${spotRadius}px`;

  const { delays, spotlight } = MOTION;
  const depthActive = finePointer && !reduceMotion;
  const spotActive = depthActive && composition && spotReady;
  const started = opened || prefersReduced;
  const cursorActive = finePointer && !prefersReduced;

  const spotStyle = {
    '--ea-spot-x': spotXVar,
    '--ea-spot-y': spotYVar,
    '--ea-spot-r': spotRadiusVar
  } as MotionStyle;

  useEffect(() => {
    if (!started) return;
    const timer = window.setTimeout(() => setSpotReady(true), spotlight.readyAfter * 1000);
    return () => window.clearTimeout(timer);
  }, [started, spotlight.readyAfter]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let visible = true;
    const update = () => setOnScreen(visible && !document.hidden);

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });

    observer.observe(section);
    document.addEventListener('visibilitychange', update);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  const handleSplashOpen = useCallback(() => setOpened(true), []);

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!depthActive) return;

    pointerX.set((event.clientX / window.innerWidth) * 2 - 1);
    pointerY.set((event.clientY / window.innerHeight) * 2 - 1);

    if (!spotActive || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (!spotOpenRef.current) {
      spotOpenRef.current = true;
      if (spotRadius.get() < 1) {
        spotCentreX.jump(x);
        spotCentreY.jump(y);
      }
      animate(spotRadius, spotlight.radius, { duration: 0.6, ease: EASE });
    }

    spotX.set(x);
    spotY.set(y);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    spotOpenRef.current = false;
    animate(spotRadius, 0, { duration: 0.45, ease: EASE });
  };

  return (
    <section
      ref={sectionRef}
      id='top'
      dir='ltr'
      aria-label={`${NAME.first} ${NAME.last}`}
      className={cn(
        'ea-hero bg-ea-page text-ea-ink font-ea-sans relative',
        cursorActive && 'ea-has-cursor'
      )}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <AuthorInkFilters />
      {cursorActive && <InkCursor />}
      {!prefersReduced && <InkSplash onOpen={handleSplashOpen} />}

      <IntroContext.Provider value={started}>
        <HeroNavbar />

        <div className='ea-wrap ea-stage'>
          <m.div ref={canvasRef} className='ea-canvas' style={spotStyle}>
            <div className='ea-figure'>
              <div className='ea-layer ea-layer-name ea-layer-base'>
                <h1 className='ea-name font-ea-display font-black uppercase'>
                  <span className='sr-only'>{`${NAME.first} ${NAME.last}`}</span>

                  <m.span className='ea-name-first text-ea-accent' style={{ x: firstX, y: firstY }}>
                    <MaskedWord text={NAME.first} delay={delays.first} from='below' />
                  </m.span>
                  <m.span className='ea-name-last text-ea-ink' style={{ x: lastX, y: lastY }}>
                    <MaskedWord text={NAME.last} delay={delays.last} from='above' reverse />
                  </m.span>
                </h1>
              </div>

              {spotActive && (
                <div aria-hidden className='ea-layer ea-layer-name ea-layer-ink'>
                  <div className='ea-name font-ea-display font-black uppercase'>
                    <m.span className='ea-name-first ea-ink-first' style={{ x: firstX, y: firstY }}>
                      {NAME.first}
                    </m.span>
                    <m.span className='ea-name-last ea-ink-last' style={{ x: lastX, y: lastY }}>
                      {NAME.last}
                    </m.span>
                  </div>
                </div>
              )}

              <div className='ea-layer ea-layer-portrait ea-layer-base'>
                {IMAGES.portrait && (
                  <m.img
                    src={IMAGES.portrait.src}
                    alt={IMAGES.portrait.alt}
                    width={IMAGES.portrait.width}
                    height={IMAGES.portrait.height}
                    fetchPriority='high'
                    decoding='async'
                    className='ea-portrait ea-portrait-blend origin-bottom'
                    style={{ x: portraitX }}
                    initial={{ clipPath: 'inset(100% 0% 0% 0%)', scale: 1.06 }}
                    animate={started ? { clipPath: 'inset(0% 0% 0% 0%)', scale: 1 } : undefined}
                    transition={reveal(reduceMotion, delays.portrait, 1.3)}
                  />
                )}
              </div>

              {spotActive && IMAGES.portrait && (
                <div aria-hidden className='ea-layer ea-layer-portrait ea-layer-ink'>
                  <m.img
                    src={IMAGES.portrait.src}
                    alt=''
                    width={IMAGES.portrait.width}
                    height={IMAGES.portrait.height}
                    decoding='async'
                    className='ea-portrait ea-portrait-blend ea-ink-portrait'
                    style={{ x: portraitX }}
                  />
                </div>
              )}
            </div>

            <AuthorIntro />
            <OnScreenContext.Provider value={onScreen}>
              {letter.messages.length > 0 && <TomorrowLetter />}
              {BOOKS.length > 0 && <FeaturedBook />}
            </OnScreenContext.Provider>
            <SocialLinks />
          </m.div>
        </div>
      </IntroContext.Provider>
    </section>
  );
};

/* ----------------------------- Root ----------------------------- */

const FILL = { width: '100%' } as const;

const BLOCK_CSS = `
[data-slot='elias'],
.ea-hero {
  --color-ea-page: #f8f9fa;
  --color-ea-accent: #e15200;
  --color-ea-ink: #212121;
  --color-ea-muted: #646b75;
  --color-ea-paper: #ffe9db;

  --font-ea-display: var(--font-inter), 'Inter', ui-sans-serif, system-ui, sans-serif;
  --font-ea-sans: var(--font-cairo), var(--font-sans), ui-sans-serif, system-ui, sans-serif;
  --font-ea-mono: var(--font-cairo), ui-monospace, 'Courier New', monospace;
}

.bg-ea-page { background-color: var(--color-ea-page); }
.bg-ea-ink { background-color: var(--color-ea-ink); }
.bg-ea-accent { background-color: var(--color-ea-accent); }
.text-ea-page { color: var(--color-ea-page); }
.text-ea-page\\/70 { color: color-mix(in oklab, var(--color-ea-page) 70%, transparent); }
.text-ea-ink { color: var(--color-ea-ink); }
.text-ea-accent { color: var(--color-ea-accent); }
.text-ea-muted { color: var(--color-ea-muted); }
.border-ea-accent { border-color: var(--color-ea-accent); }
.ring-ea-page { --tw-ring-color: var(--color-ea-page); }
.font-ea-display { font-family: var(--font-ea-display); }
.font-ea-sans { font-family: var(--font-ea-sans); }
.font-ea-mono { font-family: var(--font-ea-mono); }

.ea-portrait-blend {
  mix-blend-mode: multiply;
}

.ea-hero {
  --ea-gutter: 16px;
  --ea-nav-h: 84px;
  --ea-w: min(100cqw - 2 * var(--ea-gutter), 1440px);
  container-type: inline-size;
  min-height: 100svh;
  overflow: clip;
}

@media (min-width: 640px) {
  .ea-hero { --ea-gutter: 24px; }
}

@media (min-width: 1024px) {
  .ea-hero { --ea-gutter: 40px; }
}

.ea-wrap {
  width: var(--ea-w);
  margin-inline: auto;
}

.ea-nav {
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(4, auto);
  justify-content: space-between;
  align-items: center;
  row-gap: 6px;
  padding-block: 14px 6px;
}

.ea-nav-logo {
  grid-row: 1;
  grid-column: 1 / -1;
  justify-self: center;
}

.ea-nav-cta {
  grid-row: 1;
  grid-column: 1 / -1;
  justify-self: end;
}

.ea-nav-left,
.ea-nav-right {
  display: contents;
  white-space: nowrap;
}

.ea-nav-left > li,
.ea-nav-right > li {
  grid-row: 2;
}

@media (max-width: 1023px) {
  .ea-nav-cta .ea-cta {
    gap: 0;
    padding: 4px;
  }

  .ea-nav-cta .ea-cta-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

.ea-nav-status { display: none; }

.ea-roll {
  position: relative;
  display: inline-block;
  overflow: hidden;
  line-height: 1.4;
}

.ea-roll > span {
  display: block;
  transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-roll > span + span {
  position: absolute;
  inset: 0;
  transform: translateY(100%);
}

@media (hover: hover) {
  .ea-nav-link:hover .ea-roll > span:first-child { transform: translateY(-100%); }
  .ea-nav-link:hover .ea-roll > span + span { transform: translateY(0); }
}

.ea-nav-link { font-size: clamp(13px, 3.4vw, 14px); }

.ea-nav-link[aria-current='page']::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.ea-nav-logo { font-size: 28px; }

@media (min-width: 640px) {
  .ea-nav {
    --ea-nav-u: calc(100cqw / 1280);
    --ea-nav-gap: clamp(16px, 2.6vw, 28px);
    grid-template-columns: 1fr auto 1fr;
    grid-template-areas: 'left logo right';
    justify-content: normal;
    height: var(--ea-nav-h);
    padding-block: 0;
  }

  .ea-nav-logo { grid-area: logo; }
  .ea-nav-left, .ea-nav-right { display: flex; }
  .ea-nav-left { grid-area: left; justify-self: end; gap: var(--ea-nav-gap); margin-right: var(--ea-nav-gap); }
  .ea-nav-right { grid-area: right; justify-self: start; gap: var(--ea-nav-gap); margin-left: var(--ea-nav-gap); }
  .ea-nav-cta { grid-area: right; }
  .ea-nav-link { font-size: clamp(13px, 14 * var(--ea-nav-u), 15px); }
  .ea-nav-logo { font-size: clamp(26px, 29 * var(--ea-nav-u), 32px); }
}

@media (min-width: 1024px) {
  .ea-nav { --ea-nav-gap: clamp(32px, 56 * var(--ea-nav-u), 72px); }
}

@media (min-width: 1280px) {
  .ea-nav-status {
    grid-area: left;
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--color-ea-muted);
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }

  .ea-nav-status-dot {
    position: relative;
    width: 7px;
    height: 7px;
    margin-inline-end: 2px;
    border-radius: 50%;
    background: var(--color-ea-accent);
  }

  .ea-nav-status-dot::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: var(--color-ea-accent);
    animation: ea-breathe 2.4s cubic-bezier(0.16, 1, 0.3, 1) infinite;
  }
}

.ea-cta {
  --ea-cta-mark: 34px;
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  height: 44px;
  padding-inline: 18px 5px;
  overflow: hidden;
  border: 1px solid rgb(33 33 33 / 0.35);
  border-radius: 999px;
  color: var(--color-ea-ink);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  transition: color 0.4s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-cta::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: 50%;
  right: calc(5px + var(--ea-cta-mark) / 2);
  width: var(--ea-cta-mark);
  height: var(--ea-cta-mark);
  margin: calc(var(--ea-cta-mark) / -2) calc(var(--ea-cta-mark) / -2) 0 0;
  border-radius: 50%;
  background: var(--color-ea-ink);
  transform: scale(0);
  transition: transform 0.65s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-cta-mark {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--ea-cta-mark);
  height: var(--ea-cta-mark);
  overflow: hidden;
  border-radius: 50%;
  background: var(--color-ea-accent);
  color: var(--color-ea-page);
  transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-cta-arrow {
  position: absolute;
  width: 44%;
  height: 44%;
  transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.ea-cta-arrow-in { transform: translateX(-160%); }
.ea-cta-diagonal .ea-cta-arrow-in { transform: translate(-160%, 160%); }
.ea-cta:disabled { opacity: 0.4; }

@media (hover: hover) {
  .ea-cta:not(:disabled):hover { border-color: var(--color-ea-ink); color: var(--color-ea-page); }
  .ea-cta:not(:disabled):hover::before { transform: scale(14); }
  .ea-cta:not(:disabled):hover .ea-cta-mark { transform: scale(1.06); }
  .ea-cta:not(:disabled):hover .ea-cta-arrow-out { transform: translateX(160%); }
  .ea-cta-diagonal:not(:disabled):hover .ea-cta-arrow-out { transform: translate(160%, -160%); }
  .ea-cta:not(:disabled):hover .ea-cta-arrow-in { transform: translate(0, 0); }
}

.ea-cta:focus-visible {
  border-color: var(--color-ea-ink);
  color: var(--color-ea-page);
  outline: 2px solid var(--color-ea-accent);
  outline-offset: 3px;
}

.ea-cta:focus-visible::before { transform: scale(14); }

.ea-stage { padding-block: 12px 40px; }

.ea-canvas {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    'figure'
    'intro'
    'pad'
    'book'
    'socials';
  row-gap: 40px;
}

.ea-figure {
  grid-area: figure;
  position: relative;
  container-type: inline-size;
}

.ea-layer { display: contents; }

.ea-ink-first,
.ea-ink-last {
  color: var(--color-ea-accent);
  filter: url(#ea-ink-outline);
}

.ea-ink-last { color: var(--color-ea-ink); }
.ea-ink-portrait { filter: url(#ea-ink-duotone); }

.ea-name {
  position: relative;
  display: flex;
  flex-direction: column;
  line-height: 0.8;
  --ea-mask-top: 0.015em;
  --ea-mask-bottom: 0.015em;
}

.ea-name-first, .ea-name-last { letter-spacing: 0.02em; }
.ea-letter-mask { clip-path: inset(var(--ea-mask-top) -0.25em var(--ea-mask-bottom) -0.25em); }

.ea-name-first { font-size: 27cqw; margin-left: -0.039em; }
.ea-name-last { align-self: flex-end; font-size: 16.5cqw; margin-right: -0.04em; }

.ea-figure::after {
  content: '';
  display: block;
  width: 64cqw;
  height: 60cqw;
  margin: 3cqw 0 0 auto;
  border-radius: 16px 16px 0 0;
  background: var(--color-ea-paper);
}

.ea-portrait {
  position: absolute;
  z-index: 1;
  top: 10cqw;
  left: 4cqw;
  height: calc(100% - 10cqw);
  width: auto;
  max-width: none;
  object-fit: contain;
}

.ea-intro { grid-area: intro; }

.ea-intro-roles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55em;
  font-size: 12px;
  margin-bottom: 14px;
}

.ea-intro-headline {
  font-size: 24px;
  line-height: 1.3;
  margin-bottom: 20px;
}

.ea-intro-rule {
  width: 52px;
  height: 2.5px;
  margin-bottom: 20px;
}

.ea-intro-description {
  max-width: 300px;
  font-size: 15px;
  line-height: 1.7;
}

.ea-book { grid-area: book; }

.ea-book-frame {
  position: relative;
  aspect-ratio: 324 / 207;
  border-radius: 16px;
  background: var(--color-ea-paper);
  container-type: size;
}

.ea-book-caption { margin-top: 12px; }
.ea-socials { grid-area: socials; }

@media (min-width: 640px) {
  .ea-canvas {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-areas:
      'figure figure'
      'intro book'
      'pad pad'
      'socials socials';
    column-gap: 32px;
  }

  .ea-figure::after { height: 48cqw; }
}

.ea-pad { grid-area: pad; position: relative; }

.ea-pad-inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 340px;
}

.ea-letter-sheet,
.ea-letter-envelope-view {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
}

.ea-letter-sheet {
  padding: 24px 22px 18px;
  border-radius: 14px;
  border: 1px solid rgb(33 33 33 / 0.08);
  background: #ffffff;
  box-shadow: 0 18px 40px -22px rgb(33 33 33 / 0.25);
}

.ea-letter-eyebrow {
  padding-left: 72px;
  color: var(--color-ea-muted);
  font-size: 12px;
  font-weight: 700;
}

.ea-letter-stamp {
  position: absolute;
  top: 14px;
  left: 14px;
  display: grid;
  place-items: center;
  width: 68px;
  height: 68px;
  border: 2px solid var(--color-ea-accent);
  border-radius: 50%;
  color: var(--color-ea-accent);
  font-size: 11px;
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
  transform: rotate(-12deg);
  transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.3s, color 0.3s, opacity 0.4s;
  opacity: 0.35;
}

.ea-letter-stamp.is-ready { opacity: 1; }
.ea-letter-stamp.is-pressed {
  background: var(--color-ea-accent);
  color: var(--color-ea-page);
  transform: rotate(0deg) scale(0.86);
}

.ea-letter-greeting {
  display: block;
  margin-top: 18px;
  color: var(--color-ea-ink);
  font-weight: 800;
  font-size: 16px;
}

.ea-letter-field {
  flex: 1;
  width: 100%;
  min-height: 84px;
  margin-top: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-ea-ink);
  font-size: 15px;
  font-weight: 500;
  line-height: 1.75;
}

.ea-letter-read { white-space: pre-wrap; }

.ea-letter-caret {
  display: inline-block;
  width: 0.45em;
  height: 1.05em;
  margin-inline-start: 3px;
  background: var(--color-ea-accent);
  vertical-align: -0.2em;
  animation: ea-caret 1s steps(2, jump-none) infinite;
}

@keyframes ea-caret { 50% { opacity: 0; } }

.ea-letter-meta {
  margin-top: auto;
  color: var(--color-ea-muted);
  font-size: 11px;
  font-weight: 600;
}

.ea-letter-envelope-view {
  align-items: center;
  justify-content: center;
  gap: 18px;
  text-align: center;
}

.ea-letter-envelope-view .ea-letter-eyebrow { padding-left: 0; }

.ea-envelope {
  position: relative;
  display: block;
  width: min(100%, 300px);
  aspect-ratio: 1.62;
  border-radius: 8px;
  background: #f5dfcf;
  box-shadow: 0 22px 40px -22px rgb(33 33 33 / 0.35), 0 2px 6px -2px rgb(33 33 33 / 0.14);
  container-type: inline-size;
  perspective: 900px;
}

.ea-envelope > span { position: absolute; }

.ea-envelope-letter {
  inset: 6% 7% auto;
  height: 86%;
  border-radius: 4px;
  background:
    repeating-linear-gradient(to bottom, transparent 0 9cqw, rgb(33 33 33 / 0.18) 9cqw 9.6cqw) 12% 22% / 62% 40% no-repeat,
    #ffffff;
  box-shadow: 0 2px 6px rgb(33 33 33 / 0.12);
}

.ea-envelope-side { inset: 0; border-radius: 8px; background: #fae8dc; }
.ea-envelope-left { clip-path: polygon(0 0, 52% 56%, 0 100%); }
.ea-envelope-right { clip-path: polygon(100% 0, 48% 56%, 100% 100%); }
.ea-envelope-bottom { inset: 0; border-radius: 8px; background: #fff3eb; clip-path: polygon(0 100%, 50% 47%, 100% 100%); }

.ea-envelope-flap {
  inset: 0 0 auto;
  height: 60%;
  filter: drop-shadow(0 3px 3px rgb(33 33 33 / 0.14));
  transform-origin: top center;
}

.ea-envelope-flap-shape {
  position: absolute;
  inset: 0;
  border-radius: 8px 8px 0 0;
  background: linear-gradient(to bottom, #f2d2bc, #f7dfd0);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}

.ea-wax-seal {
  top: 60%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 17cqw;
  aspect-ratio: 1;
  margin: -8.5cqw 0 0 -8.5cqw;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #ff8d4c, var(--color-ea-accent) 58%, #b84200);
  box-shadow: 0 3px 6px rgb(33 33 33 / 0.28), inset 0 0 0 0.9cqw rgb(255 255 255 / 0.18);
  color: #ffffff;
  font-size: 6.5cqw;
  font-weight: 900;
  line-height: 1;
}

.ea-postmark {
  right: 7%;
  bottom: 9%;
  display: grid;
  place-items: center;
  align-content: center;
  width: 23cqw;
  aspect-ratio: 1;
  border: 0.5cqw solid var(--color-ea-accent);
  border-radius: 50%;
  color: var(--color-ea-accent);
  font-size: 2.6cqw;
  font-weight: 700;
  line-height: 1.35;
  text-transform: uppercase;
  opacity: 0.88;
}

.ea-postmark::before {
  content: '';
  position: absolute;
  inset: 7%;
  border: 0.25cqw solid currentColor;
  border-radius: 50%;
}

.ea-postmark::after {
  content: '';
  position: absolute;
  top: 30%;
  right: 100%;
  width: 26cqw;
  height: 40%;
  background: repeating-linear-gradient(to bottom, currentColor 0 0.4cqw, transparent 0.4cqw 2.2cqw);
  opacity: 0.7;
}

.ea-postmark-date { font-family: var(--font-ea-display); font-weight: 600; }

@media (min-width: 1024px) and (min-aspect-ratio: 5/4) {
  .ea-hero {
    display: grid;
    grid-template-rows: auto 1fr;
  }

  .ea-stage {
    position: relative;
    min-height: calc(var(--ea-w) * 621 / 1600 + 40px);
    padding: 0;
  }

  .ea-canvas {
    --ea-u: max(min(100cqw / 1280, (100cqh - 40px) / 621), 100cqw / 1600);
    --ea-slack: max(0px, 100cqh - 685 * var(--ea-u));
    --ea-head: calc(55 * var(--ea-u));
    --ea-portrait-max: max(700 * var(--ea-u), 560px);
    --ea-portrait-left: max(100cqw - 1040 * var(--ea-u), 240px);
    --ea-top: max(10 * var(--ea-u) + var(--ea-slack) * 0.15, 100cqh - var(--ea-portrait-max) - var(--ea-head));
    --ea-portrait-h: min(100cqh - var(--ea-top) - var(--ea-head), var(--ea-portrait-max));
    --ea-last-top: calc(var(--ea-top) + 236 * var(--ea-u));
    --ea-last-base: calc(var(--ea-top) + 392 * var(--ea-u));
    position: absolute;
    inset: 0;
    display: block;
    container-type: size;
  }

  .ea-figure { display: contents; }

  .ea-layer {
    position: absolute;
    inset: 0;
    display: block;
    pointer-events: none;
  }

  .ea-layer-name { z-index: 0; }
  .ea-layer-portrait { z-index: 2; }

  .ea-layer-base {
    --ea-spot: radial-gradient(
      circle var(--ea-spot-r, 0px) at var(--ea-spot-x, 0px) var(--ea-spot-y, 0px),
      transparent calc(var(--ea-spot-r, 0px) - 1px),
      #000 calc(var(--ea-spot-r, 0px) + 1px)
    );
    mask-image: var(--ea-spot);
    -webkit-mask-image: var(--ea-spot);
  }

  .ea-layer-ink {
    --ea-spot: radial-gradient(
      circle var(--ea-spot-r, 0px) at var(--ea-spot-x, 0px) var(--ea-spot-y, 0px),
      #000 calc(var(--ea-spot-r, 0px) + 1px),
      transparent calc(var(--ea-spot-r, 0px) + 2px)
    );
    mask-image: var(--ea-spot);
    -webkit-mask-image: var(--ea-spot);
  }

  .ea-name {
    --ea-mask-top: 0.115em;
    --ea-mask-bottom: 0.115em;
    position: static;
    display: block;
    line-height: 1;
  }

  .ea-name-first, .ea-name-last { position: absolute; white-space: nowrap; }

  .ea-name-first {
    top: calc(var(--ea-top) - 0.136em);
    left: -0.035em;
    margin: 0;
    font-size: calc(290 * var(--ea-u));
  }

  .ea-name-last {
    top: calc(var(--ea-last-top) - 0.136em);
    right: -0.03em;
    margin: 0;
    font-size: calc(170 * var(--ea-u));
  }

  .ea-figure::after { display: none; }

  .ea-pad {
    position: absolute;
    z-index: 1;
    top: calc(var(--ea-last-base) + 14 * var(--ea-u));
    left: calc(640 * var(--ea-u));
    width: calc(100% - 640 * var(--ea-u));
    height: calc(100% - var(--ea-last-base) - 14 * var(--ea-u));
  }

  .ea-pad-inner {
    min-height: 0;
    padding: calc(14 * var(--ea-u)) calc(12 * var(--ea-u)) 0 calc(155 * var(--ea-u));
  }

  .ea-letter-sheet {
    padding: calc(22 * var(--ea-u)) calc(24 * var(--ea-u)) calc(18 * var(--ea-u));
    border-radius: 16px 16px 0 0;
  }

  .ea-letter-eyebrow, .ea-letter-meta { font-size: max(11px, 12 * var(--ea-u)); }

  .ea-letter-stamp {
    top: calc(14 * var(--ea-u));
    left: calc(16 * var(--ea-u));
    width: max(58px, 68 * var(--ea-u));
    height: max(58px, 68 * var(--ea-u));
    font-size: max(9px, 10.5 * var(--ea-u));
  }

  .ea-letter-greeting { margin-top: calc(16 * var(--ea-u)); font-size: max(14px, 16 * var(--ea-u)); }
  .ea-letter-field { min-height: 0; font-size: max(13px, 15 * var(--ea-u)); }
  .ea-envelope { width: min(100%, 300 * var(--ea-u)); }

  .ea-portrait {
    z-index: 2;
    top: calc(100% - var(--ea-portrait-h) + 20 * var(--ea-u));
    left: var(--ea-portrait-left);
    height: calc(var(--ea-portrait-h) - 20 * var(--ea-u));
  }

  .ea-intro {
    position: absolute;
    z-index: 3;
    top: calc(var(--ea-last-top) + 34 * var(--ea-u));
    left: 0;
    width: calc(275 * var(--ea-u));
  }

  .ea-intro-roles {
    gap: 0.35em 0.5em;
    font-size: max(11px, 11.5 * var(--ea-u));
    margin-bottom: calc(14 * var(--ea-u));
  }

  .ea-intro-headline {
    font-size: max(18px, 24 * var(--ea-u));
    line-height: 1.3;
    margin-bottom: calc(20 * var(--ea-u));
  }

  .ea-intro-rule { width: calc(52 * var(--ea-u)); margin-bottom: calc(20 * var(--ea-u)); }
  .ea-intro-description { max-width: calc(265 * var(--ea-u)); font-size: max(13.5px, 15 * var(--ea-u)); line-height: 1.7; }

  .ea-book {
    position: absolute;
    z-index: 1;
    top: var(--ea-top);
    right: 0;
    width: calc(344 * var(--ea-u));
  }

  .ea-book-frame {
    border-radius: calc(16 * var(--ea-u));
    height: calc(200 * var(--ea-u));
    aspect-ratio: auto;
  }

  .ea-book-caption { gap: calc(10 * var(--ea-u)); margin-top: calc(8 * var(--ea-u)); }
  .ea-book-label { font-size: max(12px, 14 * var(--ea-u)); }
  .ea-book-topics { font-size: max(11px, 12.5 * var(--ea-u)); }

  .ea-socials {
    position: absolute;
    z-index: 3;
    font-size: max(12px, 13 * var(--ea-u));
    top: max(var(--ea-last-top) + 44 * var(--ea-u) + max(295 * var(--ea-u), 270px), 100% - 68 * var(--ea-u) - 36px);
    left: 0;
  }
}

.ea-link { position: relative; }
.ea-book-arrow .ea-cta-mark { --ea-cta-mark: clamp(22px, 28 * var(--ea-u, 1px), 28px); }

@media (hover: hover) {
  .ea-link::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    bottom: calc(50% - 0.95em);
    height: 1px;
    background: currentColor;
    transform: scaleX(0);
    transform-origin: right;
    transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .ea-link:hover::after { transform: scaleX(1); transform-origin: left; }
  .ea-book:hover .ea-book-arrow .ea-cta-arrow-out { transform: translate(160%, -160%); }
  .ea-book:hover .ea-book-arrow .ea-cta-arrow-in { transform: translate(0, 0); }
}

.ea-splash-name {
  width: min(88vw, 130svh);
  max-height: 70%;
  height: auto;
  overflow: visible;
}

@media (prefers-reduced-motion: reduce) {
  .ea-splash { display: none; }
}

.ea-has-cursor, .ea-has-cursor * { cursor: none; }

.ea-book-slot {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  transform-style: preserve-3d;
}

.ea-book-stage {
  position: absolute;
  inset: 0;
  text-align: right;
  display: grid;
  place-items: center;
  perspective: 900px;
}

.ea-book-shadow {
  position: absolute;
  bottom: 9cqh;
  width: 46cqh;
  height: 7cqh;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgb(33 33 33 / 0.3), transparent);
  filter: blur(4px);
}

.ea-book-3d {
  --ea-book-depth: 9cqh;
  position: relative;
  display: block;
  height: 74cqh;
  aspect-ratio: 0.72;
  transform-style: preserve-3d;
}

.ea-book-3d > span { position: absolute; }

.ea-book-back {
  display: block;
  inset: 0;
  border-radius: 2px 5px 5px 2px;
  background: color-mix(in srgb, var(--ea-cover, #212121) 78%, black);
  transform: translateZ(calc(var(--ea-book-depth) / -2));
}

.ea-book-edge {
  display: block;
  top: 2%;
  right: 0;
  width: var(--ea-book-depth);
  height: 96%;
  background: repeating-linear-gradient(to right, #f3f4f6 0 1.5px, #e2e5e9 1.5px 2.5px);
  transform: translateX(50%) rotateY(90deg);
}

.ea-book-spine {
  top: 0;
  left: 0;
  width: var(--ea-book-depth);
  height: 100%;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: var(--ea-spine, var(--color-ea-accent));
  transform: translateX(-50%) rotateY(-90deg);
}

.ea-book-spine > span {
  color: var(--ea-cover-type, var(--color-ea-ink));
  font-size: 3.4cqh;
  font-weight: 700;
  white-space: nowrap;
  transform: rotate(90deg);
}

.ea-book-page {
  inset: 2% 3% 2% 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2.5cqh;
  padding: 0 10% 0 14%;
  background: linear-gradient(to right, rgb(33 33 33 / 0.1), transparent 14%), #ffffff;
  transform: translateZ(calc(var(--ea-book-depth) / 2 - 2px));
}

.ea-book-page-chapter {
  color: var(--color-ea-accent);
  font-size: 3.2cqh;
  font-weight: 700;
}

.ea-book-page-text {
  color: #212121;
  font-size: 3.8cqh;
  line-height: 1.65;
}

.ea-book-folio {
  position: absolute;
  bottom: 6%;
  left: 0;
  right: 0;
  color: var(--color-ea-muted);
  font-size: 3cqh;
  text-align: center;
}

.ea-book-hinge {
  inset: 0;
  transform: translateZ(calc(var(--ea-book-depth) / 2));
  transform-style: preserve-3d;
}

.ea-book-cover {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  transform-style: preserve-3d;
}

.ea-book-cover-front,
.ea-book-cover-inside {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  backface-visibility: hidden;
}

.ea-book-cover-front {
  justify-content: space-between;
  padding: 11% 10% 9%;
  border-radius: 2px 5px 5px 2px;
  overflow: hidden;
  background: var(--ea-cover, var(--color-ea-ink));
  color: var(--ea-cover-type, var(--color-ea-page));
  box-shadow: inset 3px 0 0 rgb(255 255 255 / 0.25);
}

.ea-book-cover-inside {
  justify-content: center;
  gap: 2.5cqh;
  padding: 0 12%;
  border-radius: 5px 2px 2px 5px;
  background: linear-gradient(to left, rgb(33 33 33 / 0.1), transparent 14%), #ffffff;
  transform: rotateY(180deg);
}

.ea-book-inside-title {
  color: var(--color-ea-ink);
  font-size: 7.2cqh;
  font-weight: 900;
  line-height: 1.15;
}

.ea-book-title {
  font-size: 8.6cqh;
  font-weight: 900;
  line-height: 1.15;
}

.ea-book-byline {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  font-size: 2.8cqh;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.ea-book-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.ea-book-title, .ea-book-byline { position: relative; }

@keyframes ea-breathe {
  0% { opacity: 0.55; transform: scale(1); }
  70%, 100% { opacity: 0; transform: scale(3); }
}

@media (prefers-reduced-motion: reduce) {
  .ea-nav-status-dot::after,
  .ea-letter-caret { animation: none; }
}
`;

const Elias = ({
  brand = { name: '', href: '#' },
  navLinks = { left: [], right: [] },
  navCta,
  navStatus = { label: '', detail: '' },
  name = { first: '', last: '' },
  intro = { roles: [], headline: [], description: '' },
  portrait,
  books = [],
  bookCard = { href: '#', open: 'استعراض', close: 'إغلاق وعرض البطاقة التالية', folio: '1' },
  letter,
  socialLinks = [],
  motion,
  splash,
  reducedMotion,
  className
}: EliasProps) => {
  const value: EliasContextValue = {
    BRAND: brand,
    NAV_LINKS: navLinks,
    NAV_CTA: navCta,
    NAV_STATUS: navStatus,
    NAME: name,
    INTRO: intro,
    IMAGES: { portrait },
    BOOKS: books,
    BOOK_CARD: bookCard,
    LETTER: letter ?? EMPTY_LETTER,
    SOCIAL_LINKS: socialLinks,
    MOTION: {
      ...DEFAULT_MOTION,
      ...motion,
      delays: { ...DEFAULT_MOTION.delays, ...motion?.delays },
      depth: { ...DEFAULT_MOTION.depth, ...motion?.depth },
      letter: { ...DEFAULT_MOTION.letter, ...motion?.letter },
      spotlight: { ...DEFAULT_MOTION.spotlight, ...motion?.spotlight },
      cursor: { ...DEFAULT_MOTION.cursor, ...motion?.cursor }
    },
    SPLASH: { ...DEFAULT_SPLASH, ...splash },
    REDUCED: reducedMotion
  };

  return (
    <EliasContext.Provider value={value}>
      <LazyMotion features={domAnimation}>
        <style>{BLOCK_CSS}</style>
        <div data-slot='elias' className={cn('bg-ea-page', className)} style={FILL}>
          <HeroSection />
        </div>
      </LazyMotion>
    </EliasContext.Provider>
  );
};

export { Elias };
export default Elias;
