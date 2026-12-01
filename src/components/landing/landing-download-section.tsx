'use client';

import React from 'react';
import { CheckCircle2, ShieldCheck, Smartphone, ExternalLink } from 'lucide-react';
import { QrCard } from './qr-card';
import { ScrollReveal } from './landing-motion';

export const OFFICIAL_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.aams.manadeeb';

interface LandingDownloadSectionProps {
  appUrl?: string;
  logoUrl?: string;
}

const ONBOARDING_STEPS = [
  {
    num: '01',
    title: 'امسح الباركود أو افتح Google Play',
    desc: 'وجّه كاميرا هاتفك نحو الرمز أو اضغط زر التحميل المباشر لتثبيت تطبيق AAMS الرسمي.'
  },
  {
    num: '02',
    title: 'سجّل الدخول برقم الهوية والبصمة',
    desc: 'ادخل بحسابك المعتمد واستفد من الدخول السريع بالبصمة الحيوية مع حماية كاملة لبياناتك.'
  },
  {
    num: '03',
    title: 'ابدأ ورديتك وتابع إنجازك لحظياً',
    desc: 'استلم مركبتك وباشر طلبات نينجا وكيتا وهنجرستيشن مع توثيق فوري لكل تفاصيل عملك.'
  }
];

export function LandingDownloadSection({
  appUrl = OFFICIAL_PLAY_STORE_URL,
  logoUrl = '/logo.png'
}: LandingDownloadSectionProps) {
  const resolvedAppUrl = appUrl || OFFICIAL_PLAY_STORE_URL;

  return (
    <section id='download' className='relative py-20 sm:py-28 bg-white overflow-hidden'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <ScrollReveal distance={32}>
          <div className='relative rounded-[32px] bg-[#0b0d14] text-white border border-slate-800 p-7 sm:p-12 lg:p-14 shadow-[0_30px_80px_-24px_rgba(15,23,42,0.45)] overflow-hidden'>
            {/* Decorative Ambient Orbs */}
            <div aria-hidden='true' className='pointer-events-none absolute inset-0'>
              <div className='absolute -top-28 -right-24 w-96 h-96 rounded-full bg-orange-500/20 blur-[110px]' />
              <div className='absolute -bottom-28 -left-24 w-80 h-80 rounded-full bg-amber-400/12 blur-[100px]' />
            </div>

            <div className='relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center'>
              {/* Right Side (RTL): Copy, Steps, Direct Play Button */}
              <div className='lg:col-span-7 text-right'>
                <span className='inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs font-extrabold mb-4'>
                  <Smartphone className='w-3.5 h-3.5' />
                  <span>التطبيق الرسمي للمناديب والمشرفين</span>
                </span>

                <h2 className='text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight leading-tight mb-4'>
                  جاهز للانطلاق مع تطبيق <span className='text-orange-400'>AAMS</span>؟
                </h2>

                <p className='text-base text-slate-300 leading-relaxed mb-8 max-w-xl'>
                  حمّل التطبيق الآن على هاتفك الأندرويد وابدأ إدارة وردياتك وطلباتك وعُهدك المالية بسرعة
                  وموثوقية عالية.
                </p>

                {/* 3 Onboarding Steps */}
                <div className='space-y-3 mb-8'>
                  {ONBOARDING_STEPS.map((st) => (
                    <div
                      key={st.num}
                      className='flex items-start gap-4 p-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] hover:border-orange-500/35 transition-colors'
                    >
                      <div className='w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-300 font-black text-xs flex items-center justify-center shrink-0 font-mono'>
                        {st.num}
                      </div>
                      <div>
                        <h3 className='text-sm font-extrabold text-white mb-0.5'>{st.title}</h3>
                        <p className='text-xs text-slate-400 leading-relaxed'>{st.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Primary Google Play Button + Guarantees */}
                <div className='flex flex-wrap items-center gap-4 mb-6'>
                  <a
                    href={resolvedAppUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl text-sm font-extrabold text-white bg-gradient-to-l from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 shadow-[0_10px_28px_-8px_rgba(249,115,22,0.7)] transition-all active:scale-[0.98]'
                  >
                    <span>تحميل مباشر من Google Play</span>
                    <ExternalLink className='w-4 h-4' />
                  </a>
                </div>

                <div className='flex flex-wrap gap-5 text-xs font-medium text-slate-400'>
                  <span className='inline-flex items-center gap-1.5'>
                    <CheckCircle2 className='w-4 h-4 text-emerald-400' />
                    متوافق مع أجهزة Android (v8.0 فما فوق)
                  </span>
                  <span className='inline-flex items-center gap-1.5'>
                    <ShieldCheck className='w-4 h-4 text-orange-400' />
                    معتمد ومحمي عبر Google Play Protect
                  </span>
                </div>
              </div>

              {/* Left Side (RTL): Interactive QR Card */}
              <div className='lg:col-span-5 flex justify-center'>
                <div className='w-full max-w-sm hover:-translate-y-1 transition-transform duration-300'>
                  <QrCard appUrl={resolvedAppUrl} logoUrl={logoUrl} size={215} />
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
