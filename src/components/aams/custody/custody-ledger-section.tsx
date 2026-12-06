'use client';

import { AnimatePresence, motion } from 'motion/react';
import {
  CustodyReceiptGalleryGrid,
  CustodyReceiptImage,
  type CustodyReceiptItem
} from '@/components/aams/custody-receipt-gallery';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { CustodyExpense } from '@/types/aams';
import {
  ClipboardList,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Maximize2,
  Receipt,
  Trash2
} from 'lucide-react';
import {
  getCategoryMeta,
  money,
  type CategoryBreakdownItem,
  type CategoryKey
} from './custody-constants';

interface CustodyLedgerSectionProps {
  activeExpenses: CustodyExpense[];
  filteredExpenses: CustodyExpense[];
  galleryItems: CustodyReceiptItem[];
  categoryBreakdown: CategoryBreakdownItem[];
  imagesCount: number;
  viewMode: 'list' | 'gallery';
  onViewModeChange: (mode: 'list' | 'gallery') => void;
  onlyWithImages: boolean;
  onToggleOnlyWithImages: () => void;
  categoryFilter: 'ALL' | CategoryKey;
  onCategoryFilterChange: (cat: 'ALL' | CategoryKey) => void;
  onOpenReceiptById: (id: string) => void;
  onSelectGalleryIndex: (idx: number) => void;
  onDeleteExpense: (id: string) => void;
  isDeletingExpense: boolean;
}

