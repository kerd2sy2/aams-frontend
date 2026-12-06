'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Icons } from '@/components/icons';
import type { TrafficViolation } from '@/types/aams';
import { formatRiyadhDate } from '@/lib/aams/riyadh-time';
import { STATUS_LABELS } from './constants';

interface ViolationsTableProps {
  violations: TrafficViolation[];
  loading: boolean;
  onOpenPayment: (v: TrafficViolation) => void;
  onOpenEdit: (v: TrafficViolation) => void;
  onDelete: (id: string) => void;
}

export function ViolationsTable({
  violations,
  loading,
  onOpenPayment,
  onOpenEdit,
  onDelete
}: ViolationsTableProps) {
  return (
    <Card className='flex-1 py-0'>
      <CardContent className='p-0'>
        <div className='overflow-x-auto'>
          <Table>
            <TableHeader>
              <TableRow className='bg-slate-50/75 dark:bg-slate-900/50'>
                <TableHead className='text-right'>رقم المخالفة</TableHead>
                <TableHead className='text-right'>التاريخ</TableHead>
                <TableHead className='text-right'>السبب / المخالفة</TableHead>
                <TableHead className='text-right'>المندوب</TableHead>
                <TableHead className='text-right'>الدباب / اللوحة</TableHead>
                <TableHead className='text-right'>المبلغ الكلي</TableHead>
                <TableHead className='text-right'>المخصوم / المتبقي</TableHead>
                <TableHead className='text-right'>الحالة</TableHead>
                <TableHead className='text-center'>تجزئة / خصم دفعة</TableHead>
                <TableHead className='text-center'>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={10} className='h-32 text-center text-slate-500'>
                    <Icons.spinner className='h-6 w-6 animate-spin mx-auto mb-2 text-rose-600' />
                    جارٍ تحميل المخالفات...
                  </TableCell>
                </TableRow>
              ) : violations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className='h-32 text-center text-slate-500'>
                    لا توجد مخالفات مرورية مطابقة
                  </TableCell>
                </TableRow>
              ) : (
                violations.map((v) => {
                  const st = STATUS_LABELS[v.status] || {
                    label: v.status,
                    variant: 'outline' as const
                  };
                  const totalAmt = v.amount || 0;
                  const paidAmt = v.paid_amount || 0;
                  const remAmt = Math.max(0, totalAmt - paidAmt);
                  const percent =
                    totalAmt > 0 ? Math.min(100, Math.round((paidAmt / totalAmt) * 100)) : 0;

                  return (
                    <TableRow
                      key={v.id}
                      className='hover:bg-slate-50/50 dark:hover:bg-slate-900/50'
                    >
                      <TableCell className='font-mono font-bold text-slate-900 dark:text-slate-100'>
                        {v.violation_number || '-'}
                      </TableCell>
                      <TableCell className='whitespace-nowrap'>
                        {formatRiyadhDate(v.violation_date)}
                      </TableCell>
                      <TableCell>
                        <span className='font-medium text-slate-800 dark:text-slate-200'>
                          {v.reason}
                        </span>
                        {v.city && <span className='text-xs text-slate-400 block'>{v.city}</span>}
                      </TableCell>
                      <TableCell>
                        {v.employee ? (
                          <div className='flex items-center gap-2'>
                            <span className='font-semibold'>{v.employee.name}</span>
                            {v.employee.key_number && (
                              <Badge variant='outline' className='text-xs'>
                                #{v.employee.key_number}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className='text-slate-400'>-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {v.vehicle_plate ? (
                          <Badge variant='secondary' className='font-mono'>
                            {v.vehicle_plate}
                          </Badge>
                        ) : (
                          <span className='text-slate-400'>-</span>
                        )}
                      </TableCell>
                      <TableCell className='font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap'>
                        {totalAmt.toLocaleString('ar-SA')} ر.س
                      </TableCell>
                      <TableCell className='min-w-[140px]'>
                        <div className='flex flex-col gap-1 text-xs'>
                          <div className='flex justify-between'>
                            <span className='text-emerald-600 font-semibold'>
                              مخصوم: {paidAmt.toLocaleString('ar-SA')}
                            </span>
                            <span className='text-amber-600 font-semibold'>
                              متبقي: {remAmt.toLocaleString('ar-SA')}
                            </span>
                          </div>
                          <div className='h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden'>
                            <div
                              className='h-full bg-emerald-500 rounded-full transition-all'
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={st.variant} className={st.className}>
                          {st.label}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-center'>
                        {remAmt > 0 ? (
                          <Button
                            size='sm'
                            variant='outline'
                            onClick={() => onOpenPayment(v)}
                            className='h-7 text-xs font-bold text-emerald-700 border-emerald-300 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/30'
                          >
                            خصم دفعة ({remAmt} ر.س)
                          </Button>
                        ) : (
                          <span className='text-xs text-emerald-600 font-semibold'>
                            ✓ تم السداد بالكامل
                          </span>
                        )}
                      </TableCell>
                      <TableCell className='text-center'>
                        <div className='flex items-center justify-center gap-1'>
                          <Button
                            variant='ghost'
                            size='icon'
                            onClick={() => onOpenEdit(v)}
                            className='h-8 w-8 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30'
                          >
                            <Icons.edit className='h-4 w-4' />
                          </Button>
                          <Button
                            variant='ghost'
                            size='icon'
                            onClick={() => onDelete(v.id)}
                            className='h-8 w-8 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                          >
                            <Icons.trash className='h-4 w-4' />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
