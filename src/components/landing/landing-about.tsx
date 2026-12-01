'use client';

import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { BarChart3, Camera, Layers, Route, Wallet } from 'lucide-react';
import { ScrollReveal } from './landing-motion';

const JOURNEY_STEPS = [
  {
    num: '01',
    icon: Camera,
    title: 'استلام المركبة وبداية الوردية',
    badge: 'توثيق ذكي فوري',
    description:
      'يبدأ المندوب ورديته بضغطة واحدة مع قراءة ذكية للوحة المركبة والعداد، لتُحفظ الحالة التشغيلية لحظياً في السجل المركزي.'
  },
  {
    num: '02',
    icon: Route,
    title: 'تشغيل سلس عبر نينجا وكيتا وهنجرستيشن',
    badge: 'تغطية 3 منصات كبرى',
    description:
      'إدارة موحّدة لمعرفات المنصات الثلاث ومتابعة حية للطلبات المنجزة، مع إشعارات فورية ودعم ميداني مباشر عند الحاجة.'
  },
  {
    num: '03',
    icon: Wallet,
    title: 'توثيق العُهد والوقود والصيانة',
    badge: 'شفافية مالية 100%',
    description:
      'رفع فواتير الوقود والزيت والصيانة والمصروفات الميدانية من الهاتف مباشرة، لتُراجع وتُعتمد آلياً بدون أوراق مفقودة.'
  },
  {
    num: '04',
    icon: BarChart3,
    title: 'تقارير الأداء واعتماد التارجت',
    badge: 'لوحة تحكم لحظية',
    description:
      'مؤشرات إنجاز يومية وشهرية دقيقة للمناديب والمشرفين والإدارة العليا، تضمن العدالة الكاملة وسرعة اتخاذ القرار.'
  }
];

export function LandingAbout() {
  const timelineRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 72%', 'end 65%']
  });

  const railScaleY = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    restDelta: 0.001
  });

  return (
    <section id='about' className='relative py-20 sm:py-28 bg-white overflow-hidden'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start'>
          {/* Right Sticky Column (RTL): Story & Value Prop */}
          <div className='lg:col-span-5 lg:sticky lg:top-28 text-right'>
            <ScrollReveal>
              <span className='inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-800 text-xs font-extrabold mb-4'>
                <Layers className='w-3.5 h-3.5 text-orange-600' />
                <span>رحلة التشغيل اليومية في AAMS</span>
              </span>

              <h2 className='text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-[1.2] mb-5'>
                من لحظة تشغيل المركبة حتى{' '}
                <span className='text-orange-600'>إغلاق التقرير اليومي</span>
              </h2>

              <p className='text-base text-slate-600 leading-relaxed mb-8'>
                صممنا منظومة AAMS لتنهي العشوائية في إدارة أساطيل التوصيل. كل خطوة في الميدان موثقة
                رقمياً، وكل رقم يظهر فوراً أمام المشرف والإدارة بدقة متناهية.
              </p>

              {/* Highlight Box */}
              <div className='rounded-3xl bg-slate-950 text-white p-6 border border-slate-800 shadow-xl'>
                <div className='flex items-center justify-between mb-4'>
                  <span className='text-xs font-bold text-orange-400'>انضباط تشغيلي متكامل</span>
                  <span className='px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold'>
                    مزامنة فورية
                  </span>
                </div>
                <p className='text-sm text-slate-300 leading-relaxed'>
                  سواء كان المندوب في الميدان مع ضعف الشبكة أو المشرف يراجع عشرات الورديات، تعمل
                  المنظومة بسلاسة وتزامن البيانات تلقائياً دون فقدان أي سجل.
                </p>
              </div>
            </ScrollReveal>
          </div>

          {/* Left Column (RTL): Scroll-Driven Progress Timeline */}
          <div ref={timelineRef} className='lg:col-span-7 relative pr-8 sm:pr-12'>
            {/* Background Vertical Track */}
            <div
              aria-hidden='true'
              className='absolute top-3 bottom-3 right-3 sm:right-5 w-[3px] rounded-full bg-slate-200'
            />

            {/* Animated Orange Scroll Progress Rail */}
            <motion.div
              aria-hidden='true'
              style={prefersReducedMotion ? { scaleY: 1 } : { scaleY: railScaleY }}
              className='absolute top-3 bottom-3 right-3 sm:right-5 w-[3px] rounded-full origin-top bg-gradient-to-b from-orange-500 via-amber-500 to-orange-600 shadow-[0_0_14px_rgba(249,115,22,0.55)] will-change-transform'
            />

            <div className='space-y-6'>
              {JOURNEY_STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <ScrollReveal key={step.num} delay={idx * 0.08} direction='up' distance={24}>
                    <div className='relative group'>
                      {/* Timeline Node Dot */}
                      <div className='absolute -right-[31px] sm:-right-[39px] top-6 w-7 h-7 rounded-full bg-white border-[3px] border-orange-500 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform'>
                        <span className='w-2 h-2 rounded-full bg-orange-500' />
                      </div>

                      {/* Step Card */}
                      <div className='rounded-3xl bg-slate-50/80 hover:bg-white border border-slate-200/90 hover:border-orange-300/80 p-6 sm:p-7 shadow-2xs hover:shadow-[0_16px_40px_-16px_rgba(15,23,42,0.12)] transition-all duration-300 text-right'>
                        <div className='flex flex-wrap items-center justify-between gap-3 mb-4'>
                          <div className='flex items-center gap-3'>
                            <div className='w-11 h-11 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-600 flex items-center justify-center shrink-0'>
                              <Icon className='w-5 h-5' />
                            </div>
                            <span className='text-xs font-extrabold text-orange-700 bg-orange-50 border border-orange-200/80 px-3 py-1 rounded-full'>
                              {step.badge}
                            </span>
                          </div>
                          <span className='text-2xl font-black text-slate-200 group-hover:text-orange-200 transition-colors font-mono'>
                            {step.num}
                          </span>
                        </div>

                        <h3 className='text-xl font-black text-slate-900 mb-2'>{step.title}</h3>
                        <p className='text-sm text-slate-600 leading-relaxed'>{step.description}</p>
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
