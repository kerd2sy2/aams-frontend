'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  History,
  LayoutGrid,
  Maximize2,
  Table2,
  Tag,
  Trash2
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  CustodyReceiptGalleryGrid,
  CustodyReceiptImage,
  type CustodyReceiptItem
} from '@/components/aams/custody-receipt-gallery';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';
import type { CustodyLog } from '@/types/aams';
import { CATEGORY_NAMES, PAGE_SIZE, getActionMeta, money } from './custody-logs-constants';

interface CustodyLogsTableProps {
  actionType: string;
  onActionTypeChange: (val: string) => void;
  category: string;
  onCategoryChange: (val: string) => void;
  viewMode: 'table' | 'gallery';
  onViewModeChange: (mode: 'table' | 'gallery') => void;
  isLoading: boolean;
  isFetching: boolean;
  isPlaceholderData: boolean;
  isDeleting: boolean;
  filteredLogs: CustodyLog[];
  galleryItems: CustodyReceiptItem[];
  selectedDate: string;
  onResetFilters: () => void;
  onOpenReceiptById: (logId: string) => void;
  onSelectLightboxIndex: (idx: number) => void;
  onRequestDelete: (log: CustodyLog) => void;
  page: number;
  totalPages: number;
  totalRecords: number;
  onPageChange: (nextPage: number) => void;
}

const ACTION_FILTER_OPTIONS = [
  { value: '', label: 'الكل' },
  { value: 'ADD_CUSTODY', label: 'عهدة' },
  { value: 'ADD_EXPENSE', label: 'مصاريف' },
  { value: 'DELETE_EXPENSE', label: 'محذوف' }
] as const;

