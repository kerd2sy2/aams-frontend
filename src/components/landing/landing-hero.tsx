'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Gauge,
  Radio,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { AnimatedCounter } from './landing-motion';

const HERO_PLATFORMS = [
  {
    id: 'ninja',
    name: 'نينجا',
    en: 'Ninja',
    logo: '/ninja.png',
    accent: 'from-cyan-500/20 to-cyan-500/5 border-cyan-400/25',
    dot: 'bg-cyan-400',
    status: 'تشغيل نشط'
  },
  {
    id: 'keeta',
    name: 'كيتا',
    en: 'Keeta',
    logo: '/keeta.png',
    accent: 'from-emerald-500/20 to-emerald-500/5 border-emerald-400/25',
    dot: 'bg-emerald-400',
    status: 'تشغيل نشط'
  },
  {
    id: 'hungerstation',
    name: 'هنجرستيشن',
    en: 'HungerStation',
    logo: '/hungerstation.png',
    accent: 'from-amber-400/20 to-amber-500/5 border-amber-400/30',
    dot: 'bg-amber-400',
    status: 'تشغيل نشط'
  }
];

const HERO_STATS = [
  {
    value: 15000,
    prefix: '+',
    suffix: '',
    label: 'طلب يومي مُدار بكفاءة',
    decimals: 0
  },
  {
    value: 3,
    prefix: '',
    suffix: '',
    label: 'منصات توصيل كبرى معتمدة',
    decimals: 0
  },
  {
    value: 99.4,
    prefix: '',
    suffix: '%',
    label: 'دقة التوثيق والمتابعة الميدانية',
    decimals: 1
  },
  {
    value: 24,
    prefix: '',
    suffix: '/7',
    label: 'غرفة عمليات ودعم تشغيلي',
    decimals: 0
  }
];

