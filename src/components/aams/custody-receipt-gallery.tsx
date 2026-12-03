'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  Maximize2,
  Trash2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

export interface CustodyReceiptItem {
  id: string;
  src: string;
  title: string;
  subtitle?: string;
  amount: number;
  isPositive?: boolean;
  isDelete?: boolean;
  categoryLabel: string;
  categoryPillCls?: string;
  actionLabel?: string;
  actionPillCls?: string;
  metaText?: string;
  canDelete?: boolean;
  onDelete?: () => void;
}

export function resolveCustodyImageUrl(rawUrl?: string, useDirectBackend = false): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;

  const backendBase = (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'https://api.kerd2sy.com'
  ).replace(/\/+$/, '');

  const uploadsMatch = trimmed.match(/(?:\/api\/v1)?(\/uploads\/[^\s?#]+)/i);
  if (uploadsMatch && uploadsMatch[1]) {
    const cleanPath = uploadsMatch[1];
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }
  if (trimmed.startsWith('uploads/')) {
    const cleanPath = `/${trimmed}`;
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }
  return trimmed;
}

export function CustodyReceiptImage({
  src,
  alt,
  className
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [useDirectBackend, setUseDirectBackend] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setUseDirectBackend(false);
    setFailed(false);
    setLoaded(false);
  }, [src]);

  const resolved = resolveCustodyImageUrl(src, useDirectBackend);

  if (failed || !resolved) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-1.5 bg-muted/70 text-muted-foreground',
          className
        )}
      >
        <ImageIcon className='size-6 opacity-45' />
        <span className='text-[10px] font-semibold opacity-65'>تعذر تحميل الصورة</span>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-muted/50', className)}>
      {!loaded && (
        <div className='absolute inset-0 animate-pulse bg-muted' />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolved}
        alt={alt}
        loading='lazy'
        referrerPolicy='no-referrer'
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (!useDirectBackend) setUseDirectBackend(true);
          else setFailed(true);
        }}
        className={cn(
          'size-full object-cover transition-opacity duration-300',
          loaded ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  );
}

