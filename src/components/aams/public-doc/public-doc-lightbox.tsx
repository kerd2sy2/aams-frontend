'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Image as ImageIcon } from 'lucide-react';

interface PublicDocLightboxProps {
  viewingImage: string | null;
  images?: string[];
  onSelectImage: (img: string | null) => void;
}

export function PublicDocLightbox({ viewingImage, images, onSelectImage }: PublicDocLightboxProps) {
  return (
    <Dialog open={!!viewingImage} onOpenChange={(open) => !open && onSelectImage(null)}>
      <DialogContent
        className='max-w-4xl max-h-[90vh] p-4 flex flex-col items-center justify-center bg-slate-950/95 text-white border-slate-800'
        dir='rtl'
      >
        <DialogHeader className='w-full flex flex-row items-center justify-between pb-2 border-b border-slate-800'>
          <DialogTitle className='text-sm font-bold text-white flex items-center gap-2'>
            <ImageIcon className='size-4 text-[#f97316]' />
            معاينة المرفقات بدقة فائقة
          </DialogTitle>
        </DialogHeader>
        {viewingImage && (
          <div className='relative max-h-[65vh] w-full flex items-center justify-center overflow-auto my-3'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={viewingImage}
              alt='مرفق عالي الدقة'
              className='max-h-[65vh] max-w-full object-contain rounded-xl shadow-2xl'
            />
          </div>
        )}
        {images && images.length > 1 && (
          <div className='flex items-center gap-2 mt-1 pt-2 border-t border-slate-800/80 overflow-x-auto max-w-full pb-1'>
            {images.map((img, i) => (
              <button
                key={i}
                type='button'
                onClick={() => onSelectImage(img)}
                className={cn(
                  'size-14 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer',
                  viewingImage === img
                    ? 'border-[#f97316] scale-105 shadow-md'
                    : 'border-transparent opacity-50 hover:opacity-100'
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt={`مصغرة ${i + 1}`} className='w-full h-full object-cover' />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
