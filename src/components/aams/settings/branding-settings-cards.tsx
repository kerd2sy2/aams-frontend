'use client';

import React from 'react';
import { CheckCircle2, Globe, Image as ImageIcon, Link2, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ImageUploader } from '@/components/aams/image-uploader';

interface BrandingSettingsCardsProps {
  logoUrl: string;
  onLogoUrlChange: (val: string) => void;
  effectiveLogo: string;
  siteName: string;
  onSiteNameChange: (val: string) => void;
  effectiveName: string;
  appDownloadUrl: string;
  onAppDownloadUrlChange: (val: string) => void;
  canManageSettings: boolean;
}

export function BrandingSettingsCards({
  logoUrl,
  onLogoUrlChange,
  effectiveLogo,
  siteName,
  onSiteNameChange,
  effectiveName,
  appDownloadUrl,
  onAppDownloadUrlChange,
  canManageSettings
}: BrandingSettingsCardsProps) {
  return (
    <div className='grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2'>
      <div className='flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)]'>
        <div className='flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4'>
          <div className='flex items-center gap-2.5'>
            <div className='flex size-9 items-center justify-center rounded-xl bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'>
              <ImageIcon className='size-4' />
            </div>
            <div>
              <h2 className='text-sm font-extrabold text-foreground'>الشعار والهوية البصرية</h2>
              <p className='text-[11px] text-muted-foreground'>
                يتحدث تلقائياً في الداشبورد والبطاقات والتقارير وتطبيق الموبايل
              </p>
            </div>
          </div>
          {logoUrl && (
            <Badge
              variant='outline'
              className='gap-1 border-emerald-200 bg-emerald-50 text-[11px] font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
            >
              <CheckCircle2 className='size-3' />
              مخصص
            </Badge>
          )}
        </div>

        <div className='flex flex-1 flex-col justify-between gap-4 p-5'>
          <ImageUploader
            label='رفع شعار جديد (PNG / WEBP بخلفية شفافة)'
            category='logo'
            value={logoUrl}
            onChange={onLogoUrlChange}
            description='يُفضّل صورة بخلفية شفافة بوضوح عالٍ.'
          />

          <div className='grid grid-cols-3 gap-2.5'>
            <div className='flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border/60 bg-[#212121] p-3 text-white'>
              <img
                src={effectiveLogo}
                alt='Dark preview'
                className='h-9 max-w-[90px] object-contain'
              />
              <span className='text-[10px] text-white/60'>الطباعة والتقارير</span>
            </div>

            <div className='flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-muted/30 p-3'>
              <img
                src={effectiveLogo}
                alt='Light preview'
                className='h-9 max-w-[90px] object-contain'
              />
              <span className='text-[10px] text-muted-foreground'>صفحة الدخول</span>
            </div>

            <div className='flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[#e15200]/25 bg-[#e15200]/5 p-3'>
              <div className='flex size-9 items-center justify-center rounded-lg bg-white p-1 shadow-xs'>
                <img
                  src={effectiveLogo}
                  alt='Mobile preview'
                  className='size-full object-contain'
                />
              </div>
              <span className='inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground'>
                <Smartphone className='size-3 text-[#e15200]' />
                الموبايل
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className='flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.03)]'>
        <div className='flex items-center gap-2.5 border-b border-border/70 px-5 py-4'>
          <div className='flex size-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400'>
            <Globe className='size-4' />
          </div>
          <div>
            <h2 className='text-sm font-extrabold text-foreground'>بيانات النظام والرابط</h2>
            <p className='text-[11px] text-muted-foreground'>
              الاسم الرسمي للمؤسسة ورابط تحميل تطبيق المندوب
            </p>
          </div>
        </div>

        <div className='flex flex-1 flex-col justify-between gap-5 p-5'>
          <div className='space-y-4'>
            <div className='space-y-1.5'>
              <Label className='text-xs font-bold text-muted-foreground'>
                اسم الموقع / المؤسسة
              </Label>
              <Input
                value={siteName}
                onChange={(e) => onSiteNameChange(e.target.value)}
                placeholder='مثال: نظام إدارة التوصيل AAMS'
                className='h-11 rounded-xl text-sm font-semibold'
                disabled={!canManageSettings}
              />
              <p className='text-[11px] text-muted-foreground'>
                يظهر في رأس التقارير، صفحة الدخول، وترويسة المستندات الرسمية.
              </p>
            </div>

            <div className='space-y-1.5'>
              <Label className='flex items-center gap-1.5 text-xs font-bold text-muted-foreground'>
                <Link2 className='size-3.5' />
                رابط تحميل تطبيق المندوب (Google Play)
              </Label>
              <Input
                value={appDownloadUrl}
                onChange={(e) => onAppDownloadUrlChange(e.target.value)}
                placeholder='https://play.google.com/store/apps/details?id=com.aams.app'
                dir='ltr'
                className='h-11 rounded-xl text-left font-mono text-xs'
                disabled={!canManageSettings}
              />
              <p className='text-[11px] text-muted-foreground'>
                يُستخدم تلقائياً لتوليد باركود QR وزر التحميل في الصفحة الرئيسية للموقع.
              </p>
            </div>
          </div>

          <div className='rounded-xl border border-border/60 bg-muted/30 px-4 py-3 text-xs text-muted-foreground'>
            اسم العرض الحالي:{' '}
            <strong className='font-extrabold text-foreground'>{effectiveName}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
