'use client';

import React from 'react';
import { Car, Fingerprint, LayoutGrid, ShieldCheck, Target, Users, Wallet } from 'lucide-react';
import { ScrollReveal, SpotlightCard } from './landing-motion';

export function LandingFeatures() {
  return (
    <section
      id='features'
      className='relative py-20 sm:py-28 bg-slate-950 text-white overflow-hidden'
    >
      {/* Subtle Ambient Glow */}
      <div aria-hidden='true' className='pointer-events-none absolute inset-0'>
        <div className='absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[340px] rounded-full bg-orange-600/12 blur-[130px]' />
      </div>

      <div className='relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        {/* Section Heading */}
        <ScrollReveal className='text-center max-w-3xl mx-auto mb-14'>
          <span className='inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/12 text-orange-300 text-xs font-extrabold mb-4'>
            <LayoutGrid className='w-3.5 h-3.5' />
            <span>مزايا منظومة AAMS</span>
          </span>

          <h2 className='text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight mb-4'>
            كل أدوات التشغيل في{' '}
            <span className='bg-gradient-to-l from-orange-400 to-amber-300 bg-clip-text text-transparent'>
              منصة واحدة متكاملة
            </span>
          </h2>

          <p className='text-base sm:text-lg text-slate-400 leading-relaxed'>
            بنية تقنية حديثة صُممت خصيصاً لطبيعة شركات التوصيل والخدمات اللوجستية في المملكة.
          </p>
        </ScrollReveal>

        {/* Asymmetric Bento Grid */}
        <div className='grid grid-cols-1 md:grid-cols-6 gap-5'>
          {/* Bento 1 (Large Featured — 4 cols): 3 Portals in One App */}
          <ScrollReveal className='md:col-span-4' delay={0.04}>
            <SpotlightCard
              glowColor='rgba(249, 115, 22, 0.2)'
              className='h-full rounded-3xl bg-gradient-to-br from-[#141826] via-[#11141f] to-[#1a1312] border border-white/10 hover:border-orange-500/40 p-7 sm:p-8 transition-colors text-right'
            >
              <div className='flex flex-col h-full justify-between gap-6'>
                <div>
                  <div className='inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400 mb-5'>
                    <Users className='w-6 h-6' />
                  </div>
                  <h3 className='text-2xl sm:text-3xl font-black text-white mb-3'>
                    3 بوابات مخصصة في تطبيق واحد
                  </h3>
                  <p className='text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl'>
                    تجربة مصممة بدقة لكل دور وظيفي مع عزل كامل للصلاحيات والبيانات بين الفروع والفرق
                    التشغيلية.
                  </p>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                  <div className='p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08]'>
                    <div className='text-xs font-extrabold text-orange-400 mb-1'>بوابة المندوب</div>
                    <div className='text-xs text-slate-300 leading-relaxed'>
                      الورديات، الطلبات، السلف، المركبة، وتقييم الأداء اليومي.
                    </div>
                  </div>
                  <div className='p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08]'>
                    <div className='text-xs font-extrabold text-cyan-400 mb-1'>بوابة المشرف</div>
                    <div className='text-xs text-slate-300 leading-relaxed'>
                      مراجعة الطلبات، اعتماد الورديات، المعرفات، وإدارة العُهد.
                    </div>
                  </div>
                  <div className='p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08]'>
                    <div className='text-xs font-extrabold text-emerald-400 mb-1'>بوابة الإدارة</div>
                    <div className='text-xs text-slate-300 leading-relaxed'>
                      التقارير المركزية، التارجت، المراقبة المالية، والاعتمادات.
                    </div>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </ScrollReveal>

          {/* Bento 2 (2 cols): Fleet & Maintenance */}
          <ScrollReveal className='md:col-span-2' delay={0.1}>
            <SpotlightCard
              glowColor='rgba(56, 189, 248, 0.18)'
              className='h-full rounded-3xl bg-[#11141f] border border-white/10 hover:border-cyan-400/40 p-7 transition-colors text-right'
            >
              <div className='inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 mb-5'>
                <Car className='w-6 h-6' />
              </div>
              <h3 className='text-xl font-black text-white mb-2.5'>إدارة الأسطول والصيانة</h3>
              <p className='text-sm text-slate-400 leading-relaxed mb-5'>
                متابعة دقيقة لحالة المركبات، قراءات العدادات، تنبيهات تغيير الزيت الدورية، وطلبات
                الصيانة الميدانية.
              </p>
              <div className='flex flex-wrap gap-2'>
                <span className='px-2.5 py-1 rounded-lg bg-white/[0.05] text-[11px] font-semibold text-slate-300'>
                  تدقيق العداد
                </span>
                <span className='px-2.5 py-1 rounded-lg bg-white/[0.05] text-[11px] font-semibold text-slate-300'>
                  تغيير الزيت
                </span>
                <span className='px-2.5 py-1 rounded-lg bg-white/[0.05] text-[11px] font-semibold text-slate-300'>
                  سجلات الوقود
                </span>
              </div>
            </SpotlightCard>
          </ScrollReveal>

          {/* Bento 3 (2 cols): Custody & Finance */}
          <ScrollReveal className='md:col-span-2' delay={0.14}>
            <SpotlightCard
              glowColor='rgba(16, 185, 129, 0.18)'
              className='h-full rounded-3xl bg-[#11141f] border border-white/10 hover:border-emerald-400/40 p-7 transition-colors text-right'
            >
              <div className='inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 mb-5'>
                <Wallet className='w-6 h-6' />
              </div>
              <h3 className='text-xl font-black text-white mb-2.5'>العُهد والمصروفات والسلف</h3>
              <p className='text-sm text-slate-400 leading-relaxed mb-5'>
                نظام مالي دقيق لصرف العُهد وتسوية الفواتير اليومية وطلبات السلف مع تصدير تقارير فورية
                معتمدة.
              </p>
              <div className='flex flex-wrap gap-2'>
                <span className='px-2.5 py-1 rounded-lg bg-white/[0.05] text-[11px] font-semibold text-slate-300'>
                  فواتير مصوّرة
                </span>
                <span className='px-2.5 py-1 rounded-lg bg-white/[0.05] text-[11px] font-semibold text-slate-300'>
                  تصفية شهرية
                </span>
              </div>
            </SpotlightCard>
          </ScrollReveal>

          {/* Bento 4 (2 cols): Targets & Performance */}
          <ScrollReveal className='md:col-span-2' delay={0.18}>
            <SpotlightCard
              glowColor='rgba(251, 191, 36, 0.18)'
              className='h-full rounded-3xl bg-[#11141f] border border-white/10 hover:border-amber-400/40 p-7 transition-colors text-right'
            >
              <div className='inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 mb-5'>
                <Target className='w-6 h-6' />
              </div>
              <h3 className='text-xl font-black text-white mb-2.5'>التارجت ومؤشرات الأداء</h3>
              <p className='text-sm text-slate-400 leading-relaxed mb-5'>
                لوحات متابعة حية لنسب تحقيق التارجت اليومي والشهري لكل منصة ولكل مندوب بشفافية تامة.
              </p>
              <div className='flex flex-wrap gap-2'>
                <span className='px-2.5 py-1 rounded-lg bg-white/[0.05] text-[11px] font-semibold text-slate-300'>
                  تقارير يومية
                </span>
                <span className='px-2.5 py-1 rounded-lg bg-white/[0.05] text-[11px] font-semibold text-slate-300'>
                  مقارنة المنصات
                </span>
              </div>
            </SpotlightCard>
          </ScrollReveal>

          {/* Bento 5 (2 cols): Security & Biometrics */}
          <ScrollReveal className='md:col-span-2' delay={0.22}>
            <SpotlightCard
              glowColor='rgba(249, 115, 22, 0.18)'
              className='h-full rounded-3xl bg-[#11141f] border border-white/10 hover:border-orange-400/40 p-7 transition-colors text-right'
            >
              <div className='flex items-center gap-2.5 mb-5'>
                <div className='inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400'>
                  <ShieldCheck className='w-6 h-6' />
                </div>
                <div className='inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/[0.05] border border-white/10 text-slate-300'>
                  <Fingerprint className='w-5 h-5' />
                </div>
              </div>
              <h3 className='text-xl font-black text-white mb-2.5'>حماية مؤسسية وبصمة حيوية</h3>
              <p className='text-sm text-slate-400 leading-relaxed'>
                دخول آمن عبر البصمة وتشفير كامل للجلسات، مع صلاحيات معزولة لكل فرع وسجل تدقيق شامل
                لكل عملية.
              </p>
            </SpotlightCard>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
