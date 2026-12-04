'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import {
  ArrowUpLeft,
  Bike,
  CheckCircle2,
  Menu,
  Send,
  ShieldCheck,
  UserCheck,
  X,
  Zap
} from 'lucide-react';

interface B2BLandingViewProps {
  siteName: string;
  logoUrl: string;
}

const PARTNERS = [
  { name: 'نينجا', en: 'Ninja', logo: '/ninja.png' },
  { name: 'كيتا', en: 'Keeta', logo: '/keeta.png' },
  { name: 'هنقرستيشن', en: 'HungerStation', logo: '/hungerstation.png' },
  { name: 'تويو', en: 'ToYou', logo: '/toyou.png' }
];

const PILLARS = [
  {
    icon: UserCheck,
    title: 'المندوب علينا',
    line: 'مناديب مؤهلون، ملتزمون، وتحت إشراف ميداني يومي.'
  },
  {
    icon: Bike,
    title: 'الدباب علينا',
    line: 'مركبات مجهزة بالكامل مع صيانة دورية وبديل فوري.'
  },
  {
    icon: ShieldCheck,
    title: 'الأمانة والسرعة',
    line: 'حفظ للطلبات، التزام بالوقت، وتنفيذ بلا أعذار.'
  }
];

const SPEED_STREAKS = [
  { top: '20%', width: '42%', delay: 0, duration: 2.2, accent: true },
  { top: '38%', width: '62%', delay: 0.5, duration: 1.8, accent: false },
  { top: '56%', width: '48%', delay: 0.9, duration: 2.4, accent: true },
  { top: '74%', width: '56%', delay: 0.25, duration: 2.0, accent: false }
];

