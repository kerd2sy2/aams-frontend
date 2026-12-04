'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { AamsPipelineHero } from '@/components/landing/aams-pipeline-hero';
import { LoginForm } from '@/components/aams/login-form';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import {
  ArrowUpLeft,
  Bike,
  CheckCircle2,
  Lock,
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

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'تحديد النطاق',
    description: 'تحديد المدن المستهدفة وساعات التشغيل.'
  },
  {
    step: '02',
    title: 'تجهيز الأسطول',
    description: 'مناديب مؤهلون ودراجات مجهزة بصناديق حرارية.'
  },
  {
    step: '03',
    title: 'إشراف ميداني',
    description: 'متابعة يومية تضمن السرعة والانضباط بالوقت.'
  },
  {
    step: '04',
    title: 'استمرارية دون توقف',
    description: 'صيانة وقائية وبدائل فورية طوال فترة العقد.'
  }
];

const ADVANTAGES = [
  {
    icon: UserCheck,
    title: 'المندوب علينا',
    description: 'كوادر مدربة ومنضبطة تحت إشراف ميداني مستمر.'
  },
  {
    icon: Bike,
    title: 'الدباب علينا',
    description: 'مركبات حديثة مجهزة وصيانة شاملة مع بديل فوري.'
  },
  {
    icon: Zap,
    title: 'سرعة التنفيذ',
    description: 'جاهزية فورية للعمل وتغطية كاملة لأوقات الذروة.'
  },
  {
    icon: ShieldCheck,
    title: 'أمانة والتزام',
    description: 'حفظ للطلبات واستيفاء كافة التراخيص والتأمين.'
  }
];

const NAV_LINKS = [
  { label: 'الشركاء', href: '#partners' },
  { label: 'آلية العمل', href: '#workflow' },
  { label: 'المزايا', href: '#advantages' },
  { label: 'تواصل معنا', href: '#contact' }
];

