'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Elias, { type EliasBook, type EliasLetter } from '@/components/ui/elias-author-hero';
import {
  ArrowUpLeft,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Headphones,
  Layers,
  Mail,
  Send,
  ShieldCheck,
  TrendingUp,
  Wrench
} from 'lucide-react';

interface B2BLandingViewProps {
  siteName: string;
  logoUrl: string;
}

const CAPABILITY_BOOKS: EliasBook[] = [
  {
    label: 'إدارة الأساطيل',
    title: 'إدارة الأساطيل',
    coverLines: ['إدارة', 'الأساطيل', 'المتكاملة'],
    topics: ['تجهيز', 'صيانة', 'جاهزية'],
    art: 'sunrise',
    colors: { cover: '#ffe9db', type: '#212121', spine: '#e15200' },
    chapter: 'المحور الأول',
    chapterTitle: 'جاهزية مستمرة للأسطول',
    text: 'تجهيز وإدارة مركبات التوصيل وفق أعلى معايير السلامة والتبريد الحراري لضمان استمرارية التشغيل دون انقطاع.'
  },
  {
    label: 'تشغيل المناديب',
    title: 'تشغيل المناديب',
    coverLines: ['تشغيل', 'الكوادر', 'الميدانية'],
    topics: ['تأهيل', 'إشراف', 'انضباط'],
    art: 'lamp',
    colors: { cover: '#212121', type: '#f8f9fa', spine: '#e15200' },
    chapter: 'المحور الثاني',
    chapterTitle: 'إشراف ميداني منضبط',
    text: 'استقطاب وتدريب المناديب وإدارتهم عبر فرق إشراف ميدانية تضمن جودة التوصيل والالتزام الكامل بمعايير الشركاء.'
  },
  {
    label: 'الالتزام والرقابة',
    title: 'الالتزام والرقابة',
    coverLines: ['الالتزام', 'النظامي', 'والرقابة'],
    topics: ['تراخيص', 'تأمين', 'حوكمة'],
    art: 'path',
    colors: { cover: '#f3f4f6', type: '#212121', spine: '#212121' },
    chapter: 'المحور الثالث',
    chapterTitle: 'امتثال كامل للأنظمة',
    text: 'تغطية شاملة لكافة المتطلبات النظامية والتراخيص والتأمين والتوثيق لضمان شراكة آمنة ومستقرة للشركات.'
  },
  {
    label: 'التغطية والتوسع',
    title: 'التغطية والتوسع',
    coverLines: ['مرونة', 'التغطية', 'والتوسع'],
    topics: ['ذروة الطلب', 'انتشار', 'سرعة'],
    art: 'days',
    colors: { cover: '#eef2f7', type: '#212121', spine: '#e15200' },
    chapter: 'المحور الرابع',
    chapterTitle: 'توسع مرن مع نمو أعمالك',
    text: 'قدرة تشغيلية مرنة لتوسيع فرق التوصيل وتغطية مناطق جديدة بسرعة استجابة عالية خلال المواسم وأوقات الذروة.'
  }
];

const PARTNERSHIP_LETTER: EliasLetter = {
  eyebrow: 'ميثاق الشراكة التشغيلية',
  greeting: 'شريكنا العزيز،',
  stamp: 'معتمد',
  postmark: 'AAMS',
  seal: 'A',
  sealing: 'جاهز للتعاقد',
  counter: 'التزام',
  messages: [
    'نلتزم بتوفير أسطول توصيل جاهز ومنضبط يعمل كامتداد مباشر لعملياتكم اليومية بأعلى معايير الجودة.',
    'نوفر إشرافاً ميدانياً متواصلاً وحوكمة تشغيلية دقيقة تمنحكم رؤية واضحة واستقراراً كاملاً في الأداء.',
    'نتولى كافة الجوانب التشغيلية من تجهيز وصيانة وإدارة كوادر لتتفرغوا بالكامل لتنمية منصتكم وعملائكم.'
  ]
};

const CONTRACTED_PARTNERS = [
  {
    name: 'نينجا',
    enName: 'Ninja',
    logo: '/ninja.png',
    role: 'شريك تشغيل أسطول توصيل سريع'
  },
  {
    name: 'كيتا',
    enName: 'Keeta',
    logo: '/keeta.png',
    role: 'شريك تشغيل وتغطية ميدانية'
  },
  {
    name: 'هنقرستيشن',
    enName: 'HungerStation',
    logo: '/hungerstation.png',
    role: 'شريك تشغيل منصات توصيل الطلبات'
  },
  {
    name: 'تويو',
    enName: 'ToYou',
    logo: '/toyou.png',
    role: 'شريك خدمات لوجستية وميل أخير'
  }
];

