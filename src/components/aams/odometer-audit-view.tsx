'use client';

import React from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, LayoutGrid, Table2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TableSkeleton } from '@/components/aams/skeletons';
import { cn } from '@/lib/utils';
import { useLocale } from '@/components/layout/locale-provider';
import { IconGauge, IconCheck, IconRefresh, IconEdit } from '@tabler/icons-react';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { useOdometerAudit } from '@/components/aams/odometer-audit/use-odometer-audit';
import {
  OdometerAuditCards,
  OdometerAuditCardsSkeleton
} from '@/components/aams/odometer-audit/odometer-audit-cards';
import { OdometerAuditTable } from '@/components/aams/odometer-audit/odometer-audit-table';
import { OdometerAuditDialogs } from '@/components/aams/odometer-audit/odometer-audit-dialogs';
import { OdometerReviewSheet } from '@/components/aams/odometer-audit/odometer-review-sheet';

export default function OdometerAuditView() {
  const { dir } = useLocale();
  const audit = useOdometerAudit();

  return (
    <div className='flex w-full flex-1 flex-col gap-5' dir='rtl'>
      {/* Clean Minimal Single-Row Header */}
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex flex-wrap items-center gap-3'>
          <div className='flex size-10 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
            <IconGauge className='size-5' stroke={2.2} />
          </div>
          <div>
            <h1 className='text-lg font-black tracking-tight text-foreground'>
              الموافقات وتدقيق العدادات
            </h1>
            <p className='text-xs font-medium text-muted-foreground'>
              مراجعة صور العدادات، مطابقة المسافات والطلبات، ومصادقة الشفتات المكتملة
            </p>
          </div>
        </div>

        {/* Sleek Controls: All-Days Badge on Pending OR Date Pill Switcher + Refresh */}
        <div className='flex flex-wrap items-center gap-2'>
          {audit.statusFilter === 'pending' ? (
            <span className='inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#e15200]/30 bg-[#e15200]/10 px-3.5 py-1 text-xs font-extrabold text-[#e15200] dark:text-[#ff8d4c]'>
              كل الأيام بانتظار المصادقة
            </span>
          ) : (
            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              {(
                [
                  { key: 'today', label: 'اليوم' },
                  { key: 'yesterday', label: 'أمس' },
                  { key: '7days', label: 'أسبوع' },
                  { key: 'month', label: 'شهر' }
                ] as const
              ).map((d) => {
                const active = audit.dateFilter === d.key;
                return (
                  <button
                    key={d.key}
                    type='button'
                    onClick={() => audit.setDateFilter(d.key)}
                    className={cn(
                      'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='audit-date-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                      />
                    )}
                    <span className='relative z-10'>{d.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <Button
            type='button'
            variant='outline'
            size='icon'
            onClick={() => void audit.refetch()}
            disabled={audit.isLoading}
            className='size-9 rounded-full bg-card'
            title='تحديث'
          >
            <IconRefresh className={cn('size-4', audit.isLoading && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {/* Unified Big Workspace Card: Integrated Toolbar + Cards / Table */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className={cn(CARD_SURFACE, 'flex flex-1 flex-col overflow-hidden')}
      >
        {/* Integrated Toolbar: Status Filter + Edited Toggle + View Mode Switcher */}
        <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5'>
          <div className='flex flex-wrap items-center gap-2'>
            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              {(
                [
                  { key: 'pending', label: `بانتظار المصادقة (${audit.stats.pending})` },
                  { key: 'reviewed', label: `مصادق عليه (${audit.stats.reviewed})` },
                  { key: 'all', label: `الكل (${audit.stats.total})` }
                ] as const
              ).map((opt) => {
                const active = audit.statusFilter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type='button'
                    onClick={() => audit.setStatusFilter(opt.key)}
                    className={cn(
                      'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='audit-status-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                      />
                    )}
                    <span className='relative z-10'>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type='button'
              onClick={() => audit.setEditedOnly((prev) => !prev)}
              className={cn(
                'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                audit.editedOnly
                  ? 'border-[#e15200] bg-[#e15200] text-white'
                  : 'border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <IconEdit className='size-3.5' />
              <span>المعدّل فقط ({audit.stats.edited})</span>
            </button>
          </div>

          {/* View Mode Switcher: Cards vs Table */}
          <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
            <button
              type='button'
              onClick={() => audit.setViewMode('cards')}
              className={cn(
                'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                audit.viewMode === 'cards'
                  ? 'text-white dark:text-[#141416]'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {audit.viewMode === 'cards' && (
                <motion.span
                  layoutId='audit-view-pill'
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                />
              )}
              <LayoutGrid className='relative z-10 size-3.5' />
              <span className='relative z-10'>بطاقات</span>
            </button>

            <button
              type='button'
              onClick={() => audit.setViewMode('table')}
              className={cn(
                'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                audit.viewMode === 'table'
                  ? 'text-white dark:text-[#141416]'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {audit.viewMode === 'table' && (
                <motion.span
                  layoutId='audit-view-pill'
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                />
              )}
              <Table2 className='relative z-10 size-3.5' />
              <span className='relative z-10'>جدول</span>
            </button>
          </div>
        </div>

        {/* Body: Loading / Empty State / Cards Grid / Table */}
        {audit.isLoading ? (
          audit.viewMode === 'table' ? (
            <div className='p-5'>
              <TableSkeleton rows={6} />
            </div>
          ) : (
            <OdometerAuditCardsSkeleton />
          )
        ) : audit.filteredSessions.length === 0 ? (
          <div className='flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center'>
            <div className='flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
              <IconCheck className='size-7' stroke={2.2} />
            </div>
            <div className='space-y-1'>
              <p className='text-base font-extrabold text-foreground'>
                {audit.statusFilter === 'pending' && !audit.editedOnly && !audit.search.trim()
                  ? 'لا توجد موافقات معلّقة حالياً'
                  : 'لا توجد شفتات مطابقة للفلتر الحالي'}
              </p>
              <p className='text-xs font-medium text-muted-foreground'>
                {audit.statusFilter === 'pending' && !audit.editedOnly && !audit.search.trim()
                  ? 'جميع شفتات المناديب المكتملة تمت مراجعتها والمصادقة عليها'
                  : 'جرّب تغيير الفترة الزمنية أو عرض كل الحالات لعرض الشفتات السابقة'}
              </p>
            </div>
            <div className='mt-1 flex flex-wrap items-center justify-center gap-2'>
              {audit.statusFilter === 'pending' && !audit.editedOnly && !audit.search.trim() && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => audit.setStatusFilter('all')}
                  className='h-9 rounded-full px-4 text-xs font-bold'
                >
                  عرض الشفتات المصادق عليها والسابقة
                </Button>
              )}
              {(audit.statusFilter !== 'all' || audit.editedOnly || audit.dateFilter !== 'month') &&
                !(
                  audit.statusFilter === 'pending' &&
                  !audit.editedOnly &&
                  !audit.search.trim()
                ) && (
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => {
                      audit.setStatusFilter('all');
                      audit.setEditedOnly(false);
                      audit.setDateFilter('month');
                    }}
                    className='h-9 rounded-full px-4 text-xs font-bold'
                  >
                    عرض شفتات الشهر
                  </Button>
                )}
            </div>
          </div>
        ) : audit.viewMode === 'cards' ? (
          <OdometerAuditCards
            sessions={audit.paginatedSessions}
            approvingId={audit.approvingId}
            onPreviewImage={audit.setPreviewImage}
            onCompare={audit.setComparisonSession}
            onOpenReview={audit.handleOpenReview}
            onQuickApprove={audit.handleQuickApprove}
          />
        ) : (
          <OdometerAuditTable
            sessions={audit.paginatedSessions}
            approvingId={audit.approvingId}
            onPreviewImage={audit.setPreviewImage}
            onCompare={audit.setComparisonSession}
            onOpenReview={audit.handleOpenReview}
            onQuickApprove={audit.handleQuickApprove}
          />
        )}

        {/* Pagination Footer Bar */}
        {!audit.isLoading && audit.totalFiltered > 0 && (
          <div className='mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-5 py-3 text-xs font-bold text-muted-foreground'>
            <span className='tabular-nums'>
              عرض {(audit.safePage - 1) * audit.pageSize + 1}–
              {Math.min(audit.safePage * audit.pageSize, audit.totalFiltered)} من أصل{' '}
              <strong className='text-foreground'>{audit.totalFiltered}</strong>
            </span>

            {audit.totalPages > 1 && (
              <div className='flex items-center gap-1.5'>
                <button
                  type='button'
                  disabled={audit.safePage <= 1}
                  onClick={() => audit.setCurrentPage((p) => Math.max(1, p - 1))}
                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
                >
                  <ChevronRight className='size-3.5' />
                  <span>السابق</span>
                </button>

                <span className='px-2.5 font-mono text-xs font-extrabold text-foreground'>
                  {audit.safePage} / {audit.totalPages}
                </span>

                <button
                  type='button'
                  disabled={audit.safePage >= audit.totalPages}
                  onClick={() => audit.setCurrentPage((p) => Math.min(audit.totalPages, p + 1))}
                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
                >
                  <span>التالي</span>
                  <ChevronLeft className='size-3.5' />
                </button>
              </div>
            )}
          </div>
        )}
      </motion.section>

      <OdometerAuditDialogs
        previewImage={audit.previewImage}
        onClosePreview={() => audit.setPreviewImage(null)}
        comparisonSession={audit.comparisonSession}
        onCloseComparison={() => audit.setComparisonSession(null)}
        approvingId={audit.approvingId}
        onOpenReview={audit.handleOpenReview}
        onQuickApprove={audit.handleQuickApprove}
      />

      <OdometerReviewSheet
        dir={dir}
        session={audit.reviewModalSession}
        onClose={() => audit.setReviewModalSession(null)}
        reviewNotes={audit.reviewNotes}
        setReviewNotes={audit.setReviewNotes}
        editOrdersCount={audit.editOrdersCount}
        setEditOrdersCount={audit.setEditOrdersCount}
        editStartKM={audit.editStartKM}
        setEditStartKM={audit.setEditStartKM}
        editEndKM={audit.editEndKM}
        setEditEndKM={audit.setEditEndKM}
        editFuelCost={audit.editFuelCost}
        setEditFuelCost={audit.setEditFuelCost}
        isPending={audit.reviewMutation.isPending}
        onSaveEdits={audit.handleSaveEditsOnly}
        onPreviewImage={audit.setPreviewImage}
      />
    </div>
  );
}
