'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  ArrowUpRight,
  Database,
  HardDrive,
  Radio,
  Server,
  ShieldCheck,
  XCircle
} from 'lucide-react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import type { PingHistoryItem, ServerPerformanceData } from './types';

interface PerformanceDetailsPanelsProps {
  perfData: ServerPerformanceData | null;
  memoryUsagePct: number;
  pingHistory: PingHistoryItem[];
}

export function PerformanceDetailsPanels({
  perfData,
  memoryUsagePct,
  pingHistory
}: PerformanceDetailsPanelsProps) {
  return (
    <>
      {/* Detailed Panels: Memory & Database Breakdown */}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        {/* Memory Consumption Panel */}
        <Card>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <HardDrive className='h-5 w-5 text-orange-500' />
                <CardTitle className='text-base font-bold'>استهلاك الذاكرة (Memory Usage)</CardTitle>
              </div>
              <Badge variant='secondary' className='font-mono text-xs'>
                {memoryUsagePct}% محجوز
              </Badge>
            </div>
            <CardDescription>
              توزيع استهلاك ذاكرة الـ RAM للبرنامج مقارنة بما تم طلبه من نظام التشغيل
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-5'>
            <div className='space-y-2'>
              <div className='flex justify-between text-xs font-bold'>
                <span>
                  الذاكرة الفعالة (Heap In-Use): {perfData?.memory?.heap_inuse_mb ?? 0} MB
                </span>
                <span className='text-muted-foreground'>
                  من أصل {perfData?.memory?.sys_mb ?? 0} MB محجوزة
                </span>
              </div>
              <Progress value={memoryUsagePct} className='h-2.5 bg-muted' />
            </div>

            <div className='grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2'>
              <div className='bg-muted/40 p-3 rounded-xl border'>
                <span className='text-[11px] text-muted-foreground font-medium block'>
                  الذاكرة النشطة (Alloc)
                </span>
                <span className='text-base font-black text-foreground'>
                  {perfData?.memory?.alloc_mb ?? 0} MB
                </span>
              </div>

              <div className='bg-muted/40 p-3 rounded-xl border'>
                <span className='text-[11px] text-muted-foreground font-medium block'>
                  إجمالي التخصيص (Total Alloc)
                </span>
                <span className='text-base font-black text-foreground'>
                  {perfData?.memory?.total_alloc_mb ?? 0} MB
                </span>
              </div>

              <div className='bg-muted/40 p-3 rounded-xl border'>
                <span className='text-[11px] text-muted-foreground font-medium block'>
                  ذاكرة النظام (Sys Memory)
                </span>
                <span className='text-base font-black text-foreground'>
                  {perfData?.memory?.sys_mb ?? 0} MB
                </span>
              </div>

              <div className='bg-muted/40 p-3 rounded-xl border'>
                <span className='text-[11px] text-muted-foreground font-medium block'>
                  Heap Alloc
                </span>
                <span className='text-base font-black text-foreground'>
                  {perfData?.memory?.heap_alloc_mb ?? 0} MB
                </span>
              </div>

              <div className='bg-muted/40 p-3 rounded-xl border'>
                <span className='text-[11px] text-muted-foreground font-medium block'>
                  Heap In-Use
                </span>
                <span className='text-base font-black text-foreground'>
                  {perfData?.memory?.heap_inuse_mb ?? 0} MB
                </span>
              </div>

              <div className='bg-muted/40 p-3 rounded-xl border'>
                <span className='text-[11px] text-muted-foreground font-medium block'>
                  دورات تنظيف GC
                </span>
                <span className='text-base font-black text-foreground'>
                  {perfData?.memory?.num_gc ?? 0} دورة
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Database Pool & Diagnostics Panel */}
        <Card>
          <CardHeader>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <Database className='h-5 w-5 text-emerald-500' />
                <CardTitle className='text-base font-bold'>
                  مجمع اتصالات قاعدة البيانات (DB Pool)
                </CardTitle>
              </div>
              <Badge
                variant='outline'
                className='border-emerald-500 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-xs'
              >
                {perfData?.database?.status || 'Online'}
              </Badge>
            </div>
            <CardDescription>
              مراقبة اتصالات PostgreSQL المفتوحة، المستخدمة في الاستعلامات، والخاملة
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='grid grid-cols-2 gap-3'>
              <div className='bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/20'>
                <span className='text-xs text-muted-foreground block mb-1 font-medium'>
                  الاتصالات المفتوحة (Open)
                </span>
                <span className='text-2xl font-black text-emerald-600'>
                  {perfData?.database?.open_connections ?? 0}
                </span>
                <span className='text-[11px] text-muted-foreground block mt-1'>
                  جاهزة ومتاحة في الـ Pool
                </span>
              </div>

              <div className='bg-blue-500/5 p-4 rounded-xl border border-blue-500/20'>
                <span className='text-xs text-muted-foreground block mb-1 font-medium'>
                  قيد التنفيذ (In-Use)
                </span>
                <span className='text-2xl font-black text-blue-600'>
                  {perfData?.database?.in_use ?? 0}
                </span>
                <span className='text-[11px] text-muted-foreground block mt-1'>
                  تنفذ استعلامات حالياً
                </span>
              </div>

              <div className='bg-muted/40 p-3 rounded-xl border'>
                <span className='text-xs text-muted-foreground block mb-1 font-medium'>
                  اتصالات خاملة (Idle)
                </span>
                <span className='text-xl font-bold text-foreground'>
                  {perfData?.database?.idle ?? 0}
                </span>
              </div>

              <div className='bg-muted/40 p-3 rounded-xl border'>
                <span className='text-xs text-muted-foreground block mb-1 font-medium'>
                  مرات الانتظار (Wait Count)
                </span>
                <span className='text-xl font-bold text-foreground'>
                  {perfData?.database?.wait_count ?? 0}
                </span>
              </div>
            </div>

            {/* Ping History mini list */}
            <div className='border-t pt-4'>
              <span className='text-xs font-bold text-muted-foreground block mb-2'>
                سجل الفحوصات اللحظية (Recent Pings):
              </span>
              {pingHistory.length === 0 ? (
                <p className='text-xs text-muted-foreground'>لا توجد فحوصات سابقة بعد.</p>
              ) : (
                <div className='flex flex-wrap gap-2'>
                  {pingHistory.map((item) => (
                    <div
                      key={item.id}
                      className='flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/60 border text-[11px] font-mono'
                    >
                      <Radio className='h-3 w-3 text-emerald-500' />
                      <span>{item.latencyMs}ms</span>
                      <span className='text-muted-foreground text-[10px]'>({item.time})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Admin Navigation & Tools */}
      <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
        <DashboardLink href='/dashboard/errors'>
          <Card className='hover:border-orange-500/50 hover:shadow-md transition-all cursor-pointer h-full'>
            <CardContent className='p-4 flex items-center justify-between'>
              <div className='flex items-center gap-3'>
                <div className='p-2 rounded-lg bg-rose-500/10 text-rose-600'>
                  <XCircle className='h-5 w-5' />
                </div>
                <div>
                  <h4 className='font-bold text-sm'>سجل الأخطاء (Error Logs)</h4>
                  <p className='text-xs text-muted-foreground'>
                    متابعة استثناءات API ومشاكل الشبكة
                  </p>
                </div>
              </div>
              <ArrowUpRight className='h-4 w-4 text-muted-foreground' />
            </CardContent>
          </Card>
        </DashboardLink>

        <DashboardLink href='/dashboard/audit-logs'>
          <Card className='hover:border-orange-500/50 hover:shadow-md transition-all cursor-pointer h-full'>
            <CardContent className='p-4 flex items-center justify-between'>
              <div className='flex items-center gap-3'>
                <div className='p-2 rounded-lg bg-blue-500/10 text-blue-600'>
                  <ShieldCheck className='h-5 w-5' />
                </div>
                <div>
                  <h4 className='font-bold text-sm'>سجل العمليات والرقابة</h4>
                  <p className='text-xs text-muted-foreground'>متابعة تحركات المشرفين والمديرين</p>
                </div>
              </div>
              <ArrowUpRight className='h-4 w-4 text-muted-foreground' />
            </CardContent>
          </Card>
        </DashboardLink>

        <DashboardLink href='/dashboard/settings'>
          <Card className='hover:border-orange-500/50 hover:shadow-md transition-all cursor-pointer h-full'>
            <CardContent className='p-4 flex items-center justify-between'>
              <div className='flex items-center gap-3'>
                <div className='p-2 rounded-lg bg-amber-500/10 text-amber-600'>
                  <Server className='h-5 w-5' />
                </div>
                <div>
                  <h4 className='font-bold text-sm'>إعدادات النظام العامة</h4>
                  <p className='text-xs text-muted-foreground'>
                    إدارة الفروع والشعار وضوابط النظام
                  </p>
                </div>
              </div>
              <ArrowUpRight className='h-4 w-4 text-muted-foreground' />
            </CardContent>
          </Card>
        </DashboardLink>
      </div>
    </>
  );
}
