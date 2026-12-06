'use client';

import * as React from 'react';
import { motion } from 'motion/react';
import { SOURCE_NODES } from './pipeline-data';

export function PartnersLogoStrip() {
  return (
    <div id='partners' dir='rtl' className='mx-auto mt-12 max-w-5xl px-4 sm:mt-14 sm:px-6'>
      <p className='mb-5 text-center text-xs font-bold text-[#646b75]'>شركاء النجاح</p>
      <div className='grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4'>
        {SOURCE_NODES.map((partner, idx) => (
          <motion.div
            key={partner.id}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, delay: idx * 0.06 }}
            className='group flex items-center gap-3 rounded-2xl border border-[#212121]/8 bg-white px-4 py-3.5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#e15200]/35 hover:shadow-md'
          >
            <div className='flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f8f9fa] p-2'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={partner.logo}
                alt={partner.name}
                className='max-h-full max-w-full object-contain'
              />
            </div>
            <div className='min-w-0'>
              <p className='truncate text-sm font-extrabold text-[#212121]'>{partner.name}</p>
              <p className='truncate text-[11px] font-medium text-[#646b75]'>{partner.enName}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
