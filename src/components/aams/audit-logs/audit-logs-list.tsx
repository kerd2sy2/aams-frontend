'use client';

import React from 'react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell
} from '@/components/ui/table';
import { ar } from 'date-fns/locale';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import type { AuditLog } from '@/types/aams';
import { Trash2, CheckCircle2 } from 'lucide-react';
import { getActionColor } from './audit-log-utils';

interface AuditLogsListProps {
  isLoading: boolean;
  logs: AuditLog[];
  selectedIds: string[];
  isAllSelected: boolean;
  onSelectAll: (checked: boolean) => void;
  onToggleSelect: (id: string) => void;
  onRequestSingleDelete: (id: string) => void;
  page: number;
  total: number;
  totalPages: number;
  onPrevPage: () => void;
  onNextPage: () => void;
}

export function AuditLogsList({
  isLoading,
  logs,
  selectedIds,
  isAllSelected,
  onSelectAll,
  onToggleSelect,
  onRequestSingleDelete,
  page,
  total,
  totalPages,
  onPrevPage,
  onNextPage
}: AuditLogsListProps) {
  if (isLoading) {
    return (
      <Card className='text-muted-foreground p-12 text-center text-sm'>
        <Icons.spinner className='text-primary mx-auto mb-3 size-7 animate-spin' />
        جاري تحميل سجل العمليات...
      </Card>
    );
  }

  if (!logs || logs.length === 0) {
    return (
      <Card className='border-border/60 border-2 border-dashed py-16 text-center rounded-2xl'>
        <CardContent className='flex flex-col items-center'>
          <div className='bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 mb-4 flex size-16 items-center justify-center rounded-2xl border border-emerald-200 dark:border-emerald-800'>
            <CheckCircle2 className='size-8' />
          </div>
          <h3 className='text-lg font-bold text-foreground'>سجل العمليات فارغ تماماً</h3>
          <p className='text-muted-foreground mx-auto mt-1 max-w-sm text-xs leading-relaxed'>
            لا توجد سجلات في قاعدة البيانات حالياً، أو تم مسح كافة السجلات السابقة بنجاح.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className='space-y-3 md:hidden'>
        {logs.map((log: AuditLog) => {
          const { icon: ActionIcon, iconFg, gradient } = getActionColor(log.action);
          const isSelected = selectedIds.includes(log.id);
          return (
            <Card
              key={log.id}
              className={cn(
                'overflow-hidden border',
                isSelected && 'border-rose-400 bg-rose-50/20'
              )}
            >
              <CardContent className='space-y-3 p-4 pt-4'>
                <div className='flex items-start justify-between gap-2'>
                  <div className='flex min-w-0 items-center gap-3'>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggleSelect(log.id)}
                      aria-label='Select log'
                    />
                    <div
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-xs',
                        gradient
                      )}
                    >
                      <ActionIcon className='size-4' />
                    </div>
                    <div className='min-w-0'>
                      <p className='truncate text-sm font-bold'>{log.admin_name}</p>
                      <p className='text-muted-foreground mt-0.5 flex items-center gap-1 font-mono text-[10px]'>
                        <Icons.language className='size-3' />
                        {log.ip_address || '127.0.0.1'}
                      </p>
                    </div>
                  </div>

                  <div className='flex items-center gap-1'>
                    <Badge
                      variant='outline'
                      className='shrink-0 whitespace-nowrap text-[10px] font-bold'
                    >
                      {log.action}
                    </Badge>
                    <Button
                      variant='ghost'
                      size='icon'
                      onClick={() => onRequestSingleDelete(log.id)}
                      className='size-7 text-rose-500 hover:text-rose-700 hover:bg-rose-50'
                      title='حذف هذا السجل نهائياً'
                    >
                      <Trash2 className='size-3.5' />
                    </Button>
                  </div>
                </div>

                {log.details && (
                  <div className='bg-muted/40 border-border/60 rounded-xl border p-2.5'>
                    <div className='flex items-start gap-2'>
                      <ActionIcon className={cn('mt-0.5 size-3.5 shrink-0', iconFg)} />
                      <p className='text-foreground/80 text-xs leading-relaxed'>{log.details}</p>
                    </div>
                  </div>
                )}

                <div className='border-border/60 flex items-center justify-between border-t pt-2 text-xs text-muted-foreground'>
                  <div className='flex items-center gap-1.5 font-mono text-[11px]'>
                    <Icons.clock className='text-violet-500 size-3' />
                    <span>{formatRiyadh(new Date(log.created_at), 'hh:mm:ss a - yyyy/MM/dd')}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className='hidden overflow-hidden md:block rounded-2xl border shadow-xs'>
        <Table>
          <TableHeader className='bg-muted/40'>
            <TableRow>
              <TableHead className='w-12 text-center'>
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={(checked) => onSelectAll(Boolean(checked))}
                  aria-label='Select all'
                />
              </TableHead>
              <TableHead className='text-right'>اسم المسؤول</TableHead>
              <TableHead className='text-right'>نوع الإجراء</TableHead>
              <TableHead className='text-right'>التفاصيل</TableHead>
              <TableHead className='text-right'>التاريخ والوقت</TableHead>
              <TableHead className='text-right'>عنوان IP</TableHead>
              <TableHead className='text-center w-20'>حذف</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((log: AuditLog) => {
              const { icon: ActionIcon, gradient } = getActionColor(log.action);
              const isSelected = selectedIds.includes(log.id);
              return (
                <TableRow
                  key={log.id}
                  className={cn(
                    'hover:bg-muted/30 transition-colors',
                    isSelected && 'bg-rose-50/20'
                  )}
                >
                  <TableCell className='text-center'>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggleSelect(log.id)}
                      aria-label='Select row'
                    />
                  </TableCell>

                  <TableCell className='font-bold text-sm'>
                    <div className='flex items-center gap-2.5'>
                      <div
                        className={cn(
                          'flex size-8 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-2xs',
                          gradient
                        )}
                      >
                        <ActionIcon className='size-3.5' />
                      </div>
                      <span>{log.admin_name}</span>
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge variant='outline' className='text-xs font-bold'>
                      {log.action}
                    </Badge>
                  </TableCell>

                  <TableCell className='text-foreground/80 max-w-md'>
                    {log.details ? (
                      <p className='line-clamp-2 text-xs leading-relaxed font-sans'>
                        {log.details}
                      </p>
                    ) : (
                      <span className='text-muted-foreground/50 text-xs italic'>—</span>
                    )}
                  </TableCell>

                  <TableCell className='text-muted-foreground font-mono text-xs'>
                    <div className='flex items-center gap-1.5'>
                      <Icons.clock className='text-violet-400 size-3' />
                      {formatRiyadh(new Date(log.created_at), 'hh:mm:ss a - yyyy/MM/dd', {
                        locale: ar
                      })}
                    </div>
                  </TableCell>

                  <TableCell className='text-muted-foreground font-mono text-xs'>
                    <div className='flex items-center gap-1.5'>
                      <Icons.language className='text-slate-400 size-3' />
                      {log.ip_address || '127.0.0.1'}
                    </div>
                  </TableCell>

                  <TableCell className='text-center'>
                    <Button
                      variant='ghost'
                      size='icon'
                      onClick={() => onRequestSingleDelete(log.id)}
                      className='size-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                      title='حذف السجل نهائياً'
                    >
                      <Trash2 className='size-4' />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {total > 20 && (
        <Card className='rounded-2xl border shadow-xs'>
          <CardFooter className='justify-between py-3 px-4'>
            <span className='text-muted-foreground text-xs font-medium tabular-nums'>
              إجمالي العمليات: {total} · صفحة {page} من {totalPages}
            </span>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                disabled={page <= 1}
                onClick={onPrevPage}
                className='gap-1.5 h-8 text-xs font-semibold'
              >
                <Icons.chevronRight className='size-3.5' />
                <span className='hidden sm:inline'>السابقة</span>
              </Button>
              <Button
                variant='outline'
                size='sm'
                disabled={page >= totalPages}
                onClick={onNextPage}
                className='gap-1.5 h-8 text-xs font-semibold'
              >
                <span className='hidden sm:inline'>التالية</span>
                <Icons.chevronLeft className='size-3.5' />
              </Button>
            </div>
          </CardFooter>
        </Card>
      )}
    </>
  );
}
