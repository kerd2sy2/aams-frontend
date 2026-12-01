'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Pause, Play, Sparkles, Zap } from 'lucide-react';
import { ScrollReveal, SpotlightCard } from './landing-motion';

const PARTNERS = [
  {
    id: 'ninja',
    nameAr: 'نينجا',
    nameEn: 'Ninja',
    logo: '/ninja.png',
    tagline: 'توصيل فائق السرعة • Q-Commerce',
    description:
      'تشغيل ميداني منضبط لطلبات نينجا السريعة مع التزام صارم بزمن التسليم وتغطية واسعة لأحياء المدن الرئيسية.',
    highlights: ['متابعة لحظية لورديات التوصيل السريع', 'دقة عالية في توثيق الطلبات اليومية'],
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200/80',
    ringClass: 'group-hover:border-cyan-400/60',
    glowColor: 'rgba(8, 145, 178, 0.14)',
    dotClass: 'bg-cyan-500'
  },
  {
    id: 'keeta',
    nameAr: 'كيتا',
    nameEn: 'Keeta',
    logo: '/keeta.png',
    tagline: 'منصة التوصيل العالمية الرائدة',
    description:
      'شراكة تشغيلية متقدمة لإدارة أساطيل كيتا بالمملكة بكفاءة عالية، مع ربط مباشر للمعرفات ومؤشرات الإنجاز والتارجت.',
    highlights: ['إدارة احترافية لمعرفات المناديب', 'تقارير أداء يومية ومطابقة دقيقة'],
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    ringClass: 'group-hover:border-emerald-400/60',
    glowColor: 'rgba(5, 150, 105, 0.14)',
    dotClass: 'bg-emerald-500'
  },
  {
    id: 'hungerstation',
    nameAr: 'هنجرستيشن',
    nameEn: 'HungerStation',
    logo: '/hungerstation.png',
    tagline: 'أكبر منصة توصيل في المملكة',
    description:
      'تغطية تشغيلية مستمرة لأسطول هنجرستيشن على مدار الساعة، مدعومة بغرفة عمليات ميدانية وصيانة فورية للمركبات.',
    highlights: ['انتشار ميداني على مدار الساعة 24/7', 'دعم فوري للمندوبين والمشرفين'],
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200/80',
    ringClass: 'group-hover:border-amber-400/60',
    glowColor: 'rgba(217, 119, 6, 0.15)',
    dotClass: 'bg-amber-500'
  }
];

const MARQUEE_ITEMS = [
  { label: 'نينجا • Ninja', logo: '/ninja.png' },
  { label: 'كيتا • Keeta', logo: '/keeta.png' },
  { label: 'هنجرستيشن • HungerStation', logo: '/hungerstation.png' },
  { label: 'تشغيل أساطيل 24/7', logo: '/logo.png' }
];

