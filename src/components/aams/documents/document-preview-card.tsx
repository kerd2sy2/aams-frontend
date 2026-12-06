'use client';

import { Icons } from '@/components/icons';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { DocumentContentPreview } from '@/components/aams/document-content-preview';
import { cn } from '@/lib/utils';
import type { EmployeeDocument } from '@/types/aams';
import {
  Download,
  ExternalLink,
  Eye,
  FileCode,
  Maximize2,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

interface DocumentPreviewCardProps {
  doc: EmployeeDocument;
  rawFileUrl: string;
  hasValidUrl: boolean;
  fullFileUrl: string;
  isImage: boolean;
  fileName: string;
  zoomLevel: number;
  rotation: number;
  copiedField: string | null;
  lightboxOpen: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotate: () => void;
  onResetView: () => void;
  onOpenLightbox: () => void;
  onCloseLightbox: () => void;
  onOpenEdit: () => void;
  onCopyUrl: () => void;
}

export function DocumentPreviewCard({
  doc,
  rawFileUrl,
  hasValidUrl,
  fullFileUrl,
  isImage,
  fileName,
  zoomLevel,
  rotation,
  copiedField,
  lightboxOpen,
  onZoomIn,
  onZoomOut,
  onRotate,
  onResetView,
  onOpenLightbox,
  onCloseLightbox,
  onOpenEdit,
  onCopyUrl
}: DocumentPreviewCardProps) {
  return (
    <>
      <div className='lg:col-span-8 space-y-6'>
        <Card className='overflow-hidden border shadow-xs'>
          <CardHeader className='pb-3 border-b bg-muted/25'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='flex items-center gap-2.5'>
                <div className='size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center'>
                  <Eye className='size-4' />
                </div>
                <div>
                  <CardTitle className='text-base font-bold'>معاينة الملف المرفق ومحتواه</CardTitle>
                  <CardDescription
                    className='text-xs truncate max-w-[280px] sm:max-w-md font-mono'
                    dir='ltr'
                  >
                    {fileName || 'لا يوجد ملف مرفق'}
                  </CardDescription>
                </div>
              </div>

              {hasValidUrl && (
                <div className='flex items-center gap-1 bg-background rounded-xl border p-1 shadow-2xs'>
                  {isImage && (
                    <>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='size-8'
                        onClick={onZoomIn}
                        title='تكبير'
                      >
                        <ZoomIn className='size-4' />
                      </Button>
                      <span className='text-xs font-mono px-1 select-none min-w-[45px] text-center font-bold'>
                        {Math.round(zoomLevel * 100)}%
                      </span>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='size-8'
                        onClick={onZoomOut}
                        title='تصغير'
                      >
                        <ZoomOut className='size-4' />
                      </Button>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='size-8'
                        onClick={onRotate}
                        title='تدوير 90 درجة'
                      >
                        <RotateCw className='size-4' />
                      </Button>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='size-8'
                        onClick={onResetView}
                        title='إعادة ضبط'
                      >
                        <RotateCcw className='size-4' />
                      </Button>
                      <Separator orientation='vertical' className='h-5' />
                    </>
                  )}

                  <Button
                    variant='ghost'
                    size='icon'
                    className='size-8'
                    onClick={onOpenLightbox}
                    title='ملء الشاشة'
                  >
                    <Maximize2 className='size-4' />
                  </Button>
                  <a
                    href={fullFileUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'size-8')}
                    title='فتح في تبويب خارجي'
                  >
                    <ExternalLink className='size-4' />
                  </a>
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className='p-0'>
            {hasValidUrl ? (
              <DocumentContentPreview
                fileUrl={fullFileUrl}
                title={doc.title}
                fileName={fileName}
                onOpenLightbox={onOpenLightbox}
              />
            ) : (
              <div className='p-16 text-center space-y-4'>
                <div className='size-16 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground'>
                  <Icons.upload className='size-8' />
                </div>
                <div className='space-y-1'>
                  <h4 className='text-base font-bold text-foreground'>لا يوجد ملف مرفق</h4>
                  <p className='text-xs text-muted-foreground'>
                    لم يتم إرفاق أو رفع ملف لهذه الوثيقة حتى الآن.
                  </p>
                </div>
                <Button onClick={onOpenEdit} variant='outline' className='gap-2 font-semibold'>
                  <Icons.upload className='size-4' />
                  إرفاق ورفع ملف الآن
                </Button>
              </div>
            )}
          </CardContent>

          {hasValidUrl && (
            <CardFooter className='bg-muted/15 border-t py-3 px-4 flex flex-wrap items-center justify-between text-xs text-muted-foreground'>
              <div className='flex items-center gap-2 min-w-0'>
                <Icons.link className='size-3.5 text-primary shrink-0' />
                <span className='font-mono truncate max-w-xs sm:max-w-md' dir='ltr'>
                  {rawFileUrl}
                </span>
              </div>
              <button
                onClick={onCopyUrl}
                className='text-primary hover:underline flex items-center gap-1 font-bold shrink-0'
              >
                <Icons.copy className='size-3' />
                {copiedField === 'رابط الملف' ? 'تم النسخ!' : 'نسخ الرابط المباشر'}
              </button>
            </CardFooter>
          )}
        </Card>

        {doc.notes && (
          <Card className='border shadow-xs'>
            <CardHeader className='pb-3 border-b bg-muted/20'>
              <CardTitle className='text-base font-bold flex items-center gap-2'>
                <FileCode className='size-4 text-primary' />
                نص ومحتوى الوثيقة / الملاحظات
              </CardTitle>
            </CardHeader>
            <CardContent className='pt-4'>
              <div className='p-4 rounded-xl bg-muted/30 border font-mono text-sm leading-relaxed whitespace-pre-wrap text-foreground select-text'>
                {doc.notes}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && hasValidUrl && (
        <div
          className='fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4'
          onClick={onCloseLightbox}
        >
          <div
            className='absolute top-4 right-4 flex items-center gap-2 z-10'
            onClick={(e) => e.stopPropagation()}
          >
            {isImage && (
              <>
                <Button variant='secondary' size='sm' onClick={onZoomIn}>
                  <ZoomIn className='size-4' />
                </Button>
                <Button variant='secondary' size='sm' onClick={onZoomOut}>
                  <ZoomOut className='size-4' />
                </Button>
                <Button variant='secondary' size='sm' onClick={onRotate}>
                  <RotateCw className='size-4' />
                </Button>
              </>
            )}
            <a
              href={fullFileUrl}
              download={fileName}
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              <Download className='size-4' />
            </a>
            <Button variant='destructive' size='sm' onClick={onCloseLightbox}>
              <Icons.close className='size-4' />
            </Button>
          </div>

          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fullFileUrl}
              alt={doc.title}
              style={{
                transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                transition: 'transform 0.2s ease-in-out'
              }}
              className='max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl'
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div
              className='w-[90vw] h-[85vh] bg-card rounded-2xl overflow-hidden shadow-2xl'
              onClick={(e) => e.stopPropagation()}
            >
              <iframe src={fullFileUrl} className='w-full h-full border-0' title={doc.title} />
            </div>
          )}
          <p className='text-white/80 text-sm mt-4 select-none'>
            {doc.title} — اضغط في أي مكان للإغلاق
          </p>
        </div>
      )}
    </>
  );
}