export function CustodyLogsTable({
  actionType,
  onActionTypeChange,
  category,
  onCategoryChange,
  viewMode,
  onViewModeChange,
  isLoading,
  isFetching,
  isPlaceholderData,
  isDeleting,
  filteredLogs,
  galleryItems,
  selectedDate,
  onResetFilters,
  onOpenReceiptById,
  onSelectLightboxIndex,
  onRequestDelete,
  page,
  totalPages,
  totalRecords,
  onPageChange
}: CustodyLogsTableProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
      className={cn(CARD_SURFACE, 'flex flex-1 flex-col justify-between overflow-hidden')}
    >
      {/* Single Clean Integrated Card Toolbar */}
      <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5'>
        <div className='flex flex-wrap items-center gap-2'>
          {/* Action Filter Segmented Pill */}
          <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
            {ACTION_FILTER_OPTIONS.map((opt) => {
              const active = actionType === opt.value;
              return (
                <button
                  key={opt.value || 'all'}
                  type='button'
                  onClick={() => onActionTypeChange(opt.value)}
                  className={cn(
                    'relative min-h-7 cursor-pointer rounded-full px-3.5 py-0.5 text-xs font-bold transition-colors',
                    active
                      ? 'text-white dark:text-[#141416]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId='logs-action-pill'
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                    />
                  )}
                  <span className='relative z-10'>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Category Filter Dropdown */}
          <div className='relative inline-flex items-center'>
            <Tag className='pointer-events-none absolute start-3 size-3.5 text-muted-foreground' />
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              aria-label='تصفية حسب التصنيف'
              className={cn(
                'h-9 cursor-pointer appearance-none rounded-full border ps-8 pe-8 text-xs font-bold transition-colors outline-none',
                category
                  ? 'border-[#e15200] bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                  : 'border-border bg-muted/60 text-foreground hover:bg-muted'
              )}
            >
              <option value=''>كل التصنيفات</option>
              {Object.entries(CATEGORY_NAMES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown className='pointer-events-none absolute end-2.5 size-3.5 text-muted-foreground' />
          </div>
        </div>

        {/* View Mode Toggle: Table vs Receipts Gallery */}
        <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
          <button
            type='button'
            onClick={() => onViewModeChange('table')}
            className={cn(
              'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-0.5 text-xs font-bold transition-colors',
              viewMode === 'table'
                ? 'text-white dark:text-[#141416]'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {viewMode === 'table' && (
              <motion.span
                layoutId='logs-view-pill'
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
              />
            )}
            <Table2 className='relative z-10 size-3.5' />
            <span className='relative z-10'>الجدول</span>
          </button>
          <button
            type='button'
            onClick={() => onViewModeChange('gallery')}
            className={cn(
              'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-0.5 text-xs font-bold transition-colors',
              viewMode === 'gallery'
                ? 'text-white dark:text-[#141416]'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {viewMode === 'gallery' && (
              <motion.span
                layoutId='logs-view-pill'
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
              />
            )}
            <LayoutGrid className='relative z-10 size-3.5' />
            <span className='relative z-10'>معرض الفواتير ({galleryItems.length})</span>
          </button>
        </div>
      </div>

      {/* Card Body */}
      {isLoading ? (
        <div className='space-y-3 p-5'>
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className='h-16 w-full rounded-xl' />
          ))}
        </div>
      ) : viewMode === 'gallery' ? (
        <div className='p-5'>
          <CustodyReceiptGalleryGrid
            items={galleryItems}
            onSelectIndex={onSelectLightboxIndex}
            emptyTitle='لا توجد فواتير مصوّرة في هذه الفترة'
            emptySubtitle='جرّب اختيار يوم آخر أو الضغط على «الكل» لمشاهدة جميع الفواتير'
          />
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className='flex flex-col items-center justify-center gap-3 px-5 py-16 text-center'>
          <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/50'>
            <History className='size-6' />
          </div>
          <div>
            <p className='text-sm font-extrabold text-foreground'>لا توجد حركات مطابقة</p>
            <p className='mt-0.5 text-xs text-muted-foreground'>
              جرّب اختيار يوم آخر أو عرض كل الأيام
            </p>
          </div>
          {selectedDate !== '' && (
            <button
              type='button'
              onClick={onResetFilters}
              className='h-9 cursor-pointer rounded-full bg-[#212121] px-4 text-xs font-bold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'
            >
              عرض جميع الأيام
            </button>
          )}
        </div>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full border-collapse text-right'>
            <thead>
              <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
                <th className='w-32 px-5 py-3'>الفاتورة</th>
                <th className='px-4 py-3'>التفاصيل</th>
                <th className='px-4 py-3'>النوع والتصنيف</th>
                <th className='px-4 py-3'>المسؤول والوقت</th>
                <th className='px-4 py-3 text-left'>المبلغ</th>
                <th className='w-14 px-4 py-3 text-center'>حذف</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-border/50 text-sm'>
              {filteredLogs.map((log) => {
                const meta = getActionMeta(log.action_type);
                const catLabel = CATEGORY_NAMES[log.category] || log.category || '—';
                const hasImg = Boolean(log.image_url?.trim());
                const datePart = log.created_at
                  ? formatRiyadh(new Date(log.created_at), 'yyyy-MM-dd')
                  : log.date;
                const timePart = log.created_at
                  ? formatRiyadh(new Date(log.created_at), 'HH:mm')
                  : '';
                const mainTitle =
                  log.recipient_name && log.recipient_name !== '—'
                    ? log.recipient_name
                    : log.description || catLabel;

                return (
                  <tr key={log.id} className='transition-colors hover:bg-muted/30'>
                    <td className='px-5 py-3'>
                      {hasImg ? (
                        <button
                          type='button'
                          onClick={() => onOpenReceiptById(log.id)}
                          className='group relative block h-14 w-24 cursor-pointer overflow-hidden rounded-xl border border-border bg-muted transition-all hover:border-[#e15200]'
                          title='اضغط لتكبير الفاتورة'
                        >
                          <CustodyReceiptImage
                            src={log.image_url!}
                            alt={mainTitle}
                            className='size-full transition-transform duration-200 group-hover:scale-105'
                          />
                          <span className='absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100'>
                            <Maximize2 className='size-4' />
                          </span>
                        </button>
                      ) : (
                        <div className='flex h-14 w-24 items-center justify-center rounded-xl border border-dashed border-border/70 bg-muted/30 text-muted-foreground/50'>
                          {meta.isPositive ? (
                            <ArrowDownLeft className='size-4' />
                          ) : (
                            <ArrowUpRight className='size-4' />
                          )}
                        </div>
                      )}
                    </td>

                    <td className='max-w-[260px] px-4 py-3'>
                      <p className='truncate text-sm font-extrabold text-foreground'>{mainTitle}</p>
                      {log.description && log.description !== mainTitle && (
                        <p className='mt-0.5 truncate text-xs text-muted-foreground'>
                          {log.description}
                        </p>
                      )}
                    </td>

                    <td className='px-4 py-3 whitespace-nowrap'>
                      <div className='flex flex-col items-start gap-1'>
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                            meta.pillCls
                          )}
                        >
                          {meta.label}
                        </span>
                        <span className='text-xs font-semibold text-muted-foreground'>
                          {catLabel}
                        </span>
                      </div>
                    </td>

                    <td className='px-4 py-3 whitespace-nowrap'>
                      <p className='text-xs font-bold text-foreground'>
                        {log.admin_name || log.admin_username || 'النظام'}
                        {log.branch_name || log.branch?.name
                          ? ` · ${log.branch_name || log.branch?.name}`
                          : ''}
                      </p>
                      <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                        {datePart}
                        {timePart ? ` · ${timePart}` : ''}
                      </p>
                    </td>

                    <td className='px-4 py-3 text-left whitespace-nowrap'>
                      <span
                        className={cn(
                          'font-mono text-sm font-black tabular-nums',
                          log.action_type === 'ADD_CUSTODY'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : meta.isDelete
                              ? 'text-muted-foreground line-through'
                              : 'text-rose-600 dark:text-rose-400'
                        )}
                      >
                        {log.action_type === 'ADD_CUSTODY' ? '+' : '-'}
                        {money(log.amount)}
                      </span>
                      <span className='ms-1 text-[11px] font-semibold text-muted-foreground'>
                        ر.س
                      </span>
                    </td>

                    <td className='px-4 py-3 text-center'>
                      {!meta.isDelete ? (
                        <button
                          type='button'
                          disabled={isDeleting}
                          onClick={() => onRequestDelete(log)}
                          title={
                            log.action_type === 'ADD_CUSTODY'
                              ? 'إلغاء العهدة المضافة'
                              : 'حذف الحركة'
                          }
                          className='inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                        >
                          <Trash2 className='size-4' />
                        </button>
                      ) : (
                        <span className='text-xs text-muted-foreground/40'>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Server-Side Pagination Footer */}
      {totalRecords > PAGE_SIZE && (
        <div className='flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-5 py-3.5'>
          <p className='text-xs font-semibold text-muted-foreground'>
            عرض{' '}
            <span className='font-mono font-bold text-foreground'>
              {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalRecords)}
            </span>{' '}
            من أصل <span className='font-mono font-bold text-foreground'>{totalRecords}</span> حركة
            {isPlaceholderData && ' · جاري التحميل...'}
          </p>

          <div className='flex items-center gap-1.5'>
            <button
              type='button'
              disabled={page <= 1 || isFetching}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
            >
              <ChevronRight className='size-3.5' />
              <span>السابق</span>
            </button>

            <span className='px-2.5 font-mono text-xs font-extrabold text-foreground'>
              {page} / {totalPages}
            </span>

            <button
              type='button'
              disabled={page >= totalPages || isFetching}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
            >
              <span>التالي</span>
              <ChevronLeft className='size-3.5' />
            </button>
          </div>
        </div>
      )}
    </motion.section>
  );
}
