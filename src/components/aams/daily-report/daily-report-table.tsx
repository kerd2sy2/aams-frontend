'use client';

import React from 'react';
import { Building2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableFooter
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { DailyEmployeeRow } from '@/types/aams';
import { getAppVisual } from './daily-report-utils';

interface DailyReportTableProps {
  rows: DailyEmployeeRow[];
  totalOrders: number;
  totalKM: number;
  totalFuel: number;
  totalSessions: number;
}

export function DailyReportTable({
  rows,
  totalOrders,
  totalKM,
  totalFuel,
  totalSessions
}: DailyReportTableProps) {
  return (
    <>
      <div className='hidden overflow-x-auto rounded-2xl border border-border/80 bg-card md:block print:block'>
        <Table>
          <TableHeader>
            <TableRow className='bg-muted/40 hover:bg-muted/40'>
              <TableHead className='w-[52px] text-center font-mono text-xs'>#</TableHead>
              <TableHead className='text-xs font-bold'>المندوب</TableHead>
              <TableHead className='text-center text-xs font-bold'>الفرع</TableHead>
              <TableHead className='text-center text-xs font-bold'>التطبيق</TableHead>
              <TableHead className='text-center text-xs font-bold'>الطلبات</TableHead>
              <TableHead className='text-center text-xs font-bold'>المسافة</TableHead>
              <TableHead className='text-center text-xs font-bold'>الوقود</TableHead>
              <TableHead className='text-center text-xs font-bold'>الشفتات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, idx) => {
              const vis = getAppVisual(row.app_name || row.app_type);
              const isTop3 = idx < 3 && row.total_orders > 0;
              return (
                <TableRow
                  key={`${row.employee_id}-${row.app_type || 'none'}-${idx}`}
                  className='transition-colors hover:bg-muted/30'
                >
                  <TableCell className='text-center'>
                    <span
                      className={cn(
                        'inline-flex size-7 items-center justify-center rounded-full font-mono text-xs font-black',
                        idx === 0 && isTop3
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          : idx === 1 && isTop3
                            ? 'bg-slate-400/20 text-slate-700 dark:text-slate-300'
                            : idx === 2 && isTop3
                              ? 'bg-orange-500/20 text-orange-700 dark:text-orange-300'
                              : 'text-muted-foreground'
                      )}
                    >
                      {idx + 1}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center gap-2.5'>
                      <Avatar className='size-8 shrink-0 border border-border print:hidden'>
                        <AvatarFallback className='bg-muted text-[11px] font-extrabold text-foreground'>
                          {row.employee_name.slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <span className='text-sm font-extrabold text-foreground'>
                        {row.employee_name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className='text-center'>
                    {row.branch_name ? (
                      <Badge
                        variant='secondary'
                        className='gap-1 rounded-full text-[11px] font-semibold'
                      >
                        <Building2 className='size-3 text-muted-foreground' />
                        {row.branch_name}
                      </Badge>
                    ) : (
                      <span className='text-muted-foreground'>—</span>
                    )}
                  </TableCell>
                  <TableCell className='text-center'>
                    <span className='inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs font-bold text-foreground'>
                      {vis.logo && (
                        <img
                          src={vis.logo}
                          alt={vis.label}
                          className='size-4 rounded-sm bg-white object-contain p-0.5'
                        />
                      )}
                      <span>{vis.label}</span>
                    </span>
                  </TableCell>
                  <TableCell className='text-center'>
                    <span className='inline-flex min-w-[48px] items-center justify-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-sm font-black text-emerald-700 dark:text-emerald-300'>
                      {row.total_orders}
                    </span>
                  </TableCell>
                  <TableCell className='text-center font-mono text-sm font-bold text-foreground'>
                    {row.total_km.toFixed(1)}{' '}
                    <span className='text-[11px] font-medium text-muted-foreground'>كم</span>
                  </TableCell>
                  <TableCell className='text-center font-mono text-sm font-bold text-foreground'>
                    {row.total_fuel.toFixed(1)}{' '}
                    <span className='text-[11px] font-medium text-muted-foreground'>ر.س</span>
                  </TableCell>
                  <TableCell className='text-center font-mono text-xs font-bold text-muted-foreground'>
                    {row.sessions_count}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter>
            <TableRow className='bg-muted/50 font-extrabold'>
              <TableCell colSpan={4} className='text-xs font-black'>
                الإجمالي ({rows.length} مندوب)
              </TableCell>
              <TableCell className='text-center font-mono text-sm font-black text-emerald-600 dark:text-emerald-400'>
                {totalOrders.toLocaleString('en-US')}
              </TableCell>
              <TableCell className='text-center font-mono text-sm font-black'>
                {totalKM.toFixed(1)} كم
              </TableCell>
              <TableCell className='text-center font-mono text-sm font-black'>
                {totalFuel.toFixed(1)} ر.س
              </TableCell>
              <TableCell className='text-center font-mono text-sm font-black'>
                {totalSessions}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      <div className='flex flex-col gap-2.5 md:hidden print:hidden'>
        {rows.map((row, idx) => {
          const vis = getAppVisual(row.app_name || row.app_type);
          return (
            <div
              key={`m-${row.employee_id}-${idx}`}
              className='flex flex-col gap-2.5 rounded-2xl border border-border/80 bg-card p-3.5'
            >
              <div className='flex items-center justify-between gap-2'>
                <div className='flex min-w-0 items-center gap-2.5'>
                  <span className='inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-black text-foreground'>
                    {idx + 1}
                  </span>
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-extrabold text-foreground'>
                      {row.employee_name}
                    </p>
                    <div className='mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                      {vis.logo && (
                        <img
                          src={vis.logo}
                          alt={vis.label}
                          className='size-3.5 rounded-sm bg-white object-contain'
                        />
                      )}
                      <span className='font-bold'>{vis.label}</span>
                      {row.branch_name && (
                        <>
                          <span>·</span>
                          <span>{row.branch_name}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <span className='shrink-0 rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-sm font-black text-emerald-700 dark:text-emerald-300'>
                  {row.total_orders} طلب
                </span>
              </div>

              <div className='grid grid-cols-3 gap-2 rounded-xl bg-muted/40 px-3 py-2 text-center text-xs'>
                <div>
                  <span className='block text-[10px] text-muted-foreground'>المسافة</span>
                  <span className='font-mono font-bold text-foreground'>
                    {row.total_km.toFixed(1)} كم
                  </span>
                </div>
                <div>
                  <span className='block text-[10px] text-muted-foreground'>الوقود</span>
                  <span className='font-mono font-bold text-foreground'>
                    {row.total_fuel.toFixed(1)} ر.س
                  </span>
                </div>
                <div>
                  <span className='block text-[10px] text-muted-foreground'>الشفتات</span>
                  <span className='font-mono font-bold text-foreground'>{row.sessions_count}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
