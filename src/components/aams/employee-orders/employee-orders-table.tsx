'use client';

import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { Eye } from 'lucide-react';
import { type EmployeeOrdersRow, getAppVisual } from './employee-orders-utils';

interface EmployeeOrdersTableProps {
  rows: EmployeeOrdersRow[];
  periodTarget: number;
  totals: {
    orders: number;
    pending: number;
    achieved: number;
    km: number;
    fuel: number;
  };
  onSelectEmployee: (employeeId: string) => void;
}

export function EmployeeOrdersTable({
  rows,
  periodTarget,
  totals,
  onSelectEmployee
}: EmployeeOrdersTableProps) {
  return (
    <>
      {/* Desktop Table — ONLY 6 clean columns */}
      <div className='hidden overflow-x-auto rounded-2xl border border-border/80 bg-card md:block'>
        <Table>
          <TableHeader>
            <TableRow className='bg-muted/40 hover:bg-muted/40'>
              <TableHead className='w-[50px] text-center font-mono text-xs'>#</TableHead>
              <TableHead className='text-xs font-bold'>المندوب</TableHead>
              <TableHead className='text-center text-xs font-bold'>الطلبات</TableHead>
              <TableHead className='min-w-[200px] text-xs font-bold'>
                التارجت ({periodTarget})
              </TableHead>
              <TableHead className='text-center text-xs font-bold'>المسافة والوقود</TableHead>
              <TableHead className='w-[90px] text-end text-xs font-bold'>تفاصيل</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, idx) => {
              const vis = getAppVisual(row.application_type, row.application_id);
              const achieved = row.total_orders >= periodTarget;
              const remaining = Math.max(0, periodTarget - row.total_orders);
              return (
                <TableRow
                  key={row.employee_id}
                  className='cursor-pointer transition-colors hover:bg-muted/35'
                  onClick={() => onSelectEmployee(row.employee_id)}
                >
                  <TableCell className='text-center'>
                    <span
                      className={cn(
                        'inline-flex size-7 items-center justify-center rounded-full font-mono text-xs font-black',
                        idx === 0 && row.total_orders > 0
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          : idx === 1 && row.total_orders > 0
                            ? 'bg-slate-400/20 text-slate-700 dark:text-slate-300'
                            : idx === 2 && row.total_orders > 0
                              ? 'bg-orange-500/20 text-orange-700 dark:text-orange-300'
                              : 'text-muted-foreground'
                      )}
                    >
                      {idx + 1}
                    </span>
                  </TableCell>

                  <TableCell>
                    <div className='flex items-center gap-2.5'>
                      <Avatar className='size-9 shrink-0 border border-border'>
                        {row.personal_image ? (
                          <AvatarImage src={row.personal_image} alt={row.employee_name} />
                        ) : null}
                        <AvatarFallback className='bg-muted text-xs font-extrabold'>
                          {row.employee_name.slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className='min-w-0'>
                        <div className='flex items-center gap-1.5'>
                          <p className='truncate text-sm font-extrabold text-foreground'>
                            {row.employee_name}
                          </p>
                          {row.key_number && (
                            <span className='rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground'>
                              #{row.key_number}
                            </span>
                          )}
                          {row.is_archived && (
                            <span className='rounded-md border border-amber-300/70 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'>
                              مؤرشف
                            </span>
                          )}
                        </div>
                        <div className='mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                          {vis.logo && (
                            <img
                              src={vis.logo}
                              alt={vis.label}
                              className='size-3.5 rounded-sm bg-white object-contain'
                            />
                          )}
                          <span className='font-semibold'>{vis.label}</span>
                          {row.branch_name && (
                            <>
                              <span>·</span>
                              <span>{row.branch_name}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className='text-center'>
                    <div className='flex flex-col items-center gap-0.5'>
                      <span
                        className={cn(
                          'inline-flex min-w-[48px] items-center justify-center rounded-full px-2.5 py-0.5 font-mono text-sm font-black',
                          achieved
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : row.total_orders > 0
                              ? 'bg-muted text-foreground'
                              : 'bg-red-500/10 text-red-600 dark:text-red-400'
                        )}
                      >
                        {row.total_orders}
                      </span>
                      {row.pending_orders > 0 && (
                        <span className='font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400'>
                          +{row.pending_orders} معلق
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className='flex flex-col gap-1.5'>
                      <div className='flex items-center justify-between text-[11px] font-bold'>
                        <span
                          className={
                            achieved
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-muted-foreground'
                          }
                        >
                          {achieved ? 'حقق التارجت ✓' : `متبقي ${remaining}`}
                        </span>
                        <span className='font-mono text-foreground'>{row.target_percent}%</span>
                      </div>
                      <div className='h-2 w-full overflow-hidden rounded-full bg-muted'>
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            achieved
                              ? 'bg-emerald-500'
                              : row.target_percent >= 60
                                ? 'bg-[#e15200]'
                                : 'bg-amber-500'
                          )}
                          style={{ width: `${row.target_percent}%` }}
                        />
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className='text-center'>
                    <div className='font-mono text-xs font-bold text-foreground'>
                      {row.total_distance_km.toFixed(0)} كم · {row.total_fuel_cost.toFixed(0)} ر.س
                    </div>
                    <div className='text-[10px] text-muted-foreground'>
                      {row.working_days_count} {row.working_days_count === 1 ? 'يوم' : 'أيام'} عمل
                    </div>
                  </TableCell>

                  <TableCell className='text-end'>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEmployee(row.employee_id);
                      }}
                      className='h-8 gap-1 rounded-lg px-2.5 text-xs font-bold'
                    >
                      <Eye className='size-3.5' />
                      <span>عرض</span>
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter>
            <TableRow className='bg-muted/50 font-extrabold'>
              <TableCell colSpan={2} className='text-xs'>
                الإجمالي ({rows.length} مندوب)
              </TableCell>
              <TableCell className='text-center font-mono text-sm text-emerald-600 dark:text-emerald-400'>
                {totals.orders.toLocaleString('en-US')}
              </TableCell>
              <TableCell className='text-xs text-muted-foreground'>
                حقق التارجت: <strong className='text-foreground'>{totals.achieved}</strong>
              </TableCell>
              <TableCell className='text-center font-mono text-xs'>
                {totals.km.toFixed(0)} كم · {totals.fuel.toFixed(0)} ر.س
              </TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      {/* Mobile Card View (< md) */}
      <div className='flex flex-col gap-2.5 md:hidden'>
        {rows.map((row, idx) => {
          const achieved = row.total_orders >= periodTarget;
          const remaining = Math.max(0, periodTarget - row.total_orders);
          return (
            <button
              key={`m-${row.employee_id}`}
              type='button'
              onClick={() => onSelectEmployee(row.employee_id)}
              className='flex w-full cursor-pointer flex-col gap-2.5 rounded-2xl border border-border/80 bg-card p-3.5 text-start'
            >
              <div className='flex items-center justify-between gap-2'>
                <div className='flex min-w-0 items-center gap-2.5'>
                  <span className='inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-black'>
                    {idx + 1}
                  </span>
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-extrabold text-foreground'>
                      {row.employee_name}
                    </p>
                    <p className='text-[11px] text-muted-foreground'>
                      {row.working_days_count} أيام · {row.total_distance_km.toFixed(0)} كم
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1 font-mono text-sm font-black',
                    achieved
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-muted text-foreground'
                  )}
                >
                  {row.total_orders} / {periodTarget}
                </span>
              </div>

              <div className='h-2 w-full overflow-hidden rounded-full bg-muted'>
                <div
                  className={cn(
                    'h-full rounded-full',
                    achieved ? 'bg-emerald-500' : 'bg-[#e15200]'
                  )}
                  style={{ width: `${row.target_percent}%` }}
                />
              </div>

              <div className='flex items-center justify-between text-[11px] font-bold text-muted-foreground'>
                <span>{achieved ? 'حقق التارجت ✓' : `متبقي ${remaining} طلب`}</span>
                <span className='font-mono'>{row.target_percent}%</span>
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}
