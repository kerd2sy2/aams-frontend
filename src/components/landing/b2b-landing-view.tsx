'use client';

import React, { useRef, useState } from 'react';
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
  CheckCircle2,
  ClipboardCheck,
  Headphones,
  Layers,
  Lock,
  Menu,
  Send,
  ShieldCheck,
  TrendingUp,
  Wrench,
  X
} from 'lucide-react';

interface B2BLandingViewProps {
  siteName: string;
  logoUrl: string;
}

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'تحديد نطاق التشغيل والتغطية',
    description:
      'نعمل مع فريق التشغيل لديكم لدراسة المناطق المستهدفة، طبيعة الطلبات، ومستويات الخدمة المطلوبة قبل الانطلاق.'
  },
  {
    step: '02',
    title: 'تجهيز الأسطول وتأهيل المناديب',
    description:
      'تخصيص دراجات ومركبات مجهزة بصناديق حفظ حراري معيارية، وتأهيل المناديب على معايير الجودة والسلامة المعتمدة.'
  },
  {
    step: '03',
    title: 'التشغيل الميداني والإشراف المباشر',
    description:
      'إدارة يومية للورديات عبر مشرفين ميدانيين يضمنون الالتزام بالمواعيد، سرعة الاستجابة، واستقرار الأداء في أوقات الذروة.'
  },
  {
    step: '04',
    title: 'الصيانة الوقائية وتقارير الشركاء',
    description:
      'صيانة دورية وبدائل فورية تمنع أي توقف، مع تقارير أداء واضحة ومنظمة تدعم قرارات التوسع والنمو.'
  }
];

const ADVANTAGES = [
  {
    icon: Layers,
    title: 'جاهزية تشغيلية متكاملة للأسطول',
    description:
      'مركبات ودراجات مجهزة بالكامل بصناديق حفظ حرارية معيارية وجاهزة للانطلاق الفوري فور توقيع العقد.'
  },
  {
    icon: Headphones,
    title: 'إشراف ميداني ومتابعة لحظية',
    description:
      'غرفة عمليات ومشرفون ميدانيون يتابعون جودة الورديات والالتزام بالمواعيد لضمان أعلى مستوى خدمة لعملائكم.'
  },
  {
    icon: ShieldCheck,
    title: 'التزام نظامي كامل وحوكمة واضحة',
    description:
      'كافة المناديب والمركبات مستوفون للتراخيص النظامية والتأمين وإجراءات السلامة المعتمدة في المملكة.'
  },
  {
    icon: TrendingUp,
    title: 'مرونة التوسع حسب ذروة الطلب',
    description:
      'نواكب نمو منصتكم ومواسم الذروة بإمكانية رفع الطاقة التشغيلية وتغطية نطاقات جغرافية إضافية بسلاسة.'
  },
  {
    icon: Wrench,
    title: 'صيانة دورية واستمرارية دون توقف',
    description:
      'برامج صيانة وقائية وفحص دوري للأسطول مع بدائل فورية تمنع أي تعطل يؤثر على سرعة تنفيذ الطلبات.'
  },
  {
    icon: ClipboardCheck,
    title: 'تقارير أداء شفافة لشركاء الأعمال',
    description:
      'متابعة منظمة وتقارير تشغيلية واضحة تساعد فرق التشغيل لديكم على قياس الجودة واتخاذ القرار بسرعة.'
  }
];

const NAV_LINKS = [
  { label: 'الشركاء', href: '#partners' },
  { label: 'منهجية التشغيل', href: '#workflow' },
  { label: 'مزايا الشراكة', href: '#advantages' },
  { label: 'تواصل معنا', href: '#contact' }
];