export function LandingPartners() {
  const prefersReducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);

  const isMarqueeRunning = !prefersReducedMotion && !paused;

  return (
    <section
      id='partners'
      className='relative py-20 sm:py-28 bg-gradient-to-b from-slate-50 via-white to-slate-50/60 overflow-hidden'
    >
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        {/* Header */}
        <ScrollReveal className='text-center max-w-3xl mx-auto mb-14'>
          <span className='inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200/80 text-orange-700 text-xs font-extrabold mb-4'>
            <Sparkles className='w-3.5 h-3.5' />
            <span>شركاء النجاح والتشغيل</span>
          </span>

          <h2 className='text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight mb-4'>
            نُشغّل أساطيلنا لخدمة <span className='text-orange-600'>أكبر 3 منصات توصيل</span> بالمملكة
          </h2>

          <p className='text-base sm:text-lg text-slate-600 leading-relaxed'>
            منظومة تشغيل موحدة تربط المناديب والمشرفين بمتطلبات منصات{' '}
            <strong className='text-slate-900'>نينجا</strong> و{' '}
            <strong className='text-slate-900'>كيتا</strong> و{' '}
            <strong className='text-slate-900'>هنجرستيشن</strong> بأعلى معايير الالتزام والجودة.
          </p>
        </ScrollReveal>

        {/* 3 Luxury Partner Bento Cards */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-14'>
          {PARTNERS.map((partner, idx) => (
            <ScrollReveal key={partner.id} delay={idx * 0.1} distance={32}>
              <SpotlightCard
                glowColor={partner.glowColor}
                className={`group h-full rounded-3xl bg-white border border-slate-200/90 ${partner.ringClass} p-7 shadow-[0_8px_30px_-14px_rgba(15,23,42,0.08)] hover:shadow-[0_20px_50px_-18px_rgba(15,23,42,0.16)] hover:-translate-y-1 transition-all duration-300 text-right`}
              >
                <div className='flex flex-col h-full justify-between'>
                  <div>
                    {/* Top Row: Official Logo + Live Badge */}
                    <div className='flex items-start justify-between gap-4 mb-6'>
                      <div className='w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200/80 p-2.5 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform duration-300'>
                        <Image
                          src={partner.logo}
                          alt={`${partner.nameAr} - ${partner.nameEn}`}
                          width={48}
                          height={48}
                          className='object-contain w-full h-full'
                        />
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${partner.badgeClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${partner.dotClass}`} />
                        <span>شريك معتمد</span>
                      </span>
                    </div>

                    {/* Titles */}
                    <div className='mb-3'>
                      <h3 className='text-2xl font-black text-slate-900 tracking-tight'>
                        {partner.nameAr}{' '}
                        <span className='text-sm font-bold text-slate-400 mr-1'>
                          ({partner.nameEn})
                        </span>
                      </h3>
                      <p className='text-xs font-bold text-slate-500 mt-1'>{partner.tagline}</p>
                    </div>

                    <p className='text-sm text-slate-600 leading-relaxed mb-6'>
                      {partner.description}
                    </p>
                  </div>

                  {/* Operational Highlights */}
                  <div className='pt-4 border-t border-slate-100 space-y-2.5'>
                    {partner.highlights.map((item, i) => (
                      <div
                        key={i}
                        className='flex items-center gap-2 text-xs font-semibold text-slate-700'
                      >
                        <CheckCircle2 className='w-4 h-4 text-orange-500 shrink-0' />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </SpotlightCard>
            </ScrollReveal>
          ))}
        </div>

        {/* Smooth Infinite Brand Strip with WCAG Pause Control */}
        <div className='relative rounded-2xl bg-slate-900 border border-slate-800 px-4 py-4 overflow-hidden'>
          <div className='flex items-center justify-between gap-4 mb-3 px-2'>
            <div className='flex items-center gap-2 text-xs font-bold text-slate-300'>
              <Zap className='w-3.5 h-3.5 text-orange-400' />
              <span>تكامل تشغيلي موحّد في تطبيق واحد</span>
            </div>

            {!prefersReducedMotion && (
              <button
                type='button'
                onClick={() => setPaused((p) => !p)}
                className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-slate-200 transition-colors'
              >
                {paused ? (
                  <>
                    <Play className='w-3 h-3 text-orange-400' />
                    <span>تشغيل الحركة</span>
                  </>
                ) : (
                  <>
                    <Pause className='w-3 h-3 text-orange-400' />
                    <span>إيقاف الحركة</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div
            className='relative overflow-hidden'
            style={{
              maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
              WebkitMaskImage:
                'linear-gradient(to right, transparent, black 8%, black 92%, transparent)'
            }}
          >
            <motion.div
              dir='ltr'
              className='flex items-center gap-4 w-max'
              animate={isMarqueeRunning ? { x: ['0%', '-50%'] } : { x: '0%' }}
              transition={
                isMarqueeRunning
                  ? {
                      duration: 26,
                      ease: 'linear',
                      repeat: Infinity
                    }
                  : { duration: 0.2 }
              }
            >
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(
                (item, idx) => (
                  <div
                    key={idx}
                    dir='rtl'
                    className='inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white/[0.06] border border-white/10 shrink-0'
                  >
                    <div className='w-6 h-6 rounded-lg bg-white p-1 flex items-center justify-center shrink-0'>
                      <Image
                        src={item.logo}
                        alt={item.label}
                        width={18}
                        height={18}
                        className='object-contain w-full h-full'
                      />
                    </div>
                    <span className='text-xs font-bold text-slate-100 whitespace-nowrap'>
                      {item.label}
                    </span>
                  </div>
                )
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
