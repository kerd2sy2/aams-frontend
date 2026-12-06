'use client';

import React, { useEffect, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { escapeHtml, extractPlainTextFromHtml, sanitizeDocxHtml } from '@/lib/aams/html-sanitizer';
import { Download, Printer, Loader2, AlertCircle, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

interface DocumentDocxPreviewProps {
  fileUrl: string;
  title: string;
  fileName?: string;
}

export function DocumentDocxPreview({ fileUrl, title, fileName }: DocumentDocxPreviewProps) {
  const [docxHtml, setDocxHtml] = useState<string | null>(null);
  const [docxLoading, setDocxLoading] = useState(false);
  const [docxError, setDocxError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!fileUrl) return;

    let isMounted = true;
    setDocxLoading(true);
    setDocxError(null);

    const loadDocx = async () => {
      try {
        const response = await fetch(fileUrl);
        if (!response.ok) {
          throw new Error(`تعذر جلب الملف من السيرفر (${response.status})`);
        }
        const arrayBuffer = await response.arrayBuffer();
        if (!isMounted) return;

        const mammoth = await import('mammoth');
        const result = await mammoth.convertToHtml({ arrayBuffer });

        if (isMounted) {
          if (result.value && result.value.trim().length > 0) {
            setDocxHtml(result.value);
          } else {
            setDocxError('المستند فارغ أو لم يتم العثور على نصوص قابلة للقراءة');
          }
        }
      } catch (err: any) {
        if (isMounted) {
          console.error('Mammoth conversion error:', err);
          setDocxError(err?.message || 'تعذر استخراج محتوى ملف Word');
        }
      } finally {
        if (isMounted) {
          setDocxLoading(false);
        }
      }
    };

    loadDocx();

    return () => {
      isMounted = false;
    };
  }, [fileUrl]);

  const handlePrintDocx = () => {
    if (!docxHtml) return;
    const safeTitle = escapeHtml(title);
    const safeDocxHtml = sanitizeDocxHtml(docxHtml);
    const html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
        <head>
          <meta charset="utf-8" />
          <title>${safeTitle}</title>
          <style>
            body {
              font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              padding: 40px;
              color: #111827;
              line-height: 1.6;
            }
            h1, h2, h3, h4 { color: #0f172a; margin-bottom: 0.5rem; }
            p { margin-bottom: 0.75rem; }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 1.5rem 0;
              font-size: 14px;
            }
            th, td {
              border: 1px solid #cbd5e1;
              padding: 8px 12px;
              text-align: right;
            }
            th { background-color: #f1f5f9; font-weight: bold; }
            tr:nth-child(even) { background-color: #f8fafc; }
          </style>
        </head>
        <body>
          <h2>${safeTitle}</h2>
          <hr style="margin: 1rem 0; border: 0; border-top: 1px solid #e2e8f0;" />
          <div class="docx-body">
            ${safeDocxHtml}
          </div>
          <script>window.addEventListener('load', function () { window.focus(); window.print(); });</script>
        </body>
      </html>
    `;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  };

  const handleCopyText = () => {
    if (!docxHtml) return;
    const text = extractPlainTextFromHtml(docxHtml);
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('تم نسخ محتوى المستند بالكامل');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className='bg-card flex w-full flex-col overflow-hidden rounded-xl border shadow-xs'>
      {/* DOCX Toolbar */}
      <div className='bg-muted/40 flex flex-wrap items-center justify-between gap-3 border-b p-3 text-xs'>
        <div className='flex items-center gap-2'>
          <span className='flex size-6 items-center justify-center rounded-md bg-blue-600 text-[11px] font-bold text-white shadow-2xs'>
            W
          </span>
          <span className='text-foreground font-bold'>مستند Word (DOCX) تفاعلي</span>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          {docxHtml && (
            <>
              <Button
                variant='outline'
                size='sm'
                onClick={handleCopyText}
                className='h-8 gap-1.5 text-xs font-semibold'
              >
                {copied ? (
                  <Check className='size-3.5 text-emerald-600' />
                ) : (
                  <Copy className='size-3.5' />
                )}
                {copied ? 'تم النسخ' : 'نسخ النص'}
              </Button>
              <Button
                variant='outline'
                size='sm'
                onClick={handlePrintDocx}
                className='h-8 gap-1.5 text-xs font-semibold'
              >
                <Printer className='size-3.5' />
                طباعة
              </Button>
            </>
          )}
          <a
            href={fileUrl}
            download={fileName || `${title}.docx`}
            className={cn(
              buttonVariants({ variant: 'default', size: 'sm' }),
              'h-8 gap-1.5 text-xs font-bold shadow-xs'
            )}
          >
            <Download className='size-3.5' />
            تحميل الملف
          </a>
        </div>
      </div>

      {/* DOCX Render Container */}
      <div className='flex max-h-[800px] min-h-[500px] justify-center overflow-y-auto bg-slate-100/60 p-4 sm:p-8 dark:bg-slate-950/60'>
        {docxLoading ? (
          <div className='flex flex-col items-center justify-center space-y-3 p-16'>
            <Loader2 className='text-primary size-9 animate-spin' />
            <p className='text-foreground text-sm font-semibold'>
              جارٍ معالجة واستخراج نصوص وجداول مستند Word...
            </p>
            <p className='text-muted-foreground text-xs'>يتم التنسيق التلقائي للقراءة المباشرة</p>
          </div>
        ) : docxError ? (
          <div className='bg-card my-auto flex max-w-md flex-col items-center justify-center space-y-4 rounded-2xl border p-12 text-center shadow-xs'>
            <AlertCircle className='size-10 text-rose-500' />
            <div className='space-y-1'>
              <h4 className='text-foreground text-base font-bold'>تعذر عرض مستند Word</h4>
              <p className='text-muted-foreground text-xs'>{docxError}</p>
            </div>
            <a
              href={fileUrl}
              download={fileName || `${title}.docx`}
              className={cn(buttonVariants({ variant: 'default' }), 'gap-2 font-bold')}
            >
              <Download className='size-4' />
              تحميل المستند للفتح المباشر
            </a>
          </div>
        ) : docxHtml ? (
          <div className='w-full max-w-4xl overflow-x-auto rounded-2xl border bg-white p-6 text-slate-900 shadow-md sm:p-10 dark:bg-slate-900 dark:text-slate-100'>
            <div
              className='prose prose-slate dark:prose-invert [&_strong]:text-primary max-w-none text-right font-sans leading-relaxed [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_p]:my-1.5 [&_strong]:font-bold [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:border [&_table]:border-slate-300 dark:[&_table]:border-slate-700 [&_td]:border [&_td]:border-slate-300 [&_td]:p-2.5 [&_td]:text-right dark:[&_td]:border-slate-700 [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-100 [&_th]:p-2.5 [&_th]:text-center [&_th]:font-bold dark:[&_th]:border-slate-700 dark:[&_th]:bg-slate-800 [&_tr:nth-child(even)]:bg-slate-50/60 dark:[&_tr:nth-child(even)]:bg-slate-800/40'
              dir='rtl'
              dangerouslySetInnerHTML={{ __html: sanitizeDocxHtml(docxHtml) }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
