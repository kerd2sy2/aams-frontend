'use client';

import React, { useEffect, useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Download,
  ExternalLink,
  FileText,
  FileCode,
  FileQuestion,
  Volume2,
  Loader2
} from 'lucide-react';
import { DocumentDocxPreview } from './document-docx-preview';
import { DocumentImagePreview } from './document-image-preview';

interface DocumentContentPreviewProps {
  fileUrl: string;
  title: string;
  fileName?: string;
  onOpenLightbox?: () => void;
}

export function DocumentContentPreview({
  fileUrl,
  title,
  fileName,
  onOpenLightbox
}: DocumentContentPreviewProps) {
  const cleanExtUrl = fileUrl.split('?')[0].toLowerCase();

  const isDocx = /\.(docx|doc)$/i.test(cleanExtUrl);
  const isImage =
    fileUrl.startsWith('data:image/') ||
    /\.(jpg|jpeg|png|gif|webp|svg|bmp|jfif|avif)$/i.test(cleanExtUrl);
  const isPdf = fileUrl.startsWith('data:application/pdf') || /\.pdf$/i.test(cleanExtUrl);
  const isVideo =
    fileUrl.startsWith('data:video/') || /\.(mp4|mov|webm|avi|mkv|ogg)$/i.test(cleanExtUrl);
  const isAudio =
    fileUrl.startsWith('data:audio/') || /\.(mp3|wav|ogg|m4a|aac)$/i.test(cleanExtUrl);
  const isText = /\.(txt|csv|json|log|xml|md|sql)$/i.test(cleanExtUrl);

  const [imgError, setImgError] = useState(false);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textLoading, setTextLoading] = useState(false);

  // Load and Render Text Files
  useEffect(() => {
    if (!isText || !fileUrl) return;

    let isMounted = true;
    setTextLoading(true);

    fetch(fileUrl)
      .then((res) => res.text())
      .then((text) => {
        if (isMounted) {
          setTextContent(text);
        }
      })
      .catch(() => {
        if (isMounted) {
          setTextContent(null);
        }
      })
      .finally(() => {
        if (isMounted) {
          setTextLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isText, fileUrl]);

  // 1. DOCX (Word Document) Viewer
  if (isDocx) {
    return <DocumentDocxPreview fileUrl={fileUrl} title={title} fileName={fileName} />;
  }

  // 2. Image Viewer
  if (isImage && !imgError) {
    return (
      <DocumentImagePreview
        fileUrl={fileUrl}
        title={title}
        fileName={fileName}
        onOpenLightbox={onOpenLightbox}
        onError={() => setImgError(true)}
      />
    );
  }

  // 3. PDF Viewer
  if (isPdf) {
    return (
      <div className='bg-card flex h-[750px] w-full flex-col overflow-hidden rounded-xl border shadow-inner'>
        <div className='bg-muted/40 flex items-center justify-between gap-2 border-b p-3 text-xs'>
          <span className='flex items-center gap-1.5 font-semibold'>
            <FileText className='text-primary size-4' />
            مستند PDF تفاعلي
          </span>
          <div className='flex items-center gap-2'>
            <a
              href={fileUrl}
              target='_blank'
              rel='noopener noreferrer'
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'h-7 gap-1 text-xs'
              )}
            >
              <ExternalLink className='size-3.5' />
              عرض كامل
            </a>
            <a
              href={fileUrl}
              download={fileName || `${title}.pdf`}
              className={cn(
                buttonVariants({ variant: 'default', size: 'sm' }),
                'h-7 gap-1 text-xs font-bold shadow-xs'
              )}
            >
              <Download className='size-3.5' />
              تحميل PDF
            </a>
          </div>
        </div>
        <object
          data={`${fileUrl}#toolbar=1&navpanes=0`}
          type='application/pdf'
          className='min-h-[680px] w-full flex-1'
        >
          <iframe
            src={`${fileUrl}#toolbar=1&navpanes=0`}
            className='h-full min-h-[680px] w-full border-0'
            title={title}
          >
            <div className='space-y-3 p-12 text-center'>
              <p className='text-sm'>متصفحك لا يدعم معاينة الـ PDF المضمنة.</p>
              <a
                href={fileUrl}
                target='_blank'
                rel='noopener noreferrer'
                className={buttonVariants()}
              >
                فتح ملف الـ PDF مباشرة
              </a>
            </div>
          </iframe>
        </object>
      </div>
    );
  }

  // 4. Text / Code Viewer
  if (isText) {
    return (
      <div className='bg-card flex w-full flex-col overflow-hidden rounded-xl border'>
        <div className='bg-muted/40 flex items-center justify-between gap-2 border-b p-3 text-xs'>
          <span className='flex items-center gap-1.5 font-mono font-semibold'>
            <FileCode className='text-primary size-4' />
            {fileName || 'ملف نصي'}
          </span>
          <a
            href={fileUrl}
            download={fileName || `${title}.txt`}
            className={cn(buttonVariants({ variant: 'default', size: 'sm' }), 'h-7 gap-1 text-xs')}
          >
            <Download className='size-3.5' />
            تحميل
          </a>
        </div>
        <div className='bg-muted/15 max-h-[600px] overflow-y-auto p-6 font-mono text-xs leading-relaxed whitespace-pre-wrap select-text'>
          {textLoading ? (
            <div className='text-muted-foreground flex items-center gap-2'>
              <Loader2 className='size-4 animate-spin' />
              جارٍ قراءة الملف...
            </div>
          ) : textContent !== null ? (
            textContent
          ) : (
            <p className='text-muted-foreground'>لا يمكن عرض المحتوى النصي مباشرة.</p>
          )}
        </div>
      </div>
    );
  }

  // 5. Video Viewer
  if (isVideo) {
    return (
      <div className='mx-auto w-full max-w-3xl overflow-hidden rounded-xl border bg-black shadow-md'>
        <video controls className='max-h-[600px] w-full'>
          <source src={fileUrl} />
          متصفحك لا يدعم تشغيل هذا الفيديو.
        </video>
      </div>
    );
  }

  // 6. Audio Viewer
  if (isAudio) {
    return (
      <div className='bg-card mx-auto w-full max-w-md space-y-4 rounded-2xl border p-8 text-center shadow-xs'>
        <div className='bg-primary/10 text-primary mx-auto flex size-16 items-center justify-center rounded-full'>
          <Volume2 className='size-8' />
        </div>
        <h4 className='text-base font-bold'>{fileName || title}</h4>
        <audio controls className='w-full'>
          <source src={fileUrl} />
          متصفحك لا يدعم تشغيل الملفات الصوتية.
        </audio>
      </div>
    );
  }

  // 7. Generic Fallback
  return (
    <div className='bg-card mx-auto max-w-md space-y-4 rounded-2xl border p-12 text-center shadow-xs'>
      <div className='bg-primary/10 text-primary border-primary/20 mx-auto flex size-20 items-center justify-center rounded-2xl border'>
        <FileQuestion className='size-10' />
      </div>
      <div className='space-y-1'>
        <h4 className='text-foreground text-base font-bold'>{fileName || title}</h4>
        <p className='text-muted-foreground text-xs'>الملف متاح للتحميل والفتح المباشر على جهازك</p>
      </div>
      <div className='flex flex-wrap items-center justify-center gap-3 pt-2'>
        <a
          href={fileUrl}
          target='_blank'
          rel='noopener noreferrer'
          className={cn(buttonVariants({ variant: 'outline' }), 'gap-2')}
        >
          <ExternalLink className='size-4' />
          فتح في نافذة جديدة
        </a>
        <a
          href={fileUrl}
          download={fileName || title}
          className={cn(buttonVariants({ variant: 'default' }), 'gap-2 font-bold shadow-xs')}
        >
          <Download className='size-4' />
          تحميل الملف المرفق
        </a>
      </div>
    </div>
  );
}