const ADVANTAGES = [
  {
    icon: Layers,
    title: 'جاهزية تشغيلية متكاملة للأسطول',
    description:
      'نوفر دراجات ومركبات مجهزة بالكامل بصناديق حفظ حرارية معيارية وجاهزة للانطلاق الفوري فور توقيع العقد.'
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

function splitDisplayBrand(siteName: string): { first: string; last: string } {
  const asciiWords = siteName
    .replace(/[^A-Za-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (asciiWords.length >= 2) {
    return { first: asciiWords[0], last: asciiWords.slice(1).join(' ') };
  }
  if (asciiWords.length === 1) {
    return { first: asciiWords[0], last: 'LOGISTICS' };
  }
  return { first: 'AAMS', last: 'LOGISTICS' };
}

export function B2BLandingView({ siteName, logoUrl }: B2BLandingViewProps) {
  const displayBrand = splitDisplayBrand(siteName);
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim() || !contactInfo.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className='min-h-screen bg-[#f8f9fa] text-[#212121] antialiased selection:bg-[#e15200]/15 selection:text-[#e15200]'>
      {/* 1. Editorial Elias Hero adapted to AAMS Palette */}
      <Elias
        brand={{ name: displayBrand.first, href: '#top' }}
        navStatus={{ label: 'متاحون لعقود التشغيل', detail: 'المملكة العربية السعودية' }}
        navLinks={{
          left: [
            { label: 'الرئيسية', href: '#top', active: true },
            { label: 'الشركاء', href: '#partners' }
          ],
          right: [
            { label: 'المزايا', href: '#advantages' },
            { label: 'تواصل معنا', href: '#contact' }
          ]
        }}
        navCta={{ label: 'طلب شراكة', href: '#contact' }}
        name={{ first: displayBrand.first, last: displayBrand.last }}
        portrait={{
          src: '/hero-fleet.jpg',
          alt: `${siteName} - أسطول التوصيل`,
          width: 900,
          height: 1200
        }}
        intro={{
          roles: ['تشغيل أساطيل', 'توصيل الميل الأخير', 'شراكات B2B'],
          headline: ['شريكك التشغيلي', 'لأساطيل التوصيل', 'في المملكة'],
          description:
            'نوفّر حلول تشغيل متكاملة لأساطيل ومناديب التوصيل لمنصات التجارة والتوصيل السريع، بكفاءة ميدانية عالية والتزام نظامي كامل.'
        }}
        books={CAPABILITY_BOOKS}
        bookCard={{
          href: '#advantages',
          open: 'استعراض',
          close: 'إغلاق والانتقال للتالي',
          folio: 'AAMS'
        }}
        letter={PARTNERSHIP_LETTER}
        socialLinks={[
          { label: 'الشركات المتعاقد معها', href: '#partners' },
          { label: 'مزايا الشراكة', href: '#advantages' },
          { label: 'تواصل للتعاقد', href: '#contact' }
        ]}
      />

      {/* 2. Contracted Partners Section (Pure Brand Authority — Zero Numbers) */}
      <section
        id='partners'
        dir='rtl'
        className='border-t border-[#212121]/8 bg-[#f8f9fa] py-20 sm:py-24'
      >
        <div className='mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10'>
          <div className='mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end'>
            <div className='space-y-3'>
              <div className='inline-flex items-center gap-2 rounded-full bg-[#ffe9db] px-3.5 py-1.5 text-xs font-bold text-[#e15200]'>
                <Building2 className='size-3.5' />
                <span>الشركات المتعاقد معها</span>
              </div>
              <h2 className='text-2xl font-black tracking-tight text-[#212121] sm:text-4xl'>
                شركاء التشغيل في المملكة
              </h2>
            </div>
            <p className='max-w-md text-sm leading-relaxed text-[#646b75] sm:text-base'>
              نعتز بثقة أبرز منصات التوصيل والتجارة السريعة عبر عقود تشغيل ميدانية مستمرة تلبي أعلى
              معايير الأداء والجودة.
            </p>
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {CONTRACTED_PARTNERS.map((partner) => (
              <div
                key={partner.enName}
                className='group flex flex-col justify-between rounded-[22px] border border-[#212121]/8 bg-white p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#e15200]/40 hover:shadow-[0_18px_40px_-24px_rgba(33,33,33,0.22)]'
              >
                <div className='mb-6 flex items-center justify-between'>
                  <div className='flex size-16 items-center justify-center overflow-hidden rounded-2xl border border-[#212121]/6 bg-[#f8f9fa] p-2.5'>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={partner.logo}
                      alt={partner.name}
                      className='max-h-full max-w-full object-contain'
                    />
                  </div>
                  <span className='rounded-full bg-[#f8f9fa] px-3 py-1 text-[11px] font-bold text-[#646b75] transition-colors group-hover:bg-[#ffe9db] group-hover:text-[#e15200]'>
                    {partner.enName}
                  </span>
                </div>
                <div>
                  <h3 className='text-lg font-extrabold text-[#212121]'>{partner.name}</h3>
                  <p className='mt-1 text-xs leading-relaxed text-[#646b75]'>{partner.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. B2B Advantages Bento Grid (Zero Numbers) */}
      <section
        id='advantages'
        dir='rtl'
        className='border-t border-[#212121]/8 bg-white py-20 sm:py-24'
      >
        <div className='mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10'>
          <div className='mb-12 max-w-2xl space-y-3'>
            <div className='inline-flex items-center gap-2 rounded-full bg-[#ffe9db] px-3.5 py-1.5 text-xs font-bold text-[#e15200]'>
              <span>مزايا الشراكة معنا</span>
            </div>
            <h2 className='text-2xl font-black tracking-tight text-[#212121] sm:text-4xl'>
              لماذا تختارنا منصات التوصيل كشريك تشغيلي؟
            </h2>
            <p className='text-sm leading-relaxed text-[#646b75] sm:text-base'>
              نجمع بين الانضباط الميداني، الجاهزية الفنية للأسطول، والالتزام النظامي الكامل لنقدم
              تجربة تشغيل موثوقة ومستدامة لقطاع الأعمال.
            </p>
          </div>

          <div className='grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3'>
            {ADVANTAGES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className='group flex flex-col justify-between rounded-[24px] border border-[#212121]/8 bg-[#f8f9fa] p-6 transition-all duration-300 hover:border-[#e15200]/35 hover:bg-white hover:shadow-[0_18px_40px_-24px_rgba(33,33,33,0.18)]'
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
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. B2B Partnership Contact Section */}
      <section
        id='contact'
        dir='rtl'
        className='border-t border-[#212121]/8 bg-[#f8f9fa] py-20 sm:py-24'
      >
        <div className='mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10'>
          <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
            {/* Editorial Dark Charcoal Card */}
            <div className='flex flex-col justify-between rounded-[28px] bg-[#212121] p-8 text-white sm:p-10 lg:col-span-5'>
              <div className='space-y-5'>
                <span className='inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-[#ff8d4c]'>
                  <Mail className='size-3.5' />
                  <span>قطاع الأعمال والشراكات (B2B)</span>
                </span>
                <h2 className='text-2xl font-black leading-tight sm:text-3xl'>
                  ابدأ شراكتك التشغيلية مع {siteName}
                </h2>
                <p className='text-sm leading-relaxed text-white/70'>
                  تبحث عن شريك موثوق لتشغيل أسطول التوصيل لمنصتك أو سلسلة متاجرك؟ أرسل لنا تفاصيل
                  احتياجك وسيتواصل معك فريق تطوير الأعمال لتنسيق خطة التشغيل والتعاقد.
                </p>
              </div>

              <div className='mt-10 space-y-3 border-t border-white/10 pt-6 text-sm text-white/80'>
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

            {/* Clean White B2B Inquiry Form */}
            <div className='rounded-[28px] border border-[#212121]/8 bg-white p-8 shadow-[0_18px_40px_-28px_rgba(33,33,33,0.16)] sm:p-10 lg:col-span-7'>
              {submitted ? (
                <div className='flex h-full min-h-[320px] flex-col items-center justify-center text-center'>
                  <div className='mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#ffe9db] text-[#e15200]'>
                    <CheckCircle2 className='size-7' />
                  </div>
                  <h3 className='text-xl font-black text-[#212121]'>تم استلام طلب الشراكة بنجاح</h3>
                  <p className='mt-2 max-w-md text-sm leading-relaxed text-[#646b75]'>
                    شكراً لتواصلكم من <span className='font-bold text-[#212121]'>{companyName}</span>
                    . سيقوم فريق تطوير الأعمال بمراجعة طلبكم والتواصل معكم في أقرب وقت ممكن.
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
                    className='mt-6 inline-flex items-center gap-2 rounded-full border border-[#212121]/20 px-5 py-2.5 text-xs font-bold text-[#212121] transition-colors hover:bg-[#212121] hover:text-white'
                  >
                    <span>إرسال طلب جديد</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className='space-y-5'>
                  <div className='mb-2'>
                    <h3 className='text-xl font-extrabold text-[#212121]'>طلب تعاقد وتشغيل أسطول</h3>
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
                    className='inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#e15200] px-6 py-3.5 text-sm font-extrabold text-white transition-all hover:bg-[#c94900] active:scale-[0.99] sm:w-auto'
                  >
                    <Send className='size-4' />
                    <span>إرسال طلب الشراكة</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Clean Minimal Corporate Footer (B2B Only) */}
      <footer
        dir='rtl'
        className='border-t border-[#212121]/8 bg-white py-8 text-xs text-[#646b75]'
      >
        <div className='mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-10'>
          <div className='flex items-center gap-3'>
            <div className='flex size-9 items-center justify-center overflow-hidden rounded-xl border border-[#212121]/8 bg-[#f8f9fa] p-1'>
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
            <a href='#partners' className='transition-colors hover:text-[#e15200]'>
              الشركاء
            </a>
            <a href='#advantages' className='transition-colors hover:text-[#e15200]'>
              المزايا
            </a>
            <a href='#contact' className='transition-colors hover:text-[#e15200]'>
              تواصل معنا
            </a>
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
    </div>
  );
}
