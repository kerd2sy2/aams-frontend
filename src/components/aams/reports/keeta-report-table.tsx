'use client';

import { AlertTriangle, CheckCircle2, Clock, FileSpreadsheet, Flame, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { buildCaptainLookup } from '@/lib/aams/captain-lookup';
import { CaptainIdentityCell } from './report-shared-ui';
import type { KeetaRow } from './types';

export interface KeetaStats {
  totalDrivers: number;
  totalAccepted: number;
  totalDelivered: number;
  totalRejected: number;
  totalDelayed: number;
  completionRate: number;
  avgDuration: number;
  avgPunctuality: number;
}

export function KeetaKpiCards({ stats }: { stats: KeetaStats }) {
  return (
    <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4'>
      <Card className='border-border/60'>
        <CardContent className='p-4'>
          <div className='flex items-center justify-between text-muted-foreground mb-1'>
            <span className='text-xs font-medium'>كباتن الشفت</span>
            <Users className='h-4 w-4 text-primary' />
          </div>
          <div className='text-2xl font-bold text-foreground'>{stats.totalDrivers}</div>
          <p className='text-[11px] text-muted-foreground mt-0.5'>كابتن مسجل بالتقرير</p>
        </CardContent>
      </Card>

      <Card className='border-border/60'>
        <CardContent className='p-4'>
          <div className='flex items-center justify-between text-muted-foreground mb-1'>
            <span className='text-xs font-medium'>المهام المقبولة</span>
            <FileSpreadsheet className='h-4 w-4 text-blue-500' />
          </div>
          <div className='text-2xl font-bold text-blue-600'>{stats.totalAccepted}</div>
          <p className='text-[11px] text-muted-foreground mt-0.5'>طلب مقبول بالكامل</p>
        </CardContent>
      </Card>

      <Card className='border-border/60'>
        <CardContent className='p-4'>
          <div className='flex items-center justify-between text-muted-foreground mb-1'>
            <span className='text-xs font-medium'>تم تسليمها</span>
            <CheckCircle2 className='h-4 w-4 text-emerald-500' />
          </div>
          <div className='text-2xl font-bold text-emerald-600'>{stats.totalDelivered}</div>
          <p className='text-[11px] text-emerald-600/80 mt-0.5'>
            نسبة الإنجاز: {(Number(stats.completionRate) || 0).toFixed(1)}%
          </p>
        </CardContent>
      </Card>

      <Card className='border-border/60'>
        <CardContent className='p-4'>
          <div className='flex items-center justify-between text-muted-foreground mb-1'>
            <span className='text-xs font-medium'>الالتزام بالوقت</span>
            <Clock className='h-4 w-4 text-purple-500' />
          </div>
          <div className='text-2xl font-bold text-purple-600'>
            {(Number(stats.avgPunctuality) || 0).toFixed(1)}%
          </div>
          <p className='text-[11px] text-muted-foreground mt-0.5'>في الوقت المحدد</p>
        </CardContent>
      </Card>

      <Card className='border-border/60'>
        <CardContent className='p-4'>
          <div className='flex items-center justify-between text-muted-foreground mb-1'>
            <span className='text-xs font-medium'>الطلبات المتأخرة</span>
            <AlertTriangle className='h-4 w-4 text-amber-500' />
          </div>
          <div className='text-2xl font-bold text-amber-600'>{stats.totalDelayed}</div>
          <p className='text-[11px] text-muted-foreground mt-0.5'>طلب متأخر</p>
        </CardContent>
      </Card>

      <Card className='border-border/60'>
        <CardContent className='p-4'>
          <div className='flex items-center justify-between text-muted-foreground mb-1'>
            <span className='text-xs font-medium'>متوسط مدة التوصيل</span>
            <Clock className='h-4 w-4 text-cyan-500' />
          </div>
          <div className='text-2xl font-bold text-cyan-600'>
            {(Number(stats.avgDuration) || 0).toFixed(1)}{' '}
            <span className='text-xs font-normal'>دقيقة</span>
          </div>
          <p className='text-[11px] text-muted-foreground mt-0.5'>لكل طلب مكتمل</p>
        </CardContent>
      </Card>
    </div>
  );
}

export function KeetaCaptainsTable({
  rows,
  captainLookup
}: {
  rows: KeetaRow[];
  captainLookup: ReturnType<typeof buildCaptainLookup>;
}) {
  return (
    <div className='overflow-x-auto'>
      <Table>
        <TableHeader>
          <TableRow className='bg-muted/40'>
            <TableHead className='w-12 text-center'>#</TableHead>
            <TableHead>الكابتن والمعرف</TableHead>
            <TableHead>نوع المركبة</TableHead>
            <TableHead>ساعات الشفت</TableHead>
            <TableHead>ساعات الذروة</TableHead>
            <TableHead className='text-center'>المقبولة</TableHead>
            <TableHead className='text-center'>المسلمة</TableHead>
            <TableHead className='text-center'>نسبة الإنجاز</TableHead>
            <TableHead className='text-center'>الالتزام بالوقت</TableHead>
            <TableHead className='text-center'>المتأخرة</TableHead>
            <TableHead className='text-center'>متوسط التوصيل</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={11} className='text-center py-8 text-muted-foreground'>
                لا توجد نتائج مطابقة لبحثك
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, idx) => {
              const accepted = Number(row.acceptedTasks) || 0;
              const delivered = Number(row.deliveredTasks) || 0;
              const completion = accepted > 0 ? Math.round((delivered / accepted) * 100) : 0;

              const driverId = String(row.driverId || '');
              const info = captainLookup(driverId, row.driverNameEn);
              const vType = String(row.vehicleType || '').toLowerCase();
              const isCar = vType.includes('car') || vType.includes('سيارة');

              return (
                <TableRow key={`${driverId}_${idx}`} className='hover:bg-muted/30'>
                  <TableCell className='text-center text-xs text-muted-foreground'>
                    {idx + 1}
                  </TableCell>
                  <TableCell>
                    <CaptainIdentityCell
                      captainId={driverId}
                      displayName={info.displayName}
                      captainNameAr={info.captainNameAr}
                      captainNameEn={info.captainNameEn}
                      employeeName={info.employeeName}
                      mobile={info.mobile}
                      avatar={row.avatar || info.avatar}
                      avatarFallback={info.avatarFallback}
                      fallbackClassName='bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    />
                  </TableCell>
                  <TableCell>
                    <Badge variant='secondary' className='text-xs gap-1'>
                      {isCar ? <span>🚗 سيارة</span> : <span>🛵 دراجة</span>}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center gap-1 font-medium text-xs'>
                      <Clock className='h-3.5 w-3.5 text-muted-foreground' />
                      <span>{row.onlineDurationStr || '-'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium'>
                      <Flame className='h-3.5 w-3.5' />
                      <span>{row.peakHoursStr || '-'}</span>
                    </div>
                  </TableCell>
                  <TableCell className='text-center font-bold text-foreground'>
                    {accepted}
                  </TableCell>
                  <TableCell className='text-center'>
                    <Badge
                      variant='outline'
                      className='bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 font-bold'
                    >
                      {delivered}
                    </Badge>
                  </TableCell>
                  <TableCell className='text-center'>
                    <div className='flex flex-col items-center gap-1'>
                      <span
                        className={`text-xs font-bold ${completion >= 90 ? 'text-emerald-600' : completion >= 80 ? 'text-blue-600' : 'text-amber-600'}`}
                      >
                        {completion}%
                      </span>
                      <div className='w-14 bg-muted h-1.5 rounded-full overflow-hidden'>
                        <div
                          className={`h-full ${completion >= 90 ? 'bg-emerald-500' : completion >= 80 ? 'bg-blue-500' : 'bg-amber-500'}`}
                          style={{ width: `${Math.min(100, completion)}%` }}
                        />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className='text-center'>
                    <span className='text-xs font-semibold text-purple-600 dark:text-purple-400'>
                      {row.punctualityRate !== null && row.punctualityRate !== undefined
                        ? `${(Number(row.punctualityRate) * 100).toFixed(1)}%`
                        : '-'}
                    </span>
                  </TableCell>
                  <TableCell className='text-center'>
                    {Number(row.delayedTasks) > 0 ? (
                      <Badge variant='destructive' className='text-xs px-2 py-0'>
                        {row.delayedTasks} متأخر
                      </Badge>
                    ) : (
                      <span className='text-xs text-muted-foreground'>-</span>
                    )}
                  </TableCell>
                  <TableCell className='text-center text-xs font-medium'>
                    {row.avgDeliveryDurationMinutes !== null &&
                    row.avgDeliveryDurationMinutes !== undefined
                      ? `${Number(row.avgDeliveryDurationMinutes).toFixed(1)} دقيقة`
                      : '-'}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
