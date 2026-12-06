'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { IdentifierPerformance } from '@/types/target';
import { PRESET_APPS } from './identifier-types';
import { ImagePlus, Upload } from 'lucide-react';

interface IdentifierEditorSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: IdentifierPerformance | null;
  saving: boolean;
  formName: string;
  setFormName: (v: string) => void;
  formCode: string;
  setFormCode: (v: string) => void;
  formAppPreset: string;
  setFormAppPreset: (v: string) => void;
  formCustomApp: string;
  setFormCustomApp: (v: string) => void;
  formImageUrl: string;
  setFormImageUrl: (v: string) => void;
  uploadingImage: boolean;
  formBlocked: boolean;
  setFormBlocked: (v: boolean) => void;
  onUploadPhoto: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function IdentifierEditorSheet({
  open,
  onOpenChange,
  editingItem,
  saving,
  formName,
  setFormName,
  formCode,
  setFormCode,
  formAppPreset,
  setFormAppPreset,
  formCustomApp,
  setFormCustomApp,
  formImageUrl,
  setFormImageUrl,
  uploadingImage,
  formBlocked,
  setFormBlocked,
  onUploadPhoto,
  onSubmit
}: IdentifierEditorSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='left'
        showCloseButton={false}
        className='flex h-full flex-col gap-4 overflow-y-auto p-5 sm:max-w-md'
      >
        <SheetHeader className='p-0'>
          <SheetTitle className='text-base font-extrabold'>
            {editingItem ? 'تعديل بيانات المعرّف' : 'إضافة معرّف جديد'}
          </SheetTitle>
        </SheetHeader>

        <form onSubmit={onSubmit} className='flex flex-col gap-4'>
          {/* App Platform Selector */}
          <div className='flex flex-col gap-2'>
            <label className='text-xs font-bold text-foreground'>التطبيق</label>
            <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
              {PRESET_APPS.map((app) => {
                const active = formAppPreset === app.key;
                return (
                  <button
                    key={app.key}
                    type='button'
                    onClick={() => setFormAppPreset(app.key)}
                    className={cn(
                      'flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-extrabold transition-all',
                      active
                        ? 'border-[#e15200] bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                        : 'border-border bg-muted/30 text-foreground hover:bg-muted/60'
                    )}
                  >
                    <img
                      src={app.logo}
                      alt={app.label}
                      className='size-5 rounded-sm bg-white object-contain p-0.5'
                    />
                    <span>{app.label}</span>
                  </button>
                );
              })}
              <button
                type='button'
                onClick={() => setFormAppPreset('OTHER')}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-extrabold transition-all',
                  formAppPreset === 'OTHER'
                    ? 'border-[#e15200] bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                    : 'border-border bg-muted/30 text-foreground hover:bg-muted/60'
                )}
              >
                <span>تطبيق آخر</span>
              </button>
            </div>

            {formAppPreset === 'OTHER' && (
              <Input
                type='text'
                value={formCustomApp}
                onChange={(e) => setFormCustomApp(e.target.value)}
                placeholder='اكتب اسم التطبيق (مثال: JAHEZ / MRSOOL)...'
                className='h-11 rounded-xl text-base md:text-sm'
                required
              />
            )}
          </div>

          <div className='flex flex-col gap-1.5'>
            <label className='text-xs font-bold text-foreground'>
              اسم الحساب <span className='text-destructive'>*</span>
            </label>
            <Input
              type='text'
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder='مثال: أحمد محمد'
              required
              className='h-11 rounded-xl text-base md:text-sm'
            />
          </div>

          <div className='flex flex-col gap-1.5'>
            <label className='text-xs font-bold text-foreground'>كود المعرّف / رقم الجوال</label>
            <Input
              type='text'
              value={formCode}
              onChange={(e) => setFormCode(toEnglishDigits(e.target.value))}
              placeholder='مثال: 05xxxxxxxx أو 123456'
              className='h-11 rounded-xl font-mono text-base md:text-sm'
            />
          </div>

          {/* Clean Centered Identifier Photo Picker + URL Field */}
          <div className='flex flex-col items-center gap-3 rounded-2xl border border-border/80 bg-muted/25 p-4'>
            <label className='group relative cursor-pointer'>
              <Avatar className='size-20 border-2 border-background shadow-sm ring-2 ring-border transition-all group-hover:ring-[#e15200]'>
                {formImageUrl ? (
                  <AvatarImage
                    src={formImageUrl}
                    alt={formName || 'صورة'}
                    className='object-cover'
                  />
                ) : null}
                <AvatarFallback className='bg-muted text-muted-foreground'>
                  <ImagePlus className='size-7' />
                </AvatarFallback>
              </Avatar>
              <span className='absolute -bottom-1 -end-1 flex size-8 items-center justify-center rounded-full border-2 border-background bg-[#e15200] text-white shadow-sm transition-transform group-hover:scale-105'>
                <Upload className='size-3.5' />
              </span>
              <input
                type='file'
                accept='image/*'
                onChange={onUploadPhoto}
                disabled={uploadingImage}
                className='hidden'
              />
            </label>

            <div className='flex items-center gap-2 text-xs'>
              <span className='font-bold text-foreground'>
                {uploadingImage ? 'جاري رفع الصورة...' : 'اضغط على الصورة لرفع ملف أو الصق الرابط'}
              </span>
              {formImageUrl && (
                <button
                  type='button'
                  onClick={() => setFormImageUrl('')}
                  className='cursor-pointer font-bold text-destructive hover:underline'
                >
                  إزالة
                </button>
              )}
            </div>

            <Input
              type='text'
              dir='ltr'
              value={formImageUrl}
              onChange={(e) => setFormImageUrl(e.target.value)}
              placeholder='/uploads/identifiers/... أو https://...'
              className='h-10 w-full rounded-xl bg-background px-3 font-mono text-base md:text-xs'
            />
          </div>

          {/* Status Toggle */}
          <div className='flex items-center justify-between rounded-xl border border-border bg-muted/35 px-3.5 py-2.5'>
            <span className='text-xs font-bold text-foreground'>حالة الحساب</span>
            <div className='flex items-center gap-1.5'>
              <button
                type='button'
                onClick={() => setFormBlocked(false)}
                className={cn(
                  'h-8 cursor-pointer rounded-lg px-3 text-xs font-bold',
                  !formBlocked ? 'bg-emerald-600 text-white' : 'bg-background text-muted-foreground'
                )}
              >
                متاح
              </button>
              <button
                type='button'
                onClick={() => setFormBlocked(true)}
                className={cn(
                  'h-8 cursor-pointer rounded-lg px-3 text-xs font-bold',
                  formBlocked ? 'bg-red-600 text-white' : 'bg-background text-muted-foreground'
                )}
              >
                محظور
              </button>
            </div>
          </div>

          <div className='flex items-center justify-end gap-2 pt-1'>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              className='h-11 rounded-xl px-4 font-bold'
            >
              إلغاء
            </Button>
            <LoadingButton
              type='submit'
              loading={saving}
              loadingLabel='جاري الحفظ...'
              className='h-11 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-5 font-extrabold text-white'
            >
              {editingItem ? 'حفظ التعديلات' : 'إضافة المعرّف'}
            </LoadingButton>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
