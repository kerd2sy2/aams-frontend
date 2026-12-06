'use client';

import React, { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Download, Maximize2, ZoomIn, ZoomOut, RotateCw, RotateCcw } from 'lucide-react';

interface DocumentImagePreviewProps {
  fileUrl: string;
  title: string;
  fileName?: string;
  onOpenLightbox?: () => void;
  onError: () => void;
}

export function DocumentImagePreview({
  fileUrl,
  title,
  fileName,
  onOpenLightbox,
  onError
}: DocumentImagePreviewProps) {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);

  return (
    <div className='flex w-full flex-col items-center justify-center p-4'>
      {/* Image Controls */}
      <div className='mb-3 flex w-full items-center justify-between border-b pb-3'>
        <div className='bg-background flex items-center gap-1 rounded-xl border p-1 shadow-2xs'>
          <Button
            variant='ghost'
            size='icon'
            className='size-8'
            onClick={() => setZoomLevel((prev) => Math.min(prev + 0.25, 3))}
            title='تكبير'
          >
            <ZoomIn className='size-4' />
          </Button>
          <span className='min-w-[45px] px-1 text-center font-mono text-xs font-bold select-none'>
            {Math.round(zoomLevel * 100)}%
          </span>
          <Button
            variant='ghost'
            size='icon'
            className='size-8'
            onClick={() => setZoomLevel((prev) => Math.max(prev - 0.25, 0.5))}
            title='تصغير'
          >
            <ZoomOut className='size-4' />
          </Button>
          <Button
            variant='ghost'
            size='icon'
            className='size-8'
            onClick={() => setRotation((prev) => (prev + 90) % 360)}
            title='تدوير 90 درجة'
          >
            <RotateCw className='size-4' />
          </Button>
          <Button
            variant='ghost'
            size='icon'
            className='size-8'
            onClick={() => {
              setZoomLevel(1);
              setRotation(0);
            }}
            title='إعادة ضبط'
          >
            <RotateCcw className='size-4' />
          </Button>
        </div>

        <div className='flex items-center gap-2'>
          {onOpenLightbox && (
            <Button
              variant='outline'
              size='sm'
              onClick={onOpenLightbox}
              className='h-8 gap-1.5 text-xs font-semibold'
            >
              <Maximize2 className='size-3.5' />
              ملء الشاشة
            </Button>
          )}
          <a
            href={fileUrl}
            download={fileName || `${title}.png`}
            className={cn(
              buttonVariants({ variant: 'default', size: 'sm' }),
              'h-8 gap-1.5 text-xs font-bold shadow-xs'
            )}
          >
            <Download className='size-3.5' />
            تحميل
          </a>
        </div>
      </div>

      <div className='flex max-h-[750px] w-full items-center justify-center overflow-auto p-2'>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={fileUrl}
          alt={title}
          onError={onError}
          style={{
            transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
            transition: 'transform 0.2s ease-in-out'
          }}
          className='max-h-[700px] max-w-full cursor-zoom-in rounded-xl border bg-white object-contain shadow-md'
          onClick={onOpenLightbox}
        />
      </div>
    </div>
  );
}
