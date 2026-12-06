'use client';

import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { ar } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { WorkSessionDetail } from '@/types/aams';
import { getWorkingDuration } from './reports-utils';
import { Building2, CheckCircle2, Edit2, Trash2 } from 'lucide-react';

interface ReportsTableProps {
  rows: WorkSessionDetail[];
  page: number;
  totalPages: number;
  isReviewPending: boolean;
  onPageChange: (nextPage: number) => void;
  onReview: (sessionId: string) => void;
  onEdit: (session: WorkSessionDetail) => void;
  onDelete: (session: WorkSessionDetail) => void;
}

export function ReportsTable({
  rows,
  page,
  totalPages,
  isReviewPending,
  onPageChange,
  onReview,
  onEdit,
  onDelete
}: ReportsTableProps) {
  return (
    <>
      {/* Desktop Clean Table */}
      <div className='hidden flex-1 overflow-x-auto rounded-2xl border border-border/80 bg-card md:block'>
        <Table>
          <TableHeader>
            <TableRow className='bg-muted/40 hover:bg-muted/40'>
              <TableHead className='text-xs font-bold'>المندوب</TableHead>
              <TableHead className='text-xs font-bold'>الوقت والمدة</TableHead>
              <TableHead className='text-center text-xs font-bold'>العداد والمسافة</TableHead>
              <TableHead className='text-center text-xs font-bold'>الطلبات</TableHead>
              <TableHead className='text-center text-xs font-bold'>الوقود</TableHead>
              <TableHead className='text-center text-xs font-bold'>الحالة</TableHead>
              <TableHead className='text-end text-xs font-bold'>إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const isPending = !row.is_reviewed && row.status !== 'ACTIVE';
              return (
                <TableRow
                  key={row.id}
                  className={cn(
                    'transition-colors hover:bg-muted/30',
                    isPending && 'bg-amber-500/[0.04]'
                  )}
                >
                  <TableCell>
                    <div className='flex items-center gap-2.5'>
                      <Avatar className='size-9 shrink-0 border border-border'>
                        <AvatarFallback className='bg-muted text-xs font-extrabold text-foreground'>
                          {(row.employee_name || 'م').slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-extrabold text-foreground'>
                          {row.employee_name}
                        </p>
                        <div className='mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground'>
                          {row.branch_name && (
                            <span className='inline-flex items-center gap-0.5'>
                              <Building2 className='size-3' />
                              {row.branch_name}
                            </span>
                          )}
                          {row.application_id && (
                            <span className='font-mono'>· {row.application_id}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className='font-mono text-xs font-bold text-foreground'>
                      {formatRiyadh(new Date(row.start_time), 'yyyy-MM-dd')}
                    </div>
                    <div className='mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                      <span className='font-mono'>
                        {formatRiyadh(new Date(row.start_time), 'hh:mm a', { locale: ar })}
                      </span>
                      <span>←</span>
                      <span className='font-mono'>
                        {row.end_time
                          ? formatRiyadh(new Date(row.end_time), 'hh:mm a', { locale: ar })
                          : 'قائم'}
                      </span>
                      <Badge
                        variant='secondary'
                        className='rounded-full px-1.5 py-0 text-[10px] font-bold'
                      >
                        {getWorkingDuration(row)}
                      </Badge>
                    </div>
                  </TableCell>

                  <TableCell className='text-center'>
                    <div className='font-mono text-sm font-black text-sky-600 dark:text-sky-400'>
                      {Number(row.distance || 0).toFixed(1)} كم
                    </div>
                    <div className='font-mono text-[10px] text-muted-foreground'>
                      {row.start_km} ← {row.end_km || '—'}
                    </div>
                  </TableCell>

                  <TableCell className='text-center'>
                    <span className='inline-flex min-w-[44px] items-center justify-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-sm font-black text-emerald-700 dark:text-emerald-300'>
                      {row.orders_count ?? 0}
                    </span>
                  </TableCell>

                  <TableCell className='text-center font-mono text-sm font-bold text-foreground'>
                    {Number(row.fuel_cost || 0).toFixed(1)}{' '}
                    <span className='text-[10px] text-muted-foreground'>ر.س</span>
                  </TableCell>

                  <TableCell className='text-center'>
                    {row.status === 'ACTIVE' ? (
                      <Badge className='rounded-full bg-[#e15200]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'>
                        قائم الآن
                      </Badge>
                    ) : row.is_reviewed ? (
                      <Badge className='rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'>
                        معتمد
                      </Badge>
                    ) : (
                      <Badge className='rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 hover:bg-amber-500/15 dark:text-amber-300'>
                        بانتظار الاعتماد
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className='text-end'>
                    <div className='inline-flex items-center justify-end gap-1.5'>
                      {isPending && (
                        <Button
                          type='button'
                          size='sm'
                          disabled={isReviewPending}
                          onClick={() => onReview(row.id)}
                          className='h-8 gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700'
                        >
                          <CheckCircle2 className='size-3.5' />
                          <span>اعتماد</span>
                        </Button>
                      )}
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() => onEdit(row)}
                        className='h-8 gap-1 rounded-lg px-2.5 text-xs font-bold'
                      >
                        <Edit2 className='size-3.5' />
                        <span>تعديل</span>
                      </Button>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() => onDelete(row)}
                        title='حذف الشفت'
                        className='h-8 rounded-lg border-rose-200 px-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40'
                      >
                        <Trash2 className='size-3.5' />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card View (< md) */}
      <div className='flex flex-col gap-2.5 md:hidden'>
        {rows.map((row) => {
          const isPending = !row.is_reviewed && row.status !== 'ACTIVE';
          return (
            <div
              key={`m-${row.id}`}
              className={cn(
                'flex flex-col gap-3 rounded-2xl border bg-card p-3.5',
                isPending ? 'border-amber-500/45' : 'border-border/80'
              )}
            >
              <div className='flex items-start justify-between gap-2'>
                <div className='min-w-0'>
                  <p className='truncate text-sm font-extrabold text-foreground'>
                    {row.employee_name}
                  </p>
                  <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                    {formatRiyadh(new Date(row.start_time), 'yyyy-MM-dd · hh:mm a', {
                      locale: ar
                    })}
                  </p>
                </div>
                {row.status === 'ACTIVE' ? (
                  <Badge className='rounded-full bg-[#e15200]/15 text-[11px] font-bold text-[#e15200]'>
                    قائم الآن
                  </Badge>
                ) : row.is_reviewed ? (
                  <Badge className='rounded-full bg-emerald-500/15 text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                    معتمد
                  </Badge>
                ) : (
                  <Badge className='rounded-full bg-amber-500/15 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                    بانتظار الاعتماد
                  </Badge>
                )}
              </div>

              <div className='grid grid-cols-3 gap-2 rounded-xl bg-muted/40 px-3 py-2 text-center text-xs'>
                <div>
                  <span className='block text-[10px] text-muted-foreground'>الطلبات</span>
                  <span className='font-mono text-sm font-black text-emerald-600 dark:text-emerald-400'>
                    {row.orders_count ?? 0}
                  </span>
                </div>
                <div>
                  <span className='block text-[10px] text-muted-foreground'>المسافة</span>
                  <span className='font-mono font-bold text-foreground'>
                    {Number(row.distance || 0).toFixed(1)} كم
                  </span>
                </div>
                <div>
                  <span className='block text-[10px] text-muted-foreground'>الوقود</span>
                  <span className='font-mono font-bold text-foreground'>
                    {Number(row.fuel_cost || 0).toFixed(1)} ر.س
                  </span>
                </div>
              </div>

              <div className='flex items-center gap-2'>
                {isPending && (
                  <Button
                    type='button'
                    disabled={isReviewPending}
                    onClick={() => onReview(row.id)}
                    className='h-11 flex-1 gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700'
                  >
                    <CheckCircle2 className='size-4' />
                    <span>اعتماد الشفت</span>
                  </Button>
                )}
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => onEdit(row)}
                  className='h-11 flex-1 gap-1.5 rounded-xl text-xs font-bold'
                >
                  <Edit2 className='size-4' />
                  <span>تعديل</span>
                </Button>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => onDelete(row)}
                  title='حذف الشفت'
                  className='h-11 rounded-xl border-rose-200 px-3.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40'
                >
                  <Trash2 className='size-4' />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Clean Pagination Bar */}
      {totalPages > 1 && (
        <div className='flex items-center justify-between rounded-2xl border border-border/80 bg-card px-4 py-2.5 text-xs font-bold'>
          <span className='text-muted-foreground'>
            صفحة <strong className='font-mono text-foreground'>{page}</strong> من{' '}
            <strong className='font-mono text-foreground'>{totalPages}</strong>
          </span>
          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              className='h-9 rounded-xl px-3 font-bold'
            >
              السابق
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={page >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              className='h-9 rounded-xl px-3 font-bold'
            >
              التالي
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