export function CustodyLedgerSection({
  activeExpenses,
  filteredExpenses,
  galleryItems,
  categoryBreakdown,
  imagesCount,
  viewMode,
  onViewModeChange,
  onlyWithImages,
  onToggleOnlyWithImages,
  categoryFilter,
  onCategoryFilterChange,
  onOpenReceiptById,
  onSelectGalleryIndex,
  onDeleteExpense,
  isDeletingExpense
}: CustodyLedgerSectionProps) {
  return (
    <div className='grid flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-12'>
      {/* Main Column (8 cols): Expenses List with Receipt Thumbnails */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className={cn(CARD_SURFACE, 'flex flex-col p-5 lg:col-span-8')}
      >
        <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Receipt className='size-4' strokeWidth={2.2} />
            </div>
            <div>
              <h2 className='text-[15px] font-extrabold text-foreground'>
                المصاريف والإيصالات ({filteredExpenses.length})
              </h2>
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              <button
                type='button'
                onClick={() => onViewModeChange('list')}
                className={cn(
                  'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                  viewMode === 'list'
                    ? 'text-white dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {viewMode === 'list' && (
                  <motion.span
                    layoutId='custody-view-mode-pill'
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                  />
                )}
                <List className='relative z-10 size-3.5' />
                <span className='relative z-10'>قائمة</span>
              </button>
              <button
                type='button'
                onClick={() => onViewModeChange('gallery')}
                className={cn(
                  'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                  viewMode === 'gallery'
                    ? 'text-white dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {viewMode === 'gallery' && (
                  <motion.span
                    layoutId='custody-view-mode-pill'
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                  />
                )}
                <LayoutGrid className='relative z-10 size-3.5' />
                <span className='relative z-10'>
                  معرض الفواتير{imagesCount > 0 ? ` (${imagesCount})` : ''}
                </span>
              </button>
            </div>

            {viewMode === 'list' && imagesCount > 0 && (
              <button
                type='button'
                onClick={onToggleOnlyWithImages}
                className={cn(
                  'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                  onlyWithImages
                    ? 'bg-[#e15200] text-white'
                    : 'bg-[#ffe2ce]/70 text-[#c94700] hover:bg-[#ffe2ce] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'
                )}
              >
                <ImageIcon className='size-3.5' />
                <span>بصور فقط ({imagesCount})</span>
              </button>
            )}
          </div>
        </div>

        {activeExpenses.length > 0 && (
          <div className='mb-4 flex flex-wrap items-center gap-1.5'>
            <button
              type='button'
              onClick={() => onCategoryFilterChange('ALL')}
              className={cn(
                'h-8 cursor-pointer rounded-full px-3 text-xs font-bold transition-colors',
                categoryFilter === 'ALL'
                  ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              الكل ({activeExpenses.length})
            </button>
            {categoryBreakdown.map((cat) => {
              const active = categoryFilter === cat.key;
              return (
                <button
                  key={cat.key}
                  type='button'
                  onClick={() => onCategoryFilterChange(active ? 'ALL' : cat.key)}
                  className={cn(
                    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                    active
                      ? 'bg-[#212121] text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
                      : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span>{cat.label}</span>
                  <span className='font-mono opacity-75'>{cat.count}</span>
                </button>
              );
            })}
          </div>
        )}

        {viewMode === 'gallery' ? (
          <CustodyReceiptGalleryGrid
            items={galleryItems}
            onSelectIndex={onSelectGalleryIndex}
            emptyTitle='لا توجد فواتير مصوّرة في هذا اليوم'
            emptySubtitle='عند إرفاق صور الفواتير للمصاريف ستظهر هنا في معرض واضح وقابل للتكبير'
          />
        ) : filteredExpenses.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/80 bg-muted/20 py-14 text-center'>
            <Receipt className='size-7 text-muted-foreground/40' />
            <p className='text-xs font-bold text-muted-foreground'>
              {activeExpenses.length === 0
                ? 'لا توجد مصاريف مسجلة في هذا اليوم'
                : 'لا توجد مصاريف مطابقة للفلتر'}
            </p>
          </div>
        ) : (
          <div className='divide-y divide-border/50'>
            <AnimatePresence initial={false}>
              {filteredExpenses.map((e: CustodyExpense, idx: number) => {
                const cat = getCategoryMeta(e.category);
                const CatIcon = cat.icon;
                const hasImg = Boolean(e.image_url?.trim());
                const timeStr = e.created_at ? formatRiyadh(new Date(e.created_at), 'HH:mm') : '';

                return (
                  <motion.div
                    key={e.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: Math.min(idx * 0.03, 0.24),
                      ease: [0.22, 1, 0.36, 1]
                    }}
                    className='flex items-center justify-between gap-3 py-3.5'
                  >
                    <div className='flex min-w-0 items-center gap-3.5'>
                      {hasImg ? (
                        <button
                          type='button'
                          onClick={() => onOpenReceiptById(e.id)}
                          className='group relative h-20 w-28 shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-border/80 bg-muted shadow-xs transition-all hover:border-[#e15200]/60 hover:shadow-md'
                          title='اضغط لعرض وتكبير الفاتورة'
                        >
                          <CustodyReceiptImage
                            src={e.image_url!}
                            alt={e.recipient_name || cat.label}
                            className='size-full transition-transform duration-300 group-hover:scale-105'
                          />
                          <span className='absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100'>
                            <span className='inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold backdrop-blur-xs'>
                              <Maximize2 className='size-3' />
                              معاينة
                            </span>
                          </span>
                        </button>
                      ) : (
                        <div
                          className={cn(
                            'flex size-12 shrink-0 items-center justify-center rounded-2xl text-[#212121] dark:text-[#f5f5f5]',
                            cat.pastelBg
                          )}
                        >
                          <CatIcon className='size-5' strokeWidth={2.2} />
                        </div>
                      )}

                      <div className='min-w-0'>
                        <div className='flex flex-wrap items-center gap-1.5'>
                          <span className='truncate text-sm font-extrabold text-foreground'>
                            {e.recipient_name && e.recipient_name !== '—'
                              ? e.recipient_name
                              : cat.label}
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-bold',
                              cat.pillCls
                            )}
                          >
                            {cat.label}
                          </span>
                          {hasImg && (
                            <button
                              type='button'
                              onClick={() => onOpenReceiptById(e.id)}
                              className='inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#ffe2ce]/80 px-2 py-0.5 text-[10px] font-bold text-[#c94700] transition-colors hover:bg-[#e15200] hover:text-white dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'
                            >
                              <ImageIcon className='size-2.5' />
                              عرض الفاتورة
                            </button>
                          )}
                        </div>

                        <p className='mt-1 truncate text-[11px] font-medium text-muted-foreground'>
                          {e.created_by_name ? e.created_by_name : 'مسجل'}
                          {timeStr ? ` · ${timeStr}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className='flex shrink-0 items-center gap-2.5'>
                      <div className='text-left'>
                        <span className='block font-mono text-sm font-black tabular-nums text-rose-600 dark:text-rose-400'>
                          -{money(e.amount)}
                        </span>
                        <span className='block text-[10px] font-semibold text-muted-foreground'>
                          ر.س
                        </span>
                      </div>

                      <button
                        type='button'
                        disabled={isDeletingExpense}
                        onClick={() => onDeleteExpense(e.id)}
                        title='حذف المصروف'
                        className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                      >
                        <Trash2 className='size-3.5' />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.section>

      {/* Side Column (4 cols): Animated Category Breakdown */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        className={cn(CARD_SURFACE, 'flex flex-col p-5 lg:col-span-4')}
      >
        <div className='mb-4 flex items-center gap-2.5'>
          <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
            <ClipboardList className='size-4' strokeWidth={2.2} />
          </div>
          <h2 className='text-[15px] font-extrabold text-foreground'>توزيع المصاريف</h2>
        </div>

        {categoryBreakdown.length === 0 ? (
          <p className='py-8 text-center text-xs font-semibold text-muted-foreground'>
            لا توجد مصاريف لعرض التوزيع
          </p>
        ) : (
          <div className='space-y-3.5'>
            {categoryBreakdown.map((cat) => {
              const CatIcon = cat.icon;
              const active = categoryFilter === cat.key;
              return (
                <button
                  key={cat.key}
                  type='button'
                  onClick={() => onCategoryFilterChange(active ? 'ALL' : cat.key)}
                  className={cn(
                    'w-full cursor-pointer rounded-2xl border p-3 text-right transition-colors',
                    active
                      ? 'border-foreground/40 bg-muted/60'
                      : 'border-border/70 bg-muted/25 hover:bg-muted/50'
                  )}
                >
                  <div className='mb-2 flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-2'>
                      <div
                        className={cn(
                          'flex size-7 items-center justify-center rounded-lg text-[#212121] dark:text-[#f5f5f5]',
                          cat.pastelBg
                        )}
                      >
                        <CatIcon className='size-3.5' strokeWidth={2.2} />
                      </div>
                      <span className='text-xs font-extrabold text-foreground'>{cat.label}</span>
                      <span className='font-mono text-[10px] font-bold text-muted-foreground'>
                        ({cat.count})
                      </span>
                    </div>
                    <span className='font-mono text-xs font-black tabular-nums text-foreground'>
                      {money(cat.total)} ر.س
                    </span>
                  </div>
                  <div className='h-1.5 w-full overflow-hidden rounded-full bg-background'>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(6, cat.pct)}%` }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className={cn('h-full rounded-full', cat.barColor)}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </motion.section>
    </div>
  );
}
