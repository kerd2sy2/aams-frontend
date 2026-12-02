'use client';

import * as React from 'react';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';

export function NotificationsEmptyState({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`flex flex-col items-center justify-center px-6 text-center ${
        compact ? 'h-full min-h-[320px] gap-2' : 'py-16 gap-3'
      }`}
    >
      <div className={compact ? 'size-40' : 'size-52'}>
        <DotLottieReact src='/animations/notifications_empty.lottie' loop autoplay />
      </div>
      <div className='space-y-1'>
        <p className='text-sm font-extrabold text-foreground'>لا توجد إشعارات حالياً</p>
        <p className='text-xs font-medium text-muted-foreground'>
          كل التنبيهات والمستجدات تمت مراجعتها
        </p>
      </div>
    </div>
  );
}
