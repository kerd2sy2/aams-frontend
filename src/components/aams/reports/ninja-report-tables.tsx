'use client';

import { Bike, CheckCircle2, Clock, Navigation, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import type { CaptainSummary, NinjaOrderRecord } from './types';

export function NinjaKpiCards({
  totalOrdersCount,
  deliveredOrdersCount,
  canceledOrdersCount,
  totalCaptainsCount,
  avgDistancePerOrder,
  avgTimePerOrder
}: {
  totalOrdersCount: number;
  deliveredOrdersCount: number;
  canceledOrdersCount: number;
  totalCaptainsCount: number;
  avgDistancePerOrder: string;
  avgTimePerOrder: string;
}) {
  return (
    <div className='grid grid-cols-2 md:grid-cols-5 gap-3'>
      <Card>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-xs font-medium text-muted-foreground'>
            الطلبات المكتملة
          </CardTitle>
          <div className='bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex size-8 items-center justify-center rounded-lg'>
            <CheckCircle2 className='size-4' />
          </div>
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 font-mono'>
            {deliveredOrdersCount}
          </div>
          <p className='text-muted-foreground text-xs mt-1'>من إجمالي {totalOrdersCount} طلب</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-xs font-medium text-muted-foreground'>
            الكباتن المشاركون
          </CardTitle>
          <div className='bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg'>
            <Users className='size-4' />
          </div>
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold tracking-tight text-primary font-mono'>
            {totalCaptainsCount}
          </div>
          <p className='text-muted-foreground text-xs mt-1'>كابتن نفذوا أوردرات باليوم</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-xs font-medium text-muted-foreground'>معدل الكابتن</CardTitle>
          <div className='bg-purple-500/10 text-purple-600 dark:text-purple-400 flex size-8 items-center justify-center rounded-lg'>
            <Bike className='size-4' />
          </div>
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold tracking-tight text-purple-600 dark:text-purple-400 font-mono'>
            {totalCaptainsCount > 0 ? (deliveredOrdersCount / totalCaptainsCount).toFixed(1) : 0}
          </div>
          <p className='text-muted-foreground text-xs mt-1'>طلب لكل كابتن باليوم</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-xs font-medium text-muted-foreground'>
            متوسط مشوار الطلب
          </CardTitle>
          <div className='bg-sky-500/10 text-sky-600 dark:text-sky-400 flex size-8 items-center justify-center rounded-lg'>
            <Navigation className='size-4' />
          </div>
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold tracking-tight text-sky-600 dark:text-sky-400 font-mono'>
            {avgDistancePerOrder} <span className='text-xs font-normal'>كم</span>
          </div>
          <p className='text-muted-foreground text-xs mt-1'>استلام + تسليم للعميل</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-xs font-medium text-muted-foreground'>
            متوسط وقت التوصيل
          </CardTitle>
          <div className='bg-amber-500/10 text-amber-600 dark:text-amber-400 flex size-8 items-center justify-center rounded-lg'>
            <Clock className='size-4' />
          </div>
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400 font-mono'>
            {avgTimePerOrder} <span className='text-xs font-normal'>دقيقة</span>
          </div>
          <p className='text-muted-foreground text-xs mt-1'>
            {canceledOrdersCount > 0 ? `${canceledOrdersCount} طلب ملغي` : 'سرعة ممتازة'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function NinjaCaptainsTable({ captains }: { captains: CaptainSummary[] }) {
  return (
    <Card className='shadow-xs overflow-hidden'>
      <Table>
        <TableHeader>
          <TableRow className='bg-muted/50'>
            <TableHead className='font-semibold text-center w-12'>#</TableHead>
            <TableHead className='font-semibold min-w-[220px]'>الكابتن والمعرف</TableHead>
            <TableHead className='font-semibold text-center'>الطلبات المسلمة</TableHead>
            <TableHead className='font-semibold text-center'>الملغية</TableHead>
            <TableHead className='font-semibold text-center'>إجمالي الكيلومترات</TableHead>
            <TableHead className='font-semibold text-center'>متوسط كم / طلب</TableHead>
            <TableHead className='font-semibold text-center'>متوسط وقت التوصيل</TableHead>
            <TableHead className='font-semibold text-center'>التقييم اليومي</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {captains.map((cap, idx) => (
            <TableRow key={cap.captainId} className='hover:bg-muted/30'>
              <TableCell className='text-center font-mono text-xs text-muted-foreground'>
                {idx + 1}
              </TableCell>
              <TableCell>
                <CaptainIdentityCell
                  captainId={cap.captainId}
                  displayName={cap.displayName}
                  captainNameAr={cap.captainNameAr}
                  captainNameEn={cap.captainNameEn}
                  employeeName={cap.employeeName}
                  avatar={cap.avatar}
                  avatarFallback={cap.avatarFallback || 'ن'}
                  badgeText={cap.deliveredOrders >= 20 ? 'بطل اليوم' : undefined}
                />
              </TableCell>
              <TableCell className='text-center font-mono font-bold text-emerald-600 text-sm'>
                {cap.deliveredOrders}
              </TableCell>
              <TableCell className='text-center font-mono text-xs text-muted-foreground'>
                {cap.canceledOrders > 0 ? (
                  <span className='text-destructive font-bold'>{cap.canceledOrders}</span>
                ) : (
                  '0'
                )}
              </TableCell>
              <TableCell className='text-center font-mono text-xs font-semibold'>
                {cap.totalDistanceKm} كم
              </TableCell>
              <TableCell className='text-center font-mono text-xs text-muted-foreground'>
                {cap.avgDistanceKm} كم
              </TableCell>
              <TableCell className='text-center font-mono text-xs'>
                {cap.avgTimeMinutes} دقيقة
              </TableCell>
              <TableCell className='text-center'>
                {cap.deliveredOrders >= 18 ? (
                  <Badge className='bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-[10px]'>
                    أتم المستهدف
                  </Badge>
                ) : cap.deliveredOrders >= 12 ? (
                  <Badge className='bg-primary text-primary-foreground font-mono text-[10px]'>
                    أداء جيد
                  </Badge>
                ) : (
                  <Badge variant='outline' className='font-mono text-[10px] text-muted-foreground'>
                    أقل من المطلوب
                  </Badge>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

export function NinjaOrdersTable({
  orders,
  captainLookup
}: {
  orders: NinjaOrderRecord[];
  captainLookup: ReturnType<typeof buildCaptainLookup>;
}) {
  return (
    <Card className='shadow-xs overflow-hidden'>
      <Table>
        <TableHeader>
          <TableRow className='bg-muted/50'>
            <TableHead className='font-semibold'>رقم الطلب</TableHead>
            <TableHead className='font-semibold'>معرف الكابتن</TableHead>
            <TableHead className='font-semibold text-center'>الحالة</TableHead>
            <TableHead className='font-semibold text-center'>مدة التوصيل</TableHead>
            <TableHead className='font-semibold text-center'>مسافة الاستلام</TableHead>
            <TableHead className='font-semibold text-center'>مسافة التسليم</TableHead>
            <TableHead className='font-semibold text-center'>إجمالي المسافة</TableHead>
            <TableHead className='font-semibold text-center'>وقت الإنشاء</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.slice(0, 100).map((ord) => {
            const info = captainLookup(ord.captainId, ord.captainName);
            return (
              <TableRow key={ord.id} className='hover:bg-muted/30'>
                <TableCell className='font-mono text-xs font-semibold'>{ord.orderId}</TableCell>
                <TableCell>
                  <CaptainIdentityCell
                    captainId={ord.captainId}
                    displayName={info.displayName}
                    avatar={info.avatar}
                    avatarFallback={info.avatarFallback}
                    compact
                  />
                </TableCell>
                <TableCell className='text-center'>
                  {ord.status === 'DELIVERED' ? (
                    <Badge className='bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 border-emerald-600/20 text-[10px]'>
                      تم التسليم
                    </Badge>
                  ) : (
                    <Badge variant='destructive' className='text-[10px]'>
                      {ord.status}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className='text-center font-mono text-xs'>
                  {ord.totalTimeMinutes ? `${ord.totalTimeMinutes} د` : '—'}
                </TableCell>
                <TableCell className='text-center font-mono text-xs text-muted-foreground'>
                  {ord.pickupDistanceKm} كم
                </TableCell>
                <TableCell className='text-center font-mono text-xs text-muted-foreground'>
                  {ord.deliveryDistanceKm} كم
                </TableCell>
                <TableCell className='text-center font-mono text-xs font-bold'>
                  {ord.totalDistanceKm} كم
                </TableCell>
                <TableCell
                  className='text-center font-mono text-xs text-muted-foreground'
                  dir='ltr'
                >
                  {ord.createdAt}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {orders.length > 100 && (
        <div className='p-3 text-center text-xs text-muted-foreground bg-muted/20 border-t'>
          يتم عرض أول 100 طلب من أصل {orders.length} طلب
        </div>
      )}
    </Card>
  );
}