export function LandingHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start']
  });

  // Scroll-driven parallax transforms on the hero cockpit showcase
  const cockpitY = useTransform(scrollYProgress, [0, 1], [0, -56]);
  const cockpitScale = useTransform(scrollYProgress, [0, 1], [1, 0.96]);
  const floatCardTopY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const floatCardBottomY = useTransform(scrollYProgress, [0, 1], [0, -35]);

  return (
    <section
      ref={sectionRef}
      className='relative min-h-[92vh] bg-[#090a0f] text-white pt-28 pb-16 sm:pt-36 sm:pb-24 overflow-hidden'
    >
      {/* Background Architectural Grid + Ambient Orbs */}
      <div aria-hidden='true' className='pointer-events-none absolute inset-0'>
        <div
          className='absolute inset-0 opacity-[0.18]'
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'radial-gradient(ellipse 75% 65% at 50% 25%, #000 35%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 75% 65% at 50% 25%, #000 35%, transparent 100%)'
          }}
        />
        <div className='absolute -top-40 right-[-10%] w-[540px] h-[540px] rounded-full bg-orange-600/20 blur-[130px]' />
        <div className='absolute top-1/3 left-[-8%] w-[440px] h-[440px] rounded-full bg-amber-500/12 blur-[120px]' />
        <div className='absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-[#090a0f] to-transparent' />
      </div>

      <div className='relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center'>
          {/* Right Column (RTL): Headline, Copy, CTAs, 3 Platforms */}
          <div className='lg:col-span-7 text-right'>
            {/* Status Pill */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className='inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.06] border border-white/12 text-xs sm:text-sm font-semibold text-orange-300 mb-6 backdrop-blur-md'
            >
              <span className='relative flex h-2.5 w-2.5'>
                <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75' />
                <span className='relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500' />
              </span>
              <span>شركة أسطول التوصيل للخدمات اللوجستية • المملكة العربية السعودية</span>
            </motion.div>

            {/* Main Headline */}
            <motion.h1
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className='text-4xl sm:text-5xl lg:text-[58px] font-black tracking-tight leading-[1.14] text-white mb-6'
            >
              منظومة تشغيل الأساطيل{' '}
              <span className='bg-gradient-to-l from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent'>
                بدقة لحظية واحترافية
              </span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className='text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mb-8'
            >
              ندير عمليات التوصيل الميداني، الورديات، المركبات، العُهد المالية، وتقييم الأداء اليومي
              للمناديب عبر منظومة تقنية متكاملة تربط الميدان بغرفة العمليات لحظة بلحظة.
            </motion.p>

            {/* Action Buttons */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className='flex flex-wrap items-center gap-3.5 mb-10'
            >
              <a
                href='#download'
                className='group inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl text-sm sm:text-base font-extrabold text-white bg-gradient-to-l from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 shadow-[0_12px_32px_-8px_rgba(249,115,22,0.7)] transition-all active:scale-[0.98]'
              >
                <Download className='w-5 h-5' />
                <span>حمّل تطبيق المندوب</span>
                <ArrowLeft className='w-4 h-4 transition-transform group-hover:-translate-x-1' />
              </a>

              <Link
                href='/login'
                className='inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl text-sm sm:text-base font-bold text-slate-100 bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 hover:border-white/25 backdrop-blur-md transition-all active:scale-[0.98]'
              >
                <ShieldCheck className='w-5 h-5 text-orange-400' />
                <span>بوابة المشرفين والإدارة</span>
              </Link>
            </motion.div>

            {/* 3 Official Platforms Trust Strip */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className='text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2'>
                <Sparkles className='w-3.5 h-3.5 text-orange-400' />
                <span>شريك تشغيل معتمد لأكبر منصات التوصيل في المملكة</span>
              </p>

              <div className='flex flex-wrap items-center gap-3'>
                {HERO_PLATFORMS.map((p) => (
                  <a
                    key={p.id}
                    href='#partners'
                    className={`group inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-br ${p.accent} border backdrop-blur-md hover:-translate-y-0.5 transition-all`}
                  >
                    <div className='w-9 h-9 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm shrink-0'>
                      <Image
                        src={p.logo}
                        alt={p.name}
                        width={28}
                        height={28}
                        className='object-contain w-full h-full'
                      />
                    </div>
                    <div className='text-right'>
                      <div className='text-sm font-extrabold text-white leading-tight'>
                        {p.name}
                      </div>
                      <div className='text-[11px] font-medium text-slate-300/80 leading-tight mt-0.5'>
                        {p.en}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Left Column (RTL): Scroll-Driven Parallax Operations Cockpit */}
          <div className='lg:col-span-5 relative mt-4 lg:mt-0'>
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.75, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              style={prefersReducedMotion ? undefined : { y: cockpitY, scale: cockpitScale }}
              className='relative will-change-transform'
            >
              {/* Glow Halo behind Cockpit */}
              <div
                aria-hidden='true'
                className='absolute -inset-4 rounded-[36px] bg-gradient-to-tr from-orange-500/25 via-amber-400/10 to-cyan-500/15 blur-2xl opacity-75'
              />

              {/* Main Glass Cockpit Card */}
              <div className='relative rounded-[28px] bg-[#11141f]/90 border border-white/12 p-5 sm:p-6 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.75)] backdrop-blur-xl'>
                {/* Cockpit Header */}
                <div className='flex items-center justify-between pb-4 mb-5 border-b border-white/[0.08]'>
                  <div className='flex items-center gap-2.5'>
                    <div className='w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400'>
                      <Radio className='w-4 h-4' />
                    </div>
                    <div className='text-right'>
                      <div className='text-sm font-extrabold text-white'>غرفة عمليات AAMS</div>
                      <div className='text-[11px] text-slate-400'>متابعة حية للأسطول والورديات</div>
                    </div>
                  </div>
                  <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300'>
                    <span className='w-1.5 h-1.5 rounded-full bg-emerald-400' />
                    متصل الآن
                  </span>
                </div>

                {/* Live Platforms Telemetry Rows */}
                <div className='space-y-3 mb-5'>
                  {HERO_PLATFORMS.map((p, idx) => (
                    <div
                      key={p.id}
                      className='flex items-center justify-between p-3 rounded-2xl bg-white/[0.04] border border-white/[0.07] hover:border-white/15 transition-colors'
                    >
                      <div className='flex items-center gap-3'>
                        <div className='w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0'>
                          <Image
                            src={p.logo}
                            alt={p.name}
                            width={30}
                            height={30}
                            className='object-contain w-full h-full'
                          />
                        </div>
                        <div className='text-right'>
                          <div className='text-sm font-bold text-white'>{p.name}</div>
                          <div className='text-[11px] text-slate-400 flex items-center gap-1.5'>
                            <span className={`w-1.5 h-1.5 rounded-full ${p.dot}`} />
                            <span>{p.status}</span>
                          </div>
                        </div>
                      </div>

                      <div className='text-left'>
                        <div className='text-xs font-extrabold text-emerald-400' dir='ltr'>
                          {idx === 0 ? '99.6%' : idx === 1 ? '99.3%' : '99.5%'}
                        </div>
                        <div className='text-[10px] text-slate-400'>نسبة الإنجاز</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bottom Operational Mini-Grid */}
                <div className='grid grid-cols-2 gap-3'>
                  <div className='p-3.5 rounded-2xl bg-gradient-to-br from-orange-500/15 to-orange-600/5 border border-orange-500/25'>
                    <div className='flex items-center justify-between mb-2'>
                      <Gauge className='w-4 h-4 text-orange-400' />
                      <span className='text-[10px] font-bold text-orange-300'>توثيق فوري</span>
                    </div>
                    <div className='text-sm font-extrabold text-white'>بداية ونهاية الوردية</div>
                    <div className='text-[11px] text-slate-400 mt-0.5'>قراءة العداد واللوحة</div>
                  </div>

                  <div className='p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08]'>
                    <div className='flex items-center justify-between mb-2'>
                      <Wallet className='w-4 h-4 text-emerald-400' />
                      <span className='text-[10px] font-bold text-emerald-300'>تدقيق آلي</span>
                    </div>
                    <div className='text-sm font-extrabold text-white'>العُهد والمصروفات</div>
                    <div className='text-[11px] text-slate-400 mt-0.5'>فواتير وتصفية لحظية</div>
                  </div>
                </div>
              </div>

              {/* Floating Parallax Badge 1 (Top Left) */}
              <motion.div
                style={prefersReducedMotion ? undefined : { y: floatCardTopY }}
                className='hidden sm:flex items-center gap-2.5 absolute -top-5 -left-6 px-3.5 py-2.5 rounded-2xl bg-[#141826]/95 border border-white/15 shadow-xl backdrop-blur-xl will-change-transform'
              >
                <div className='w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center'>
                  <CheckCircle2 className='w-4 h-4' />
                </div>
                <div className='text-right'>
                  <div className='text-xs font-extrabold text-white'>اعتماد تلقائي</div>
                  <div className='text-[10px] text-slate-400'>تحديث فوري للتارجت</div>
                </div>
              </motion.div>

              {/* Floating Parallax Badge 2 (Bottom Right) */}
              <motion.div
                style={prefersReducedMotion ? undefined : { y: floatCardBottomY }}
                className='hidden sm:flex items-center gap-2.5 absolute -bottom-5 -right-5 px-3.5 py-2.5 rounded-2xl bg-[#141826]/95 border border-orange-500/30 shadow-xl backdrop-blur-xl will-change-transform'
              >
                <div className='w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center'>
                  <TrendingUp className='w-4 h-4' />
                </div>
                <div className='text-right'>
                  <div className='text-xs font-extrabold text-white'>كفاءة الأسطول</div>
                  <div className='text-[10px] text-orange-300'>+28% سرعة إنجاز</div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Bottom Glass KPI Strip */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className='mt-14 sm:mt-20 grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5'
        >
          {HERO_STATS.map((stat, i) => (
            <div
              key={i}
              className='rounded-2xl bg-white/[0.04] border border-white/[0.08] p-5 text-right backdrop-blur-md hover:border-orange-500/35 transition-colors'
            >
              <div className='text-2xl sm:text-3xl font-black text-white tracking-tight mb-1'>
                <AnimatedCounter
                  value={stat.value}
                  prefix={stat.prefix}
                  suffix={stat.suffix}
                  decimals={stat.decimals}
                />
              </div>
              <div className='text-xs sm:text-sm font-medium text-slate-400'>{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