export function B2BLandingView({ siteName, logoUrl }: B2BLandingViewProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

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
    if (!companyName.trim() || !contactName.trim() || !contactInfo.trim()) return;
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
            {/* Stealth Login Trigger — zero portal URLs exposed in DOM */}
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
              تواصل للشراكة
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
                  تواصل للشراكة
                </a>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* 1. Interactive SVG Pipeline Hero + Contracted Partners */}
        <AamsPipelineHero siteName={siteName} logoUrl={logoUrl} />

        {/* 2. Scroll-Driven Seamless 3D Fleet Showcase & Operational Journey */}
        <section
          ref={workflowRef}
          id='workflow'
          className='border-t border-[#212121]/8 bg-white py-20 sm:py-28'
        >
          <div className='mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10'>
            <div className='grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16'>
              {/* Sticky Scroll-Animated Seamless 3D Fleet Visual */}
              <div className='lg:sticky lg:top-24 lg:col-span-5'>
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5 }}
                  className='space-y-3'
                >
                  <span className='inline-flex items-center gap-2 rounded-full bg-[#ffe9db] px-3.5 py-1.5 text-xs font-bold text-[#e15200]'>
                    منهجية التشغيل الميداني
                  </span>
                  <h2 className='text-2xl font-black leading-tight text-[#212121] sm:text-4xl'>
                    كيف ندير أسطول التوصيل لشركائنا؟
                  </h2>
                  <p className='text-sm leading-relaxed text-[#646b75]'>
                    دورة تشغيل متكاملة تبدأ من تجهيز المركبات وتنتهي بتقارير أداء يومية دقيقة،
                    بأعلى درجات الانضباط والاستمرارية.
                  </p>
                </motion.div>

                <div className='relative mt-8 overflow-hidden rounded-[28px] border border-[#212121]/8 bg-white p-6 shadow-xs sm:p-8'>
                  <div
                    aria-hidden='true'
                    className='pointer-events-none absolute top-1/2 left-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffe9db]/70 blur-3xl'
                  />
                  <motion.div
                    style={{ y: fleetY, scale: fleetScale, rotate: fleetRotate }}
                    className='relative mx-auto flex max-w-[300px] items-center justify-center'
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src='/hero-fleet.jpg'
                      alt='أسطول توصيل مجهز بالكامل'
                      className='w-full object-contain mix-blend-multiply [mask-image:radial-gradient(closest-side,black_76%,transparent_100%)]'
                    />
                  </motion.div>
                </div>
              </div>

              {/* Scroll-Revealed 4 Operational Steps */}
              <div className='relative space-y-5 lg:col-span-7'>
                {WORKFLOW_STEPS.map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 26 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ duration: 0.5, delay: idx * 0.07, ease: [0.16, 1, 0.3, 1] }}
                    className='group relative rounded-[24px] border border-[#212121]/8 bg-[#f8f9fa] p-6 transition-all duration-300 hover:border-[#e15200]/35 hover:bg-white hover:shadow-[0_18px_40px_-24px_rgba(33,33,33,0.16)] sm:p-7'
                  >
                    <div className='flex items-start gap-4'>
                      <div className='flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#212121] text-sm font-black text-white transition-colors group-hover:bg-[#e15200]'>
                        {item.step}
                      </div>
                      <div>
                        <h3 className='text-lg font-extrabold text-[#212121] sm:text-xl'>
                          {item.title}
                        </h3>
                        <p className='mt-2 text-sm leading-relaxed text-[#646b75]'>
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. B2B Advantages Bento Grid (Staggered Scroll Reveal) */}
        <section
          id='advantages'
          className='border-t border-[#212121]/8 bg-[#f8f9fa] py-20 sm:py-28'
        >
          <div className='mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10'>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5 }}
              className='mb-12 max-w-2xl space-y-3'
            >
              <span className='inline-flex items-center rounded-full bg-[#ffe9db] px-3.5 py-1.5 text-xs font-bold text-[#e15200]'>
                مزايا الشراكة معنا
              </span>
              <h2 className='text-2xl font-black tracking-tight text-[#212121] sm:text-4xl'>
                لماذا تختارنا منصات التوصيل كشريك تشغيلي؟
              </h2>
              <p className='text-sm leading-relaxed text-[#646b75] sm:text-base'>
                نجمع بين الانضباط الميداني، الجاهزية الفنية للأسطول، والالتزام النظامي الكامل لنقدم
                تجربة تشغيل موثوقة ومستدامة لقطاع الأعمال.
              </p>
            </motion.div>

            <div className='grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3'>
              {ADVANTAGES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className='group flex flex-col justify-between rounded-[24px] border border-[#212121]/8 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#e15200]/40 hover:shadow-[0_20px_44px_-24px_rgba(33,33,33,0.18)]'
                  >
                    <div>
                      <div className='mb-5 flex size-12 items-center justify-center rounded-2xl bg-[#ffe9db] text-[#e15200] transition-colors group-hover:bg-[#e15200] group-hover:text-white'>
                        <Icon className='size-5' strokeWidth={2.2} />
                      </div>
                      <h3 className='text-lg font-extrabold text-[#212121]'>{item.title}</h3>
                      <p className='mt-2.5 text-sm leading-relaxed text-[#646b75]'>
                        {item.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Rotating Gradient Beam B2B Contact Card */}
        <section
          id='contact'
          className='border-t border-[#212121]/8 bg-white py-20 sm:py-28'
        >
          <div className='mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10'>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55 }}
              className='relative overflow-hidden rounded-[30px] p-[1.5px]'
            >
              <motion.div
                aria-hidden='true'
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className='pointer-events-none absolute -inset-[120%] bg-[conic-gradient(from_0deg,transparent_0deg,transparent_250deg,#e15200_310deg,#ff8d4c_340deg,transparent_360deg)] opacity-75'
              />

              <div className='relative grid grid-cols-1 gap-6 rounded-[29px] bg-[#f8f9fa] p-4 sm:p-6 lg:grid-cols-12 lg:p-8'>
                <div className='flex flex-col justify-between rounded-[24px] bg-[#212121] p-7 text-white sm:p-9 lg:col-span-5'>
                  <div className='space-y-4'>
                    <span className='inline-flex items-center rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-[#ff8d4c]'>
                      قطاع الأعمال والشراكات (B2B)
                    </span>
                    <h2 className='text-2xl font-black leading-tight sm:text-3xl'>
                      ابدأ شراكتك التشغيلية مع {siteName}
                    </h2>
                    <p className='text-sm leading-relaxed text-white/70'>
                      تبحث عن شريك موثوق لتشغيل أسطول التوصيل لمنصتك أو سلسلة متاجرك؟ أرسل لنا
                      تفاصيل احتياجك وسيتواصل معك فريق تطوير الأعمال لتنسيق خطة التشغيل والتعاقد.
                    </p>
                  </div>

                  <div className='mt-8 space-y-3 border-t border-white/10 pt-6 text-sm text-white/85'>
                    <div className='flex items-center gap-2.5'>
                      <CheckCircle2 className='size-4 shrink-0 text-[#e15200]' />
                      <span>عقود تشغيل مرنة لأساطيل التوصيل السريع والميل الأخير</span>
                    </div>
                    <div className='flex items-center gap-2.5'>
                      <CheckCircle2 className='size-4 shrink-0 text-[#e15200]' />
                      <span>تخصيص فرق عمل وإشراف ميداني حسب نطاق التغطية</span>
                    </div>
                    <div className='flex items-center gap-2.5'>
                      <CheckCircle2 className='size-4 shrink-0 text-[#e15200]' />
                      <span>جاهزية فورية للبدء وفق اتفاقيات مستوى خدمة واضحة</span>
                    </div>
                  </div>
                </div>

                <div className='rounded-[24px] border border-[#212121]/8 bg-white p-7 sm:p-9 lg:col-span-7'>
                  {submitted ? (
                    <div className='flex h-full min-h-[300px] flex-col items-center justify-center text-center'>
                      <div className='mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#ffe9db] text-[#e15200]'>
                        <CheckCircle2 className='size-7' />
                      </div>
                      <h3 className='text-xl font-black text-[#212121]'>
                        تم استلام طلب الشراكة بنجاح
                      </h3>
                      <p className='mt-2 max-w-md text-sm leading-relaxed text-[#646b75]'>
                        شكراً لتواصلكم من{' '}
                        <span className='font-bold text-[#212121]'>{companyName}</span>. سيقوم فريق
                        تطوير الأعمال بمراجعة طلبكم والتواصل معكم في أقرب وقت ممكن.
                      </p>
                      <button
                        type='button'
                        onClick={() => {
                          setSubmitted(false);
                          setCompanyName('');
                          setContactName('');
                          setContactInfo('');
                          setNotes('');
                        }}
                        className='mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#212121]/20 px-5 py-2.5 text-xs font-bold text-[#212121] transition-colors hover:bg-[#212121] hover:text-white'
                      >
                        <span>إرسال طلب جديد</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className='space-y-4'>
                      <div className='mb-2'>
                        <h3 className='text-xl font-extrabold text-[#212121]'>
                          طلب تعاقد وتشغيل أسطول
                        </h3>
                        <p className='mt-1 text-xs text-[#646b75]'>
                          أدخل بيانات الشركة وسنتواصل معك لتقديم العرض التشغيلي المناسب
                        </p>
                      </div>

                      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                        <div className='space-y-1.5'>
                          <label className='block text-xs font-bold text-[#212121]'>
                            اسم الشركة / المنصة *
                          </label>
                          <input
                            type='text'
                            required
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            placeholder='مثال: شركة التوصيل السريع'
                            className='w-full rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                          />
                        </div>
                        <div className='space-y-1.5'>
                          <label className='block text-xs font-bold text-[#212121]'>
                            اسم المسؤول *
                          </label>
                          <input
                            type='text'
                            required
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            placeholder='الاسم الكامل'
                            className='w-full rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                          />
                        </div>
                      </div>

                      <div className='space-y-1.5'>
                        <label className='block text-xs font-bold text-[#212121]'>
                          رقم الجوال أو البريد الإلكتروني الرسمي *
                        </label>
                        <input
                          type='text'
                          required
                          value={contactInfo}
                          onChange={(e) => setContactInfo(e.target.value)}
                          placeholder='name@company.com أو 05XXXXXXXX'
                          className='w-full rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                        />
                      </div>

                      <div className='space-y-1.5'>
                        <label className='block text-xs font-bold text-[#212121]'>
                          نطاق التشغيل المطلوب (المدن / طبيعة النشاط)
                        </label>
                        <textarea
                          rows={3}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder='اذكر المدن المستهدفة ونوع خدمات التوصيل المطلوبة...'
                          className='w-full resize-none rounded-xl border border-[#212121]/12 bg-[#f8f9fa] px-4 py-3 text-sm text-[#212121] outline-none transition-colors focus:border-[#e15200] focus:bg-white'
                        />
                      </div>

                      <button
                        type='submit'
                        className='inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#e15200] px-7 py-3.5 text-sm font-extrabold text-white transition-all hover:bg-[#c94900] active:scale-[0.99] sm:w-auto'
                      >
                        <Send className='size-4' />
                        <span>إرسال طلب الشراكة</span>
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
      <footer className='border-t border-[#212121]/8 bg-[#f8f9fa] py-8 text-xs text-[#646b75]'>
        <div className='mx-auto flex w-full max-w-[1400px] flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-10'>
          <div className='flex items-center gap-3'>
            <div className='flex size-9 items-center justify-center overflow-hidden rounded-xl border border-[#212121]/8 bg-white p-1'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt={siteName} className='max-h-full max-w-full object-contain' />
            </div>
            <div>
              <p className='font-extrabold text-[#212121]'>{siteName}</p>
              <p className='text-[11px] text-[#646b75]'>
                حلول تشغيل وإدارة أساطيل التوصيل — المملكة العربية السعودية
              </p>
            </div>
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

      {/* Stealth Login Dialog — validates credentials cleanly & only redirects to ops subdomain if valid */}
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