function formatMoney(n: number): string {
  const num = Number(n || 0);
  return Number.isInteger(num)
    ? num.toLocaleString('en-US')
    : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function CustodyReceiptGalleryGrid({
  items,
  onSelectIndex,
  emptyTitle = 'لا توجد فواتير مصوّرة',
  emptySubtitle = 'عند إرفاق صور الفواتير أو الإيصالات ستظهر هنا بمعاينة كبيرة وواضحة'
}: {
  items: CustodyReceiptItem[];
  onSelectIndex: (index: number) => void;
  emptyTitle?: string;
  emptySubtitle?: string;
}) {
  if (items.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-border/80 bg-muted/20 py-16 text-center'>
        <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/60'>
          <ImageIcon className='size-6' />
        </div>
        <p className='text-sm font-extrabold text-foreground'>{emptyTitle}</p>
        <p className='max-w-xs text-xs text-muted-foreground'>{emptySubtitle}</p>
      </div>
    );
  }

  return (
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'>
      <AnimatePresence initial={false}>
        {items.map((item, idx) => (
          <motion.article
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{
              duration: 0.28,
              delay: Math.min(idx * 0.03, 0.24),
              ease: [0.22, 1, 0.36, 1]
            }}
            className='group overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_2px_10px_-4px_rgba(20,20,22,0.06)] transition-all duration-200 hover:border-foreground/25 hover:shadow-[0_10px_28px_-10px_rgba(20,20,22,0.14)] dark:shadow-none'
          >
            {/* Large Clear 4:3 Receipt Photo */}
            <button
              type='button'
              onClick={() => onSelectIndex(idx)}
              className='relative block aspect-[4/3] w-full cursor-pointer overflow-hidden bg-muted text-right'
              title='اضغط لتكبير الفاتورة'
            >
              <CustodyReceiptImage
                src={item.src}
                alt={item.title}
                className='size-full transition-transform duration-300 ease-out group-hover:scale-[1.04]'
              />

              {/* Subtle Top & Bottom Gradient Scrims for Legibility */}
              <div className='pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/55 to-transparent' />
              <div className='pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/35 to-transparent' />

              {/* Top Overlay: Category Pill + Zoom Hint */}
              <div className='absolute inset-x-3 top-3 flex items-center justify-between gap-2'>
                <span className='inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#141416] shadow-xs backdrop-blur-xs'>
                  {item.categoryLabel}
                </span>
                <span className='flex size-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs transition-transform duration-200 group-hover:scale-110 group-hover:bg-[#e15200]'>
                  <Maximize2 className='size-3.5' />
                </span>
              </div>

              {/* Bottom Overlay: Bold Amount Badge */}
              <div className='absolute inset-x-3 bottom-3 flex items-end justify-between gap-2'>
                <div className='min-w-0'>
                  <span className='block truncate text-sm font-black text-white drop-shadow-xs'>
                    {item.title}
                  </span>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2.5 py-1 font-mono text-xs font-black tabular-nums shadow-xs backdrop-blur-xs',
                    item.isPositive
                      ? 'bg-emerald-500/95 text-white'
                      : item.isDelete
                        ? 'bg-neutral-700/90 text-white line-through'
                        : 'bg-[#e15200]/95 text-white'
                  )}
                >
                  {item.isPositive ? '+' : '-'}
                  {formatMoney(item.amount)} ر.س
                </span>
              </div>
            </button>

            {/* Clean Footer Meta */}
            <div className='flex items-center justify-between gap-2 px-3.5 py-3'>
              <div className='min-w-0 flex-1'>
                {item.actionLabel && (
                  <span
                    className={cn(
                      'mb-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold',
                      item.actionPillCls || 'bg-muted text-muted-foreground'
                    )}
                  >
                    {item.actionLabel}
                  </span>
                )}
                {item.metaText && (
                  <p className='truncate text-[11px] font-semibold text-muted-foreground'>
                    {item.metaText}
                  </p>
                )}
              </div>

              <div className='flex shrink-0 items-center gap-1'>
                <button
                  type='button'
                  onClick={() => onSelectIndex(idx)}
                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-muted px-3 text-[11px] font-bold text-foreground transition-colors hover:bg-[#212121] hover:text-white dark:hover:bg-[#f5f5f5] dark:hover:text-[#141416]'
                >
                  <ZoomIn className='size-3' />
                  <span>تكبير</span>
                </button>
                {item.canDelete && item.onDelete && (
                  <button
                    type='button'
                    onClick={item.onDelete}
                    title='حذف'
                    className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground/75 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                  >
                    <Trash2 className='size-3.5' />
                  </button>
                )}
              </div>
            </div>
          </motion.article>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function CustodyReceiptLightbox({
  items,
  activeIndex,
  onChangeIndex,
  onClose
}: {
  items: CustodyReceiptItem[];
  activeIndex: number | null;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}) {
  const [zoomed, setZoomed] = useState(false);
  const [useDirectBackend, setUseDirectBackend] = useState(false);

  const isOpen = activeIndex !== null && items[activeIndex] !== undefined;
  const activeItem = isOpen ? items[activeIndex] : null;
  const total = items.length;

  useEffect(() => {
    setZoomed(false);
    setUseDirectBackend(false);
  }, [activeIndex]);

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && total > 1) {
        // In RTL, ArrowLeft advances to next item
        onChangeIndex((activeIndex + 1) % total);
      } else if (e.key === 'ArrowRight' && total > 1) {
        onChangeIndex((activeIndex - 1 + total) % total);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, activeIndex, total, onChangeIndex, onClose]);

  const resolvedSrc = activeItem ? resolveCustodyImageUrl(activeItem.src, useDirectBackend) : '';
  const directOriginalUrl = activeItem ? resolveCustodyImageUrl(activeItem.src, true) : '';

  return (
    <AnimatePresence>
      {isOpen && activeItem && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className='fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/88 p-3 backdrop-blur-sm sm:p-6'
          dir='rtl'
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className='flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] border border-white/10 bg-[#141416] text-white shadow-2xl'
          >
            {/* Top Toolbar */}
            <div className='flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5'>
              <div className='flex min-w-0 items-center gap-2.5'>
                {total > 1 && (
                  <span className='shrink-0 rounded-full bg-[#e15200] px-2.5 py-0.5 font-mono text-xs font-black text-white'>
                    {activeIndex + 1} / {total}
                  </span>
                )}
                <div className='min-w-0'>
                  <p className='truncate text-sm font-extrabold text-white'>
                    {activeItem.title}
                    <span className='ms-2 font-mono text-[#ff9357]'>
                      {activeItem.isPositive ? '+' : '-'}
                      {formatMoney(activeItem.amount)} ر.س
                    </span>
                  </p>
                  {(activeItem.subtitle || activeItem.metaText) && (
                    <p className='truncate text-[11px] text-white/65'>
                      {activeItem.subtitle || activeItem.metaText}
                    </p>
                  )}
                </div>
              </div>

              <div className='flex shrink-0 items-center gap-1.5'>
                <button
                  type='button'
                  onClick={() => setZoomed((z) => !z)}
                  title={zoomed ? 'تصغير' : 'تكبير الصورة'}
                  className='inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-white/20'
                >
                  {zoomed ? <ZoomOut className='size-3.5' /> : <ZoomIn className='size-3.5' />}
                  <span className='hidden sm:inline'>{zoomed ? 'تصغير' : 'تكبير'}</span>
                </button>

                {directOriginalUrl && (
                  <a
                    href={directOriginalUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    title='فتح الصورة الأصلية في تبويب جديد'
                    className='inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-white/20'
                  >
                    <ExternalLink className='size-3.5' />
                    <span className='hidden sm:inline'>الأصلية</span>
                  </a>
                )}

                <button
                  type='button'
                  onClick={onClose}
                  title='إغلاق'
                  className='flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-rose-500'
                >
                  <X className='size-4' />
                </button>
              </div>
            </div>

            {/* Main Image Stage with Next/Prev Arrows */}
            <div className='relative flex min-h-[320px] flex-1 items-center justify-center overflow-auto bg-black/50 p-3 sm:p-5'>
              {total > 1 && (
                <>
                  <button
                    type='button'
                    onClick={() => onChangeIndex((activeIndex - 1 + total) % total)}
                    title='السابق'
                    className='absolute start-3 top-1/2 z-10 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-xs transition-all hover:scale-105 hover:bg-[#e15200]'
                  >
                    <ChevronRight className='size-5' />
                  </button>
                  <button
                    type='button'
                    onClick={() => onChangeIndex((activeIndex + 1) % total)}
                    title='التالي'
                    className='absolute end-3 top-1/2 z-10 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-xs transition-all hover:scale-105 hover:bg-[#e15200]'
                  >
                    <ChevronLeft className='size-5' />
                  </button>
                </>
              )}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={activeItem.id}
                src={resolvedSrc}
                alt={activeItem.title}
                referrerPolicy='no-referrer'
                onClick={() => setZoomed((z) => !z)}
                onError={() => {
                  if (!useDirectBackend) setUseDirectBackend(true);
                }}
                className={cn(
                  'rounded-xl object-contain transition-all duration-200',
                  zoomed
                    ? 'max-h-none w-[160%] max-w-none cursor-zoom-out'
                    : 'max-h-[66vh] max-w-full cursor-zoom-in'
                )}
              />
            </div>

            {/* Bottom Interactive Filmstrip (when multiple receipts exist) */}
            {total > 1 && (
              <div className='flex items-center gap-2 overflow-x-auto border-t border-white/10 bg-black/40 px-4 py-2.5'>
                {items.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type='button'
                      onClick={() => onChangeIndex(idx)}
                      className={cn(
                        'relative h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all',
                        isActive
                          ? 'scale-105 border-[#ff7a29] opacity-100'
                          : 'border-transparent opacity-55 hover:opacity-90'
                      )}
                    >
                      <CustodyReceiptImage
                        src={item.src}
                        alt={item.title}
                        className='size-full'
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