export function B2BLandingView({ siteName, logoUrl }: B2BLandingViewProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [cityNotes, setCityNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Smooth top scroll progress bar
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001
  });

  // Scroll-linked forward glide for the 3D delivery motorcycle
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });
  const scooterX = useTransform(heroScroll, [0, 1], [0, -70]);
  const scooterY = useTransform(heroScroll, [0, 1], [0, -24]);
  const scooterScale = useTransform(heroScroll, [0, 1], [1, 1.07]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactInfo.trim()) return;
    setSubmitted(true);
  };

  return (
    <div
      dir='rtl'
      className='min-h-screen overflow-x-clip bg-[#f8f9fa] text-[#212121] antialiased selection:bg-[#e15200]/15 selection:text-[#e15200]'
    >
      {/* Top Scroll Progress Line */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        className='fixed top-0 right-0 left-0 z-50 h-[3px] origin-right bg-gradient-to-l from-[#e15200] to-[#ff8d4c]'
      />

      {/* Minimal Sticky Navbar */}
      <header className='sticky top-0 z-40 border-b border-[#212121]/8 bg-[#f8f9fa]/85 backdrop-blur-md'>
        <div className='mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6'>
          <a href='#top' className='inline-flex items-center gap-2.5'>
            <div className='flex size-9 items-center justify-center overflow-hidden rounded-xl border border-[#212121]/10 bg-white p-1'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={siteName} className='max-h-full max-w-full object-contain' />
            </div>
            <span className='text-sm font-black tracking-tight text-[#212121] sm:text-base'>
              {siteName}
            </span>
          </a>

          <nav aria-label='التنقل الرئيسي' className='hidden items-center gap-7 md:flex'>
            <a
              href='#partners'
              className='text-sm font-bold text-[#646b75] transition-colors hover:text-[#e15200]'
            >
              الشركاء
            </a>
            <a
              href='#services'
              className='text-sm font-bold text-[#646b75] transition-colors hover:text-[#e15200]'
            >
              ما نقدمه
            </a>
            <a
              href='#contact'
              className='text-sm font-bold text-[#646b75] transition-colors hover:text-[#e15200]'
            >
              تواصل معنا
            </a>
          </nav>

          <a
            href='#contact'
            className='hidden rounded-full bg-[#212121] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#e15200] md:inline-flex'
          >
            تعاقد معنا
          </a>

          <button
            type='button'
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            className='inline-flex size-9 items-center justify-center rounded-xl border border-[#212121]/12 bg-white text-[#212121] md:hidden'
          >
            {mobileMenuOpen ? <X className='size-4' /> : <Menu className='size-4' />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className='border-t border-[#212121]/8 bg-white px-4 py-3 md:hidden'>
            <nav className='flex flex-col gap-1.5'>
              <a
                href='#partners'
                onClick={() => setMobileMenuOpen(false)}
                className='rounded-xl px-3 py-2.5 text-sm font-bold text-[#212121] hover:bg-[#f8f9fa]'
              >
                الشركاء
              </a>
              <a
                href='#services'
                onClick={() => setMobileMenuOpen(false)}
                className='rounded-xl px-3 py-2.5 text-sm font-bold text-[#212121] hover:bg-[#f8f9fa]'
              >
                ما نقدمه
              </a>
              <a
                href='#contact'
                onClick={() => setMobileMenuOpen(false)}
                className='mt-1 rounded-full bg-[#e15200] px-4 py-2.5 text-center text-sm font-extrabold text-white'
              >
                تعاقد معنا
              </a>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* 1. Kinetic Speed & Trust Hero */}
        <section
          ref={heroRef}
          id='top'
          className='relative mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl items-center px-4 py-12 sm:px-6 lg:py-16'
        >
          <div className='grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8'>
            {/* Right Column: Razor-Sharp Minimal Copy */}
            <div className='space-y-6 text-center lg:col-span-6 lg:text-right'>
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className='inline-flex items-center gap-2 rounded-full border border-[#e15200]/20 bg-[#ffe9db]/80 px-3.5 py-1.5 text-xs font-extrabold text-[#e15200]'
              >
                <Zap className='size-3.5' />
                <span>شريك تشغيل لتطبيقات التوصيل</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className='text-4xl font-black leading-[1.18] tracking-tight text-[#212121] sm:text-5xl lg:text-[56px]'
              >
                المندوب والدباب علينا.
                <span className='mt-2 block text-[#e15200]'>والسرعة والأمانة مضمونة.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.14 }}
                className='mx-auto max-w-md text-base leading-relaxed font-medium text-[#646b75] lg:mx-0'
              >
                نوفر لتطبيقات التوصيل مناديب ودبابات جاهزة للعمل فوراً بإشراف كامل والتزام تام.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.22 }}
                className='flex flex-wrap items-center justify-center gap-3 pt-1 lg:justify-start'
              >
                <a
                  href='#contact'
                  className='inline-flex items-center gap-2 rounded-full bg-[#e15200] px-7 py-3.5 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-[#c94900] active:scale-[0.98]'
                >
                  <span>تعاقد معنا</span>
                  <ArrowUpLeft className='size-4' />
                </a>
                <a
                  href='#services'
                  className='inline-flex items-center rounded-full border border-[#212121]/15 bg-white px-6 py-3.5 text-sm font-bold text-[#212121] transition-colors hover:border-[#212121]/35'
                >
                  ما نقدمه
                </a>
              </motion.div>
            </div>

            {/* Left Column: Kinetic Speed Stage with 3D Scooter */}
            <div className='relative lg:col-span-6'>
              <div className='relative mx-auto flex aspect-[4/3] max-w-lg items-center justify-center overflow-hidden rounded-[32px] border border-[#212121]/8 bg-white p-6 shadow-[0_24px_60px_-32px_rgba(33,33,33,0.18)] sm:p-8'>
                {/* Animated Kinetic Speed Streaks */}
                <div aria-hidden='true' className='pointer-events-none absolute inset-0 overflow-hidden'>
                  {SPEED_STREAKS.map((streak, i) => (
                    <motion.div
                      key={i}
                      style={{ top: streak.top, width: streak.width }}
                      initial={{ x: '130%', opacity: 0 }}
                      animate={{ x: '-160%', opacity: [0, 0.85, 0] }}
                      transition={{
                        duration: streak.duration,
                        delay: streak.delay,
                        repeat: Infinity,
                        ease: 'linear'
                      }}
                      className={
                        streak.accent
                          ? 'absolute right-0 h-[2px] rounded-full bg-gradient-to-l from-[#e15200]/70 to-transparent'
                          : 'absolute right-0 h-[1.5px] rounded-full bg-gradient-to-l from-[#212121]/20 to-transparent'
                      }
                    />
                  ))}
                </div>

                {/* Soft Orange Glow Behind Scooter */}
                <div
                  aria-hidden='true'
                  className='pointer-events-none absolute size-64 rounded-full bg-[#e15200]/10 blur-3xl'
                />

                {/* 3D Scooter Gliding on Load & Scroll */}
                <motion.div
                  initial={{ opacity: 0, x: 50, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                  style={{ x: scooterX, y: scooterY, scale: scooterScale }}
                  className='relative z-10 w-[82%] max-w-[360px]'
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src='/hero-fleet.jpg'
                    alt='دباب توصيل مجهز بالكامل'
                    className='w-full object-contain mix-blend-multiply'
                  />
                </motion.div>

                {/* Two Minimal Floating Trust Badges */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45, duration: 0.45 }}
                  className='absolute top-4 right-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-[#212121]/8 bg-[#f8f9fa]/95 px-3 py-1.5 text-xs font-extrabold text-[#212121] shadow-xs backdrop-blur-sm'
                >
                  <Zap className='size-3.5 text-[#e15200]' />
                  <span>سرعة في التنفيذ</span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.58, duration: 0.45 }}
                  className='absolute bottom-4 left-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-[#212121]/8 bg-[#212121] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm'
                >
                  <ShieldCheck className='size-3.5 text-[#ff8d4c]' />
                  <span>أمانة والتزام</span>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Contracted Delivery Apps Strip (Zero Bloat) */}
        <section
          id='partners'
          className='border-y border-[#212121]/8 bg-white py-12 sm:py-16'
        >
          <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              className='mb-8 text-center text-xs font-extrabold text-[#646b75]'
            >
              تطبيقات التوصيل المتعاقد معها
            </motion.p>

            <div className='grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5'>
              {PARTNERS.map((partner, idx) => (
                <motion.div
                  key={partner.en}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  whileHover={{ y: -4 }}
                  className='flex items-center justify-center gap-3 rounded-2xl border border-[#212121]/8 bg-[#f8f9fa] px-4 py-4 transition-colors hover:border-[#e15200]/35 hover:bg-white'
                >
                  <div className='flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-2 shadow-xs'>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={partner.logo}
                      alt={partner.name}
                      className='max-h-full max-w-full object-contain'
                    />
                  </div>
                  <div className='min-w-0 text-right'>
                    <p className='truncate text-sm font-black text-[#212121]'>{partner.name}</p>
                    <p className='truncate text-[11px] font-semibold text-[#646b75]'>
                      {partner.en}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Three Crisp Pillars (المندوب علينا · الدباب علينا · الأمانة والسرعة) */}
        <section id='services' className='py-16 sm:py-24'>
          <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              className='mb-10 text-center'
            >
              <h2 className='text-2xl font-black text-[#212121] sm:text-4xl'>
                تطبيقكم يستقبل الطلبات، <span className='text-[#e15200]'>ونحن نوصّلها.</span>
              </h2>
            </motion.div>

            <div className='grid grid-cols-1 gap-5 md:grid-cols-3'>
              {PILLARS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -5 }}
                    className='group rounded-[26px] border border-[#212121]/8 bg-white p-7 shadow-xs transition-all hover:border-[#e15200]/40 hover:shadow-[0_20px_40px_-24px_rgba(33,33,33,0.16)]'
                  >
                    <div className='mb-5 flex size-12 items-center justify-center rounded-2xl bg-[#ffe9db] text-[#e15200] transition-colors group-hover:bg-[#e15200] group-hover:text-white'>
                      <Icon className='size-6' strokeWidth={2.2} />
                    </div>
                    <h3 className='text-xl font-black text-[#212121]'>{item.title}</h3>
                    <p className='mt-2 text-sm leading-relaxed font-medium text-[#646b75]'>
                      {item.line}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Minimal B2B Contact Card with Rotating Gradient Beam */}
        <section id='contact' className='pb-20 sm:pb-24'>
          <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5 }}
              className='relative overflow-hidden rounded-[30px] p-[1.5px]'
            >
              <motion.div
                aria-hidden='true'
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className='pointer-events-none absolute -inset-[120%] bg-[conic-gradient(from_0deg,transparent_0deg,transparent_250deg,#e15200_310deg,#ff8d4c_340deg,transparent_360deg)] opacity-75'
              />

              <div className='relative grid grid-cols-1 gap-6 rounded-[29px] bg-white p-5 sm:p-8 lg:grid-cols-12'>
                <div className='flex flex-col justify-between rounded-[22px] bg-[#212121] p-7 text-white lg:col-span-5'>
                  <div className='space-y-3'>
                    <span className='inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#ff8d4c]'>
                      تعاقد الشركات
                    </span>
                    <h2 className='text-2xl font-black leading-snug sm:text-3xl'>
                      جاهز لتشغيل أسطولك؟
                    </h2>
                    <p className='text-sm text-white/70'>
                      أرسل بيانات تطبيقك أو شركتك وسنتواصل معك فوراً.
                    </p>
                  </div>

                  <div className='mt-8 space-y-2.5 border-t border-white/10 pt-5 text-xs font-semibold text-white/85'>
                    <div className='flex items-center gap-2'>
                      <CheckCircle2 className='size-4 shrink-0 text-[#e15200]' />
                      <span>المندوب والدباب بالكامل علينا</span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <CheckCircle2 className='size-4 shrink-0 text-[#e15200]' />
                      <span>سرعة في التجهيز وأمانة في التسليم</span>
                    </div>
                  </div>
                </div>

                <div className='flex flex-col justify-center lg:col-span-7'>
                  {submitted ? (
                    <div className='flex min-h-[240px] flex-col items-center justify-center text-center'>
                      <div className='mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#ffe9db] text-[#e15200]'>
                        <CheckCircle2 className='size-6' />
                      </div>
                      <h3 className='text-lg font-black text-[#212121]'>تم استلام طلبك بنجاح</h3>
                      <p className='mt-1 text-sm text-[#646b75]'>
                        سنتواصل معك في أقرب وقت لتنسيق التعاقد.
                      </p>
                      <button
                        type='button'
                        onClick={() => {
                          setSubmitted(false);
                          setCompanyName('');
                          setContactInfo('');
                          setCityNotes('');
                        }}
                        className='mt-5 cursor-pointer rounded-full border border-[#212121]/20 px-5 py-2 text-xs font-bold text-[#212121] transition-colors hover:bg-[#212121] hover:text-white'
                      >
                        إرسال طلب آخر
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className='space-y-4'>
                      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                        <input
                          type='text'
                          required
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder='اسم الشركة أو التطبيق *'
                          className='w-full rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                        />
                        <input
                          type='text'
                          required
                          value={contactInfo}
                          onChange={(e) => setContactInfo(e.target.value)}
                          placeholder='الجوال أو البريد الإلكتروني *'
                          className='w-full rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                        />
                      </div>

                      <input
                        type='text'
                        value={cityNotes}
                        onChange={(e) => setCityNotes(e.target.value)}
                        placeholder='المدينة أو ملاحظة مختصرة (اختياري)'
                        className='w-full rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                      />

                      <button
                        type='submit'
                        className='inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#e15200] px-7 py-3.5 text-sm font-extrabold text-white transition-all hover:bg-[#c94900] active:scale-[0.99] sm:w-auto'
                      >
                        <Send className='size-4' />
                        <span>إرسال الطلب</span>
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Ultra-Clean 1-Row Footer */}
      <footer className='border-t border-[#212121]/8 bg-white py-6 text-xs text-[#646b75]'>
        <div className='mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6'>
          <div className='flex items-center gap-2.5'>
            <div className='flex size-8 items-center justify-center overflow-hidden rounded-lg border border-[#212121]/8 bg-[#f8f9fa] p-1'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={siteName} className='max-h-full max-w-full object-contain' />
            </div>
            <span className='font-extrabold text-[#212121]'>{siteName}</span>
          </div>

          <Link
            href='/privacy-policy'
            className='inline-flex items-center gap-1 font-semibold transition-colors hover:text-[#e15200]'
          >
            <span>سياسة الخصوصية</span>
            <ArrowUpLeft className='size-3.5' />
          </Link>
        </div>
      </footer>
    </div>
  );
}
