'use client';

import { DashboardLink } from '@/components/aams/dashboard-link';
import type { Employee, WorkSessionDetail } from '@/types/aams';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { ar } from 'date-fns/locale';
import { Eye, Bike, Calendar, Clock } from 'lucide-react';

export interface WorkingEmployeeWithSession extends Employee {
  activeSession?: WorkSessionDetail;
  startTime?: string;
  startKM?: number;
  effectiveMotorcycle?: string;
  effectiveApp?: string;
}

export interface DayGroup {
  dateKey: string;
  title: string;
  subTitle: string;
  isToday: boolean;
  isYesterday: boolean;
  employees: WorkingEmployeeWithSession[];
}

function EmployeeAvatar({
  emp,
  size = 'md'
}: {
  emp: WorkingEmployeeWithSession;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizes = {
    sm: 'size-9 rounded-xl',
    md: 'size-11 rounded-2xl',
    lg: 'size-14 rounded-2xl'
  }[size];

  const imageUrl = emp.personal_image || '';

  return (
    <div
      className={cn(
        sizes,
        'relative flex-shrink-0 overflow-hidden',
        imageUrl
          ? 'bg-muted border border-border'
          : 'bg-primary/10 text-primary border border-primary/20'
      )}
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt={emp.name} className='size-full object-cover' />
      ) : (
        <div className='flex size-full items-center justify-center font-bold text-sm'>
          {emp.name?.slice(0, 2) || 'م'}
        </div>
      )}
    </div>
  );
}

