'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Camera, Loader2, Save, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DASHBOARD_CARD } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/aams';
import { resolvePreviewUrl, type EditTab } from './employee-edit-schema';

export function PreviewImage({
  src,
  alt,
  className
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [fallback, setFallback] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvePreviewUrl(src, fallback)}
      alt={alt}
      referrerPolicy='no-referrer'
      onError={() => {
        if (!fallback) setFallback(true);
      }}
      className={className}
    />
  );
}

interface EditHeaderBarProps {
  employee?: Employee;
  jobRoleLabel: string;
  branchId: string;
  branchLabel: string;
  personalImage: string;
  uploadingAvatar: boolean;
  avatarInputRef: React.RefObject<HTMLInputElement | null>;
  tabs: Array<{ id: EditTab; label: string }>;
  activeTab: EditTab;
  saving: boolean;
  onBack: () => void;
  onAvatarUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onChangeTab: (tab: EditTab) => void;
}

export function EditHeaderBar({
  employee,
  jobRoleLabel,
  branchId,
  branchLabel,
  personalImage,
  uploadingAvatar,
  avatarInputRef,
  tabs,
  activeTab,
  saving,
  onBack,
  onAvatarUpload,
  onChangeTab
}: EditHeaderBarProps) {
  return (
    <section className={cn(DASHBOARD_CARD, 'flex flex-col gap-4')}>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <div className='flex min-w-0 items-center gap-3.5'>
          <Button
            type='button'
            variant='outline'
            size='icon'
            onClick={onBack}
            className='size-9 shrink-0 rounded-full'
            title='العودة لملف الموظف'
          >
            <ArrowRight className='size-4' />
          </Button>

          <input
            ref={avatarInputRef}
            type='file'
            accept='image/*'
            className='hidden'
            onChange={onAvatarUpload}
          />
          <button
            type='button'
            onClick={() => avatarInputRef.current?.click()}
            className='group relative flex size-13 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-border bg-muted'
            title='تغيير الصورة الشخصية'
          >
            {uploadingAvatar ? (
              <Loader2 className='size-4 animate-spin text-muted-foreground' />
            ) : personalImage ? (
              <PreviewImage
                src={personalImage}
                alt={employee?.name || 'الموظف'}
                className='size-full object-cover'
              />
            ) : (
              <User className='size-5 text-muted-foreground' />
            )}
            <span className='absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100'>
              <Camera className='size-4' />
            </span>
          </button>

          <div className='min-w-0'>
            <h1 className='truncate text-[17px] font-extrabold text-foreground'>
              {employee?.name || 'تعديل بيانات الموظف'}
            </h1>
            <p className='truncate text-xs font-medium text-muted-foreground'>
              {jobRoleLabel}
              {branchId ? ` · ${branchLabel}` : ''}
              {employee?.key_number ? ` · مفتاح #${employee.key_number}` : ''}
            </p>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-2.5'>
          <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type='button'
                  onClick={() => onChangeTab(tab.id)}
                  className={cn(
                    'relative min-h-8 cursor-pointer rounded-full px-3.5 py-1 text-xs font-bold transition-colors active:scale-95',
                    active
                      ? 'text-white dark:text-[#141416]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId='edit-employee-tab-pill'
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                    />
                  )}
                  <span className='relative z-10'>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <Button
            type='button'
            variant='outline'
            onClick={onBack}
            disabled={saving}
            className='h-9 rounded-full px-4 text-xs font-bold'
          >
            إلغاء
          </Button>
          <Button
            type='submit'
            variant='brand'
            disabled={saving}
            className='h-9 gap-1.5 rounded-full px-5 text-xs font-bold'
          >
            {saving ? <Loader2 className='size-3.5 animate-spin' /> : <Save className='size-3.5' />}
            <span>{saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
          </Button>
        </div>
      </div>
    </section>
  );
}
