'use client';

import React, { useRef, useState } from 'react';
import { FileCheck, FileText, Loader2, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { employeeApi } from '@/lib/aams/services';
import { DASHBOARD_CARD } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import { PreviewImage } from './edit-header-bar';

export function DocumentTile({
  label,
  hint,
  value,
  category,
  onChange,
  onPreview
}: {
  label: string;
  hint?: string;
  value: string;
  category: 'national_id' | 'license' | 'passport' | 'registration';
  onChange: (url: string) => void;
  onPreview: (src: string, alt: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('يرجى اختيار صورة صالحة (PNG, JPG, WEBP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('حجم الصورة يجب أن لا يتجاوز 5 ميجابايت');
      return;
    }

    try {
      setUploading(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        try {
          const uploadedUrl = await employeeApi.uploadImage(file, category);
          onChange(uploadedUrl || base64);
          toast.success(`تم رفع ${label}`);
        } catch {
          onChange(base64);
        } finally {
          setUploading(false);
          if (inputRef.current) inputRef.current.value = '';
        }
      };
      reader.readAsDataURL(file);
    } catch {
      toast.error('فشل رفع الصورة');
      setUploading(false);
    }
  };

  return (
    <div className='flex flex-col justify-between gap-3 rounded-2xl border border-border/80 bg-muted/35 p-4 transition-colors hover:bg-muted/50'>
      <input ref={inputRef} type='file' accept='image/*' className='hidden' onChange={handleFile} />

      <div className='flex items-center justify-between gap-2'>
        <span className='truncate text-xs font-extrabold text-foreground'>{label}</span>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
            value
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-background text-muted-foreground'
          )}
        >
          <span
            className={cn(
              'size-1.5 rounded-full',
              value ? 'bg-emerald-500' : 'bg-muted-foreground/40'
            )}
          />
          {value ? 'مرفوع' : 'غير مرفوع'}
        </span>
      </div>

      <button
        type='button'
        onClick={() => (value ? onPreview(value, label) : inputRef.current?.click())}
        className='flex h-36 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-background transition-opacity hover:opacity-90'
      >
        {uploading ? (
          <Loader2 className='size-5 animate-spin text-muted-foreground' />
        ) : value ? (
          <PreviewImage src={value} alt={label} className='size-full object-contain p-1.5' />
        ) : (
          <div className='flex flex-col items-center gap-1.5 text-muted-foreground'>
            <FileCheck className='size-6 opacity-40' />
            <span className='text-[11px] font-medium'>{hint || 'اضغط لرفع صورة'}</span>
          </div>
        )}
      </button>

      <div className='flex items-center gap-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className='h-8 flex-1 gap-1.5 rounded-full bg-background text-xs font-bold'
        >
          <Upload className='size-3.5' />
          <span>{value ? 'تغيير الصورة' : 'رفع صورة'}</span>
        </Button>
        {value && (
          <Button
            type='button'
            variant='outline'
            size='icon'
            onClick={() => onChange('')}
            className='size-8 shrink-0 rounded-full bg-background text-muted-foreground hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
            title='حذف الصورة'
          >
            <Trash2 className='size-3.5' />
          </Button>
        )}
      </div>
    </div>
  );
}

interface EditDocumentsTabProps {
  visible: boolean;
  isDriver: boolean;
  scanningDoc: boolean;
  nationalIdImage: string;
  drivingLicenseImage: string;
  onChangeNationalIdImage: (url: string) => void;
  onChangeDrivingLicenseImage: (url: string) => void;
  onPreview: (src: string, alt: string) => void;
}

export function EditDocumentsTab({
  visible,
  isDriver,
  scanningDoc,
  nationalIdImage,
  drivingLicenseImage,
  onChangeNationalIdImage,
  onChangeDrivingLicenseImage,
  onPreview
}: EditDocumentsTabProps) {
  return (
    <div className={cn(!visible && 'hidden')}>
      <section className={DASHBOARD_CARD}>
        <div className='mb-4 flex items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <div className='flex size-9 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
              <FileText className='size-4' strokeWidth={2.2} />
            </div>
            <h2 className='text-[15px] font-extrabold text-foreground'>المستندات والصور</h2>
          </div>
          <span className='text-xs font-medium text-muted-foreground'>
            رفع الهوية أو الرخصة يستخرج البيانات تلقائياً
          </span>
        </div>

        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <DocumentTile
            label='الهوية / الإقامة'
            hint={scanningDoc ? 'جارٍ القراءة...' : 'اضغط لرفع الهوية'}
            value={nationalIdImage}
            category='national_id'
            onChange={onChangeNationalIdImage}
            onPreview={onPreview}
          />

          {isDriver && (
            <DocumentTile
              label='رخصة القيادة'
              hint={scanningDoc ? 'جارٍ القراءة...' : 'اضغط لرفع الرخصة'}
              value={drivingLicenseImage}
              category='license'
              onChange={onChangeDrivingLicenseImage}
              onPreview={onPreview}
            />
          )}
        </div>
      </section>
    </div>
  );
}

export function EditDocumentLightbox({
  lightbox,
  onClose
}: {
  lightbox: { src: string; alt: string } | null;
  onClose: () => void;
}) {
  if (!lightbox) return null;
  return (
    <div
      onClick={onClose}
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs'
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className='relative max-h-[90vh] max-w-4xl overflow-hidden rounded-[22px] bg-card p-3'
      >
        <div className='mb-2 flex items-center justify-between gap-4 px-1'>
          <span className='text-sm font-bold text-foreground'>{lightbox.alt}</span>
          <button
            type='button'
            onClick={onClose}
            className='flex size-8 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80'
          >
            <X className='size-4' />
          </button>
        </div>
        <PreviewImage
          src={lightbox.src}
          alt={lightbox.alt}
          className='max-h-[78vh] w-auto rounded-xl object-contain'
        />
      </div>
    </div>
  );
}