export function WorkingDayGroup({ group }: { group: DayGroup }) {
  return (
    <div className='space-y-4'>
      {/* Day Header Divider */}
      <div className='flex items-center gap-3 pt-2'>
        <div
          className={cn(
            'flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-sm font-black shadow-xs shrink-0',
            group.isToday
              ? 'bg-primary/10 border-primary/30 text-primary'
              : group.isYesterday
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                : 'bg-muted/70 border-border text-foreground'
          )}
        >
          <Calendar className='size-4' />
          <span>{group.title}</span>
          <Badge
            variant={group.isToday ? 'default' : 'secondary'}
            className='mr-1 px-2 py-0.5 text-xs font-mono font-bold'
          >
            {group.employees.length} {group.employees.length === 1 ? 'مندوب' : 'مناديب'}
          </Badge>
        </div>
        <div className='flex-1 h-px bg-gradient-to-l from-transparent via-border to-border' />
      </div>

      {/* Mobile Cards View */}
      <div className='md:hidden space-y-3'>
        {group.employees.map((emp) => (
          <Card
            key={emp.id}
            className='overflow-hidden border-border/80 shadow-xs hover:border-primary/40 transition-colors'
          >
            <CardContent className='p-4 flex items-start gap-3.5'>
              <EmployeeAvatar emp={emp} size='lg' />
              <div className='min-w-0 flex-1 space-y-1.5'>
                <div className='flex items-center justify-between gap-2'>
                  <p className='font-bold text-foreground text-sm truncate'>{emp.name}</p>
                  <DashboardLink
                    href={`/dashboard/employees/${emp.id}`}
                    className={cn(
                      buttonVariants({ variant: 'ghost', size: 'icon' }),
                      'size-8 shrink-0'
                    )}
                    aria-label='عرض التفاصيل'
                    title='عرض التفاصيل'
                  >
                    <Eye className='size-4' />
                  </DashboardLink>
                </div>

                <div className='flex flex-wrap items-center gap-1.5'>
                  {emp.effectiveMotorcycle && (
                    <Badge variant='secondary' className='gap-1 font-bold text-xs'>
                      <Bike className='size-3' />
                      {emp.effectiveMotorcycle}
                    </Badge>
                  )}
                  {emp.effectiveApp && (
                    <Badge variant='outline' className='font-bold text-xs'>
                      {emp.effectiveApp}
                    </Badge>
                  )}
                  <Badge variant='outline' className='font-mono text-xs text-muted-foreground'>
                    مفتاح: {emp.key_number || '-'}
                  </Badge>
                </div>

                {emp.startTime && (
                  <div className='flex items-center gap-1 text-xs text-muted-foreground pt-0.5 font-mono'>
                    <Clock className='size-3 text-primary shrink-0' />
                    <span>
                      بدء الدوام: {formatRiyadh(emp.startTime, 'hh:mm a', { locale: ar })}
                    </span>
                    {emp.startKM != null && (
                      <span className='mr-2'>({emp.startKM.toLocaleString('ar-SA')} كم)</span>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Desktop Table View */}
      <Card className='hidden md:block overflow-hidden border-border shadow-xs'>
        <Table>
          <TableHeader>
            <TableRow className='bg-muted/40 hover:bg-muted/40'>
              <TableHead className='text-right font-bold text-xs text-muted-foreground min-w-[200px]'>
                المندوب
              </TableHead>
              <TableHead className='text-right font-bold text-xs text-muted-foreground'>
                الهوية الوطنية
              </TableHead>
              <TableHead className='text-right font-bold text-xs text-muted-foreground'>
                رقم الدراجة
              </TableHead>
              <TableHead className='text-right font-bold text-xs text-muted-foreground'>
                المفتاح
              </TableHead>
              <TableHead className='text-right font-bold text-xs text-muted-foreground'>
                التطبيق
              </TableHead>
              <TableHead className='text-center font-bold text-xs text-muted-foreground'>
                وقت بدء الشفت
              </TableHead>
              <TableHead className='text-center font-bold text-xs text-muted-foreground'>
                عداد البدء
              </TableHead>
              <TableHead className='text-center font-bold text-xs text-muted-foreground'>
                الإجراءات
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {group.employees.map((emp) => (
              <TableRow key={emp.id} className='hover:bg-muted/30 transition-colors'>
                <TableCell className='min-w-[200px]'>
                  <div className='flex items-center gap-3'>
                    <EmployeeAvatar emp={emp} size='md' />
                    <div>
                      <p className='font-bold text-foreground text-sm'>{emp.name}</p>
                      {emp.branch?.name && (
                        <p className='text-[11px] text-muted-foreground'>{emp.branch.name}</p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className='font-mono tabular-nums text-sm'>{emp.national_id}</TableCell>
                <TableCell>
                  <Badge variant='secondary' className='gap-1.5 font-bold font-mono'>
                    <Bike className='size-3.5 text-muted-foreground' />
                    {emp.effectiveMotorcycle || '-'}
                  </Badge>
                </TableCell>
                <TableCell className='font-mono tabular-nums font-bold text-foreground'>
                  {emp.key_number || '-'}
                </TableCell>
                <TableCell>
                  <Badge variant='outline' className='font-bold'>
                    {emp.effectiveApp || 'عام'}
                  </Badge>
                </TableCell>
                <TableCell className='text-center'>
                  {emp.startTime ? (
                    <Badge
                      variant='outline'
                      className='font-mono text-xs gap-1 py-1 px-2.5 bg-background'
                    >
                      <Clock className='size-3 text-primary' />
                      {formatRiyadh(emp.startTime, 'hh:mm a', { locale: ar })}
                    </Badge>
                  ) : (
                    <span className='text-muted-foreground text-xs'>-</span>
                  )}
                </TableCell>
                <TableCell className='text-center font-mono tabular-nums text-sm font-semibold text-muted-foreground'>
                  {emp.startKM != null ? `${emp.startKM.toLocaleString('ar-SA')} كم` : '-'}
                </TableCell>
                <TableCell className='text-center'>
                  <DashboardLink
                    href={`/dashboard/employees/${emp.id}`}
                    className={cn(
                      buttonVariants({ variant: 'ghost', size: 'sm' }),
                      'gap-1.5 hover:text-primary'
                    )}
                  >
                    <Eye className='size-4' />
                    <span>تفاصيل</span>
                  </DashboardLink>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
