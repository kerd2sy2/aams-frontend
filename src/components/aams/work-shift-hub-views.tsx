'use client';

import React from 'react';
import { Bike, KeyRound, Play, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/aams';

interface WorkShiftHubListProps {
  drivers: Employee[];
  workingSet: Set<string>;
  onSelectDriver: (emp: Employee) => void;
}

function getDriverInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0))
      .join('') || 'م'
  );
}

export function WorkShiftHubCardsGrid({
  drivers,
  workingSet,
  onSelectDriver
}: WorkShiftHubListProps) {
  return (
    <div className='grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2 xl:grid-cols-3'>
      {drivers.slice(0, 60).map((emp) => {
        const isWorking =
          workingSet.has(String(emp.id)) || Boolean(emp.is_working || emp.is_shift_active);
        const initials = getDriverInitials(emp.name);
        return (
          <button
            key={emp.id}
            type='button'
            onClick={() => onSelectDriver(emp)}
            className={cn(
              'group flex w-full cursor-pointer flex-col justify-between gap-3 rounded-2xl border border-border/80 border-s-4 bg-card p-4 text-start shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all hover:-translate-y-0.5 hover:border-[#e15200]/50 hover:shadow-md active:translate-y-0 active:scale-[0.99]',
              isWorking ? 'border-s-[#e15200]' : 'border-s-emerald-500'
            )}
          >
            {/* Row 1: Identity + Status */}
            <div className='flex items-start justify-between gap-2.5'>
              <div className='flex min-w-0 items-center gap-3'>
                <Avatar
                  className={cn(
                    'size-11 shrink-0 border border-border ring-2',
                    isWorking ? 'ring-[#e15200]/20' : 'ring-emerald-500/20'
                  )}
                >
                  {emp.personal_image ? (
                    <AvatarImage src={emp.personal_image} alt={emp.name} />
                  ) : null}
                  <AvatarFallback className='bg-[#ffe2ce] text-xs font-extrabold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className='min-w-0'>
                  <div className='flex items-center gap-1.5'>
                    <p className='truncate text-sm font-extrabold text-foreground transition-colors group-hover:text-[#e15200]'>
                      {emp.name}
                    </p>
                    {emp.key_number && (
                      <span className='shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-foreground/80'>
                        #{emp.key_number}
                      </span>
                    )}
                  </div>
                  <p className='mt-0.5 truncate font-mono text-[11px] text-muted-foreground'>
                    {emp.phone || emp.national_id || 'مندوب توصيل'}
                  </p>
                </div>
              </div>

              <Badge
                variant='outline'
                className={cn(
                  'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                  isWorking
                    ? 'border-[#e15200]/30 bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                )}
              >
                <span
                  className={cn(
                    'me-1.5 size-1.5 rounded-full',
                    isWorking ? 'animate-pulse bg-[#e15200]' : 'bg-emerald-500'
                  )}
                />
                {isWorking ? 'يعمل الآن' : 'متاح'}
              </Badge>
            </div>

            {/* Row 2: Vehicle & Identifier Info Strip */}
            <div className='flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/35 px-3 py-2 text-xs'>
              <span className='inline-flex items-center gap-1.5 font-mono font-bold text-foreground/85'>
                <Bike className='size-3.5 text-[#e15200]' />
                {emp.motorcycle_number || 'بدون مركبة'}
              </span>
              {emp.application_id ? (
                <span className='inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-muted-foreground'>
                  ID: {emp.application_id}
                </span>
              ) : emp.key_number ? (
                <span className='inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-muted-foreground'>
                  <KeyRound className='size-3' />
                  مفتاح {emp.key_number}
                </span>
              ) : null}
            </div>

            {/* Row 3: Clean Action Footer */}
            <div className='flex items-center justify-between gap-2 border-t border-border/60 pt-2.5'>
              <span className='text-[11px] font-semibold text-muted-foreground'>
                {isWorking ? 'شفت قائم حالياً' : 'جاهز لبدء الوردية'}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-colors',
                  isWorking
                    ? 'border border-[#e15200]/35 bg-[#e15200]/8 text-[#e15200] group-hover:bg-[#e15200] group-hover:text-white dark:text-[#ff8d4c]'
                    : 'bg-[#212121] text-white group-hover:bg-[#e15200] dark:bg-muted dark:text-foreground dark:group-hover:bg-[#e15200] dark:group-hover:text-white'
                )}
              >
                {isWorking ? (
                  <>
                    <Square className='size-2.5 fill-current' />
                    <span>إدارة الشفت</span>
                  </>
                ) : (
                  <>
                    <Play className='size-2.5 fill-current' />
                    <span>بدء الدوام</span>
                  </>
                )}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function WorkShiftHubTable({ drivers, workingSet, onSelectDriver }: WorkShiftHubListProps) {
  return (
    <div className='flex-1 overflow-x-auto'>
      <Table>
        <TableHeader>
          <TableRow className='border-b border-border/70 bg-muted/35 hover:bg-muted/35'>
            <TableHead className='px-5 py-3 text-right text-xs font-extrabold'>المندوب</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>المفتاح</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>الدباب</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>المعرف</TableHead>
            <TableHead className='py-3 text-center text-xs font-extrabold'>الحالة</TableHead>
            <TableHead className='px-5 py-3 text-center text-xs font-extrabold'>الإجراء</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {drivers.slice(0, 100).map((emp) => {
            const isWorking =
              workingSet.has(String(emp.id)) || Boolean(emp.is_working || emp.is_shift_active);
            const initials = getDriverInitials(emp.name);
            return (
              <TableRow
                key={emp.id}
                onClick={() => onSelectDriver(emp)}
                className='cursor-pointer border-b border-border/50 transition-colors hover:bg-muted/30'
              >
                <TableCell className='px-5 py-3'>
                  <div className='flex items-center gap-3'>
                    <Avatar className='size-9 shrink-0 border border-border'>
                      {emp.personal_image ? (
                        <AvatarImage src={emp.personal_image} alt={emp.name} />
                      ) : null}
                      <AvatarFallback className='bg-[#212121] text-xs font-bold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'>
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className='min-w-0'>
                      <p className='truncate text-sm font-extrabold text-foreground'>{emp.name}</p>
                      {(emp.phone || emp.national_id) && (
                        <p className='font-mono text-[11px] text-muted-foreground'>
                          {emp.phone || emp.national_id}
                        </p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className='py-3 text-center'>
                  {emp.key_number ? (
                    <span className='inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-bold text-foreground'>
                      <KeyRound className='size-3 text-[#e15200]' />
                      {emp.key_number}
                    </span>
                  ) : (
                    <span className='text-xs text-muted-foreground'>—</span>
                  )}
                </TableCell>
                <TableCell className='py-3 text-center font-mono text-xs font-bold text-foreground'>
                  {emp.motorcycle_number || '—'}
                </TableCell>
                <TableCell className='py-3 text-center font-mono text-xs text-muted-foreground'>
                  {emp.application_id || '—'}
                </TableCell>
                <TableCell className='py-3 text-center'>
                  <Badge
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                      isWorking
                        ? 'bg-[#e15200]/15 text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'
                        : 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
                    )}
                  >
                    {isWorking ? 'يعمل الآن' : 'متاح'}
                  </Badge>
                </TableCell>
                <TableCell className='px-5 py-3 text-center'>
                  <Button
                    type='button'
                    size='sm'
                    variant={isWorking ? 'outline' : 'default'}
                    className={cn(
                      'h-8 rounded-full px-3.5 text-xs font-bold',
                      isWorking
                        ? 'border-[#e15200]/40 text-[#e15200] hover:bg-[#e15200]/10 dark:text-[#ff8d4c]'
                        : 'bg-[#212121] text-white hover:bg-[#e15200] dark:bg-[#f5f5f5] dark:text-[#141416] dark:hover:bg-[#e15200] dark:hover:text-white'
                    )}
                  >
                    {isWorking ? 'إدارة الشفت' : 'بدء الدوام'}
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