export function B2BLandingView({ siteName, logoUrl }: B2BLandingViewProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Keep dynamic favicon synced from brand settings without loading dashboard route maps
  useEffect(() => {
    if (typeof document === 'undefined' || !logoUrl) return;
    const icons = Array.from(document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']"));
    let primary = icons[0];
    for (let i = 1; i < icons.length; i++) icons[i].remove();
    if (!primary) {
      primary = document.createElement('link');
      primary.rel = 'icon';
      document.head.appendChild(primary);
    }
    if (primary.getAttribute('href') !== logoUrl) {
      primary.href = logoUrl;
    }
  }, [logoUrl]);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001
  });

  const workflowRef = useRef<HTMLElement>(null);
  const { scrollYProgress: workflowProgress } = useScroll({
    target: workflowRef,
    offset: ['start end', 'end start']
  });
  const fleetY = useTransform(workflowProgress, [0, 1], [32, -32]);
  const fleetScale = useTransform(workflowProgress, [0, 0.5, 1], [0.95, 1.04, 0.98]);
  const fleetRotate = useTransform(workflowProgress, [0, 0.5, 1], [-1.5, 1.5, -1]);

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
      {/* Top Scroll-Linked Progress Line */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        className='fixed top-0 right-0 left-0 z-50 h-[3px] origin-right bg-gradient-to-l from-[#e15200] to-[#ff8d4c]'
      />

      {/* Sticky Glass Navbar */}
      <header className='sticky top-0 z-40 border-b border-[#212121]/8 bg-[#f8f9fa]/85 backdrop-blur-md'>
        <div className='mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-10'>
          <a href='#top' className='inline-flex items-center gap-2.5'>
            <div className='flex size-9 items-center justify-center overflow-hidden rounded-xl border border-[#212121]/10 bg-white p-1 shadow-xs'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={siteName} className='max-h-full max-w-full object-contain' />
            </div>
            <span className='text-sm font-black tracking-tight text-[#212121] sm:text-base'>
              {siteName}
            </span>
          </a>

          <nav aria-label='التنقل الرئيسي' className='hidden items-center gap-7 md:flex'>
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className='text-xs font-bold text-[#646b75] transition-colors hover:text-[#e15200] sm:text-sm'
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className='hidden items-center gap-2.5 md:flex'>
            <button
              type='button'
              onClick={() => setLoginOpen(true)}
              className='inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#212121]/15 bg-white px-4 py-2 text-xs font-bold text-[#212121] transition-colors hover:border-[#212121]/35 hover:bg-[#f8f9fa]'
            >
              <Lock className='size-3.5 text-[#e15200]' />
              <span>تسجيل الدخول</span>
            </button>

            <a
              href='#contact'
              className='inline-flex items-center justify-center rounded-full bg-[#212121] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#e15200]'
            >
              تعاقد معنا
            </a>
          </div>

          <button
            type='button'
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            className='inline-flex size-9 items-center justify-center rounded-xl border border-[#212121]/12 bg-white text-[#212121] md:hidden'
          >
            {mobileMenuOpen ? <X className='size-4' /> : <Menu className='size-4' />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className='border-t border-[#212121]/8 bg-white px-4 py-4 md:hidden'>
            <nav className='flex flex-col gap-2'>
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className='rounded-xl px-3 py-2.5 text-sm font-bold text-[#212121] hover:bg-[#f8f9fa]'
                >
                  {item.label}
                </a>
              ))}
              <div className='mt-2 grid grid-cols-2 gap-2 border-t border-[#212121]/8 pt-3'>
                <button
                  type='button'
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setLoginOpen(true);
                  }}
                  className='inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#212121]/15 bg-white px-4 py-2.5 text-xs font-bold text-[#212121]'
                >
                  <Lock className='size-3.5 text-[#e15200]' />
                  <span>تسجيل الدخول</span>
                </button>
                <a
                  href='#contact'
                  onClick={() => setMobileMenuOpen(false)}
                  className='inline-flex items-center justify-center rounded-full bg-[#e15200] px-4 py-2.5 text-xs font-extrabold text-white'
                >
                  تعاقد معنا
                </a>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* 1. Interactive SVG Pipeline Hero + Partner Strip */}
        <AamsPipelineHero siteName={siteName} logoUrl={logoUrl} />

        {/* 2. Scroll-Driven 3D Fleet & 4 Short Operational Steps */}
        <section
          ref={workflowRef}
          id='workflow'
          className='relative border-t border-[#212121]/8 bg-white py-16 sm:py-22'
        >
          <div className='mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10'>
            <div className='grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14'>
              <div className='lg:sticky lg:top-24 lg:col-span-5'>
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5 }}
                  className='space-y-2.5'
                >
                  <span className='inline-flex items-center rounded-full bg-[#ffe9db] px-3.5 py-1 text-xs font-bold text-[#e15200]'>
                    آلية العمل
                  </span>
                  <h2 className='text-2xl font-black text-[#212121] sm:text-3xl'>
                    انطلاقة سريعة وتشغيل مستمر
                  </h2>
                </motion.div>

                <div className='relative mt-6 overflow-hidden rounded-[28px] border border-[#212121]/8 bg-white p-6 shadow-xs sm:p-8'>
                  <div
                    aria-hidden='true'
                    className='pointer-events-none absolute top-1/2 left-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffe9db]/70 blur-3xl'
                  />
                  <motion.div
                    style={{ y: fleetY, scale: fleetScale, rotate: fleetRotate }}
                    className='relative mx-auto flex max-w-[290px] items-center justify-center'
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src='/hero-fleet.jpg'
                      alt='دراجة توصيل مجهزة'
                      className='w-full object-contain mix-blend-multiply [mask-image:radial-gradient(closest-side,black_76%,transparent_100%)]'
                    />
                  </motion.div>
                </div>
              </div>

              <div className='space-y-4 lg:col-span-7'>
                {WORKFLOW_STEPS.map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className='group flex items-center gap-4 rounded-[22px] border border-[#212121]/8 bg-[#f8f9fa] p-5 transition-all duration-300 hover:border-[#e15200]/35 hover:bg-white hover:shadow-[0_16px_36px_-22px_rgba(33,33,33,0.16)] sm:p-6'
                  >
                    <div className='flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#212121] text-sm font-black text-white transition-colors group-hover:bg-[#e15200]'>
                      {item.step}
                    </div>
                    <div>
                      <h3 className='text-base font-extrabold text-[#212121] sm:text-lg'>
                        {item.title}
                      </h3>
                      <p className='mt-1 text-sm text-[#646b75]'>{item.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Crisp 4-Column Advantages Grid */}
        <section
          id='advantages'
          className='border-t border-[#212121]/8 bg-[#f8f9fa] py-16 sm:py-22'
        >
          <div className='mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10'>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45 }}
              className='mb-10 text-center'
            >
              <span className='inline-flex items-center rounded-full bg-[#ffe9db] px-3.5 py-1 text-xs font-bold text-[#e15200]'>
                لماذا {siteName}؟
              </span>
              <h2 className='mt-3 text-2xl font-black text-[#212121] sm:text-3xl'>
                كفاءة ميدانية والتزام كامل
              </h2>
            </motion.div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              {ADVANTAGES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className='group rounded-[22px] border border-[#212121]/8 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e15200]/40 hover:shadow-[0_18px_40px_-24px_rgba(33,33,33,0.18)]'
                  >
                    <div className='mb-4 flex size-11 items-center justify-center rounded-2xl bg-[#ffe9db] text-[#e15200] transition-colors group-hover:bg-[#e15200] group-hover:text-white'>
                      <Icon className='size-5' strokeWidth={2.2} />
                    </div>
                    <h3 className='text-base font-extrabold text-[#212121]'>{item.title}</h3>
                    <p className='mt-1.5 text-sm leading-relaxed text-[#646b75]'>
                      {item.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Rotating Gradient Beam B2B Contact Card */}
        <section
          id='contact'
          className='border-t border-[#212121]/8 bg-white py-16 sm:py-22'
        >
          <div className='mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-10'>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55 }}
              className='relative overflow-hidden rounded-[28px] p-[1.5px]'
            >
              <motion.div
                aria-hidden='true'
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className='pointer-events-none absolute -inset-[120%] bg-[conic-gradient(from_0deg,transparent_0deg,transparent_250deg,#e15200_310deg,#ff8d4c_340deg,transparent_360deg)] opacity-75'
              />

              <div className='relative grid grid-cols-1 gap-5 rounded-[27px] bg-[#f8f9fa] p-4 sm:p-6 lg:grid-cols-12 lg:p-7'>
                <div className='flex flex-col justify-between rounded-[22px] bg-[#212121] p-7 text-white sm:p-8 lg:col-span-5'>
                  <div className='space-y-3'>
                    <span className='inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#ff8d4c]'>
                      تعاقدات الشركات
                    </span>
                    <h2 className='text-2xl font-black leading-tight sm:text-3xl'>
                      ابدأ التشغيل مع {siteName}
                    </h2>
                  </div>

                  <div className='mt-8 space-y-3 border-t border-white/10 pt-5 text-sm text-white/85'>
                    <div className='flex items-center gap-2.5'>
                      <CheckCircle2 className='size-4 shrink-0 text-[#e15200]' />
                      <span>توفير المناديب والمركبات</span>
                    </div>
                    <div className='flex items-center gap-2.5'>
                      <CheckCircle2 className='size-4 shrink-0 text-[#e15200]' />
                      <span>إشراف ميداني يومي</span>
                    </div>
                    <div className='flex items-center gap-2.5'>
                      <CheckCircle2 className='size-4 shrink-0 text-[#e15200]' />
                      <span>التزام نظامي كامل</span>
                    </div>
                  </div>
                </div>

                <div className='rounded-[22px] border border-[#212121]/8 bg-white p-6 sm:p-8 lg:col-span-7'>
                  {submitted ? (
                    <div className='flex h-full min-h-[240px] flex-col items-center justify-center text-center'>
                      <div className='mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#ffe9db] text-[#e15200]'>
                        <CheckCircle2 className='size-6' />
                      </div>
                      <h3 className='text-lg font-black text-[#212121]'>تم استلام طلبك بنجاح</h3>
                      <p className='mt-1.5 text-sm text-[#646b75]'>
                        سيتواصل معكم فريق الأعمال لـ{' '}
                        <span className='font-bold text-[#212121]'>{companyName}</span> قريباً.
                      </p>
                      <button
                        type='button'
                        onClick={() => {
                          setSubmitted(false);
                          setCompanyName('');
                          setContactInfo('');
                          setNotes('');
                        }}
                        className='mt-5 cursor-pointer rounded-full border border-[#212121]/20 px-5 py-2 text-xs font-bold text-[#212121] transition-colors hover:bg-[#212121] hover:text-white'
                      >
                        إرسال طلب آخر
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className='space-y-4'>
                      <h3 className='text-lg font-extrabold text-[#212121]'>طلب تعاقد</h3>

                      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                        <input
                          type='text'
                          required
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder='اسم الشركة / المنصة *'
                          className='w-full rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                        />
                        <input
                          type='text'
                          required
                          value={contactInfo}
                          onChange={(e) => setContactInfo(e.target.value)}
                          placeholder='الجوال أو البريد الرسمي *'
                          className='w-full rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                        />
                      </div>

                      <input
                        type='text'
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder='المدن المستهدفة (اختياري)'
                        className='w-full rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                      />

                      <button
                        type='submit'
                        className='inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#e15200] px-7 py-3 text-sm font-extrabold text-white transition-all hover:bg-[#c94900] active:scale-[0.99] sm:w-auto'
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

      {/* Clean Minimal Corporate Footer */}
      <footer className='border-t border-[#212121]/8 bg-[#f8f9fa] py-7 text-xs text-[#646b75]'>
        <div className='mx-auto flex w-full max-w-[1400px] flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-10'>
          <div className='flex items-center gap-2.5'>
            <div className='flex size-8 items-center justify-center overflow-hidden rounded-lg border border-[#212121]/8 bg-white p-1'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={siteName} className='max-h-full max-w-full object-contain' />
            </div>
            <span className='font-extrabold text-[#212121]'>{siteName}</span>
          </div>

          <div className='flex flex-wrap items-center gap-5 font-semibold'>
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className='transition-colors hover:text-[#e15200]'
              >
                {item.label}
              </a>
            ))}
            <Link
              href='/privacy-policy'
              className='inline-flex items-center gap-1 transition-colors hover:text-[#e15200]'
            >
              <span>سياسة الخصوصية</span>
              <ArrowUpLeft className='size-3.5' />
            </Link>
          </div>
        </div>
      </footer>

      {/* Stealth Login Dialog */}
      <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
        <DialogContent
          dir='rtl'
          className='max-w-md rounded-2xl border border-[#212121]/10 bg-white p-6 sm:p-7'
        >
          <DialogTitle className='sr-only'>تسجيل الدخول</DialogTitle>
          <DialogDescription className='sr-only'>
            أدخل بيانات الدخول للانتقال إلى بوابة التشغيل
          </DialogDescription>
          <LoginForm embedded redirectToOps />
        </DialogContent>
      </Dialog>
    </div>
  );
}
