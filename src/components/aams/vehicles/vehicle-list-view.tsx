'use client';

import { motion } from 'motion/react';
import { Bike, ChevronLeft, ChevronRight, LayoutGrid, Table2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { Employee, Vehicle } from '@/types/aams';
import { PAGE_SIZE, type StatusFilter, type VehicleKpiStats } from './types';
import { VehicleGridView } from './vehicle-grid-view';
import { VehicleTableView } from './vehicle-table-view';

interface VehicleListViewProps {
  isLoading: boolean;
  kpiStats: VehicleKpiStats;
  statusFilter: StatusFilter;
  onStatusFilterChange: (status: StatusFilter) => void;
  viewMode: 'table' | 'grid';
  onViewModeChange: (mode: 'table' | 'grid') => void;
  filteredCount: number;
  paginatedVehicles: Vehicle[];
  page: number;
  totalPages: number;
  onPageChange: React.Dispatch<React.SetStateAction<number>>;
  getBranchName: (bId?: string | null) => string;
  getAssignedEmployees: (plate: string) => Employee[];
  onOilChange: (vehicle: Vehicle) => void;
  onPreviewRegistration: (vehicle: Vehicle) => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
}

export function VehicleListView({
  isLoading,
  kpiStats,
  statusFilter,
  onStatusFilterChange,
  viewMode,
  onViewModeChange,
  filteredCount,
  paginatedVehicles,
  page,
  totalPages,
  onPageChange,
  getBranchName,
  getAssignedEmployees,
  onOilChange,
  onPreviewRegistration,
  onEdit,
  onDelete
}: VehicleListViewProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
      className={cn(CARD_SURFACE, 'flex flex-1 flex-col justify-between overflow-hidden')}
    >
      {/* Integrated Clean Card Toolbar */}
      <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5'>
        <div className='inline-flex flex-wrap items-center gap-0.5 rounded-full bg-muted p-1'>
          {(
            [
              { id: 'all', label: `الكل (${kpiStats.total})` },
              { id: 'IN_USE', label: `في الميدان (${kpiStats.inField})` },
              { id: 'AVAILABLE', label: `متاح (${kpiStats.available})` },
              { id: 'MAINTENANCE', label: `صيانة (${kpiStats.maintenance})` },
              { id: 'NEEDS_OIL', label: `زيت (${kpiStats.needsOil})` }
            ] as const
          ).map((opt) => {
            const active = statusFilter === opt.id;
            return (
              <button
                key={opt.id}
                type='button'
                onClick={() => onStatusFilterChange(opt.id)}
                className={cn(
                  'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                  active
                    ? 'text-white dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {active && (
                  <motion.span
                    layoutId='vehicles-status-pill'
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                  />
                )}
                <span className='relative z-10'>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
          <button
            type='button'
            onClick={() => onViewModeChange('table')}
            className={cn(
              'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
              viewMode === 'table'
                ? 'text-white dark:text-[#141416]'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {viewMode === 'table' && (
              <motion.span
                layoutId='vehicles-view-pill'
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
              />
            )}
            <Table2 className='relative z-10 size-3.5' />
            <span className='relative z-10'>جدول</span>
          </button>
          <button
            type='button'
            onClick={() => onViewModeChange('grid')}
            className={cn(
              'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
              viewMode === 'grid'
                ? 'text-white dark:text-[#141416]'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {viewMode === 'grid' && (
              <motion.span
                layoutId='vehicles-view-pill'
                transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
              />
            )}
            <LayoutGrid className='relative z-10 size-3.5' />
            <span className='relative z-10'>بطاقات</span>
          </button>
        </div>
      </div>

      {/* Body: Loading / Empty / Table / Grid */}
      {isLoading ? (
        <div className='space-y-3 p-5'>
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className='h-20 w-full rounded-2xl' />
          ))}
        </div>
      ) : filteredCount === 0 ? (
        <div className='flex flex-col items-center justify-center gap-2.5 px-5 py-16 text-center'>
          <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/50'>
            <Bike className='size-6' />
          </div>
          <p className='text-sm font-extrabold text-foreground'>لا توجد مركبات مطابقة</p>
          <p className='text-xs text-muted-foreground'>
            جرّب تغيير الفلتر أو البحث برقم لوحة أو مفتاح آخر
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <VehicleGridView
          vehicles={paginatedVehicles}
          getBranchName={getBranchName}
          getAssignedEmployees={getAssignedEmployees}
          onOilChange={onOilChange}
          onPreviewRegistration={onPreviewRegistration}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ) : (
        <VehicleTableView
          vehicles={paginatedVehicles}
          getBranchName={getBranchName}
          getAssignedEmployees={getAssignedEmployees}
          onOilChange={onOilChange}
          onPreviewRegistration={onPreviewRegistration}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}

      {/* Pagination Footer */}
      {filteredCount > PAGE_SIZE && (
        <div className='flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-5 py-3.5'>
          <p className='text-xs font-semibold text-muted-foreground'>
            عرض{' '}
            <span className='font-mono font-bold text-foreground'>
              {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredCount)}
            </span>{' '}
            من أصل <span className='font-mono font-bold text-foreground'>{filteredCount}</span>{' '}
            مركبة
          </p>
          <div className='flex items-center gap-1.5'>
            <button
              type='button'
              disabled={page <= 1}
              onClick={() => onPageChange((p) => Math.max(1, p - 1))}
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
              disabled={page >= totalPages}
              onClick={() => onPageChange((p) => Math.min(totalPages, p + 1))}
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
