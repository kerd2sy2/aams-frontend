'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Send } from 'lucide-react';

export interface B2BContactSectionProps {
  siteName: string;
}

export function B2BContactSection({ siteName }: B2BContactSectionProps) {
  const [companyName, setCompanyName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactInfo.trim()) return;
    setSubmitted(true);
  };

  return (
    <section id='contact' className='border-t border-[#212121]/8 bg-white py-16 sm:py-22'>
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
  );
}
