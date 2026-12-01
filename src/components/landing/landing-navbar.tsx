'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck, QrCode, Menu, X, ArrowUpLeft } from 'lucide-react';
import { ScrollProgressBar } from './landing-motion';

interface LandingNavbarProps {
  logoUrl?: string;
  siteName?: string;
}

const NAV_LINKS = [
  { href: '#partners', label: 'شركاء النجاح' },
  { href: '#about', label: 'رحلة التشغيل' },
  { href: '#features', label: 'مزايا المنظومة' },
  { href: '#download', label: 'تحميل التطبيق' }
];

export function LandingNavbar({
  logoUrl = '/logo.png',
  siteName = 'AAMS Logistics'
}: LandingNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 32);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <ScrollProgressBar />

      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled ? 'pt-3 px-3 sm:px-6' : 'pt-0 px-0'
        }`}
      >
        <div
          className={`mx-auto transition-all duration-300 ${
            scrolled
              ? 'max-w-6xl rounded-2xl bg-[#0b0d14]/88 backdrop-blur-xl border border-white/12 shadow-[0_14px_45px_-12px_rgba(0,0,0,0.55)] px-4 sm:px-6 h-[64px]'
              : 'max-w-7xl rounded-none bg-transparent border-b border-white/[0.06] px-4 sm:px-6 lg:px-8 h-[76px]'
          }`}
        >
          <div className='flex items-center justify-between h-full'>
            {/* Right Side (RTL): Logo + Brand */}
            <Link href='/' className='flex items-center gap-3 group cursor-pointer select-none'>
              <div className='relative w-10 h-10 flex items-center justify-center rounded-xl bg-white/[0.06] border border-white/10 p-1.5 shrink-0 group-hover:border-orange-500/50 transition-colors'>
                <Image
                  src={logoUrl || '/logo.png'}
                  alt={siteName}
                  width={36}
                  height={36}
                  className='object-contain w-full h-full'
                  priority
                />
              </div>

              <div className='flex flex-col text-right justify-center'>
                <span className='font-black text-[15px] sm:text-base text-white tracking-tight leading-tight group-hover:text-orange-400 transition-colors'>
                  AAMS <span className='text-orange-500'>Logistics</span>
                </span>
                <span className='text-[11px] font-medium text-slate-400 leading-tight mt-0.5 hidden sm:block'>
                  منظومة العمليات والتشغيل الميداني
                </span>
              </div>
            </Link>

            {/* Center: Navigation Links */}
            <nav className='hidden lg:flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/[0.07] p-1'>
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className='px-4 py-1.5 rounded-full text-sm font-semibold text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors'
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Left Side (RTL): Actions */}
            <div className='flex items-center gap-2 sm:gap-2.5'>
              <a
                href='#download'
                title='تحميل التطبيق'
                aria-label='تحميل التطبيق'
                className='flex items-center justify-center w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-orange-500/20 text-orange-400 border border-white/10 hover:border-orange-500/40 transition-colors'
              >
                <QrCode className='w-5 h-5' />
              </a>

              <Link
                href='/login'
                className='hidden sm:inline-flex items-center gap-2 h-10 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-l from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 shadow-[0_6px_20px_-6px_rgba(249,115,22,0.65)] transition-all active:scale-[0.98]'
              >
                <ShieldCheck className='w-4 h-4' />
                <span>بوابة المشرفين</span>
                <ArrowUpLeft className='w-3.5 h-3.5 opacity-80' />
              </Link>

              <button
                type='button'
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className='lg:hidden flex items-center justify-center w-10 h-10 rounded-xl bg-white/[0.07] text-slate-200 hover:text-white border border-white/10 transition-colors'
                aria-label='القائمة'
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className='w-5 h-5' /> : <Menu className='w-5 h-5' />}
              </button>
            </div>
          </div>
        </div>

        {/* Animated Mobile Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className='lg:hidden mx-3 sm:mx-6 mt-2 rounded-2xl bg-[#0e111a]/95 backdrop-blur-xl border border-white/12 p-5 shadow-2xl'
            >
              <nav className='flex flex-col gap-1.5 text-right mb-4'>
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className='px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/[0.06] transition-colors'
                  >
                    {item.label}
                  </a>
                ))}
              </nav>

              <div className='pt-3 border-t border-white/10 flex flex-col gap-2'>
                <Link
                  href='/login'
                  onClick={() => setMobileMenuOpen(false)}
                  className='flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-l from-orange-500 to-orange-600'
                >
                  <ShieldCheck className='w-4 h-4' />
                  <span>دخول بوابة المشرفين والإدارة</span>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
