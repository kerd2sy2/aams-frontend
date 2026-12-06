'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Cpu, Database, Layers, Server, Zap } from 'lucide-react';
import type { ServerPerformanceData } from './types';

interface PerformanceKpiSectionProps {
  isOnline: boolean;
  perfData: ServerPerformanceData | null;
  errorMsg: string | null;
  latencyMs: number | null;
}

export function PerformanceKpiSection({
  isOnline,
  perfData,
  errorMsg,
  latencyMs
}: PerformanceKpiSectionProps) {
  return (
    <>
      {/* Live Status Hero Banner */}
      <Card
        className={`border overflow-hidden transition-all ${
          isOnline
            ? 'bg-gradient-to-l from-emerald-500/10 via-background to-background border-emerald-500/30'
            : 'bg-gradient-to-l from-rose-500/10 via-background to-background border-rose-500/30'
        }`}
      >
        <CardContent className='p-6'>
          <div className='flex flex-col md:flex-row items-start md:items-center justify-between gap-4'>
            <div className='flex items-center gap-4'>
              <div
                className={`relative flex items-center justify-center h-12 w-12 rounded-2xl ${
                  isOnline ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-600'
                }`}
              >
                {isOnline ? <Server className='h-6 w-6' /> : <AlertTriangle className='h-6 w-6' />}
                {isOnline && (
                  <span className='absolute -top-1 -right-1 flex h-3.5 w-3.5'>
                    <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75'></span>
                    <span className='relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500'></span>
                  </span>
                )}
              </div>

              <div>
                <div className='flex items-center gap-2'>
                  <h3 className='text-xl font-black'>
                    {isOnline ? 'الخادم متصل ويعمل بكفاءة' : 'تعذر الاتصال بالخادم'}
                  </h3>
                  <Badge
                    variant={isOnline ? 'default' : 'destructive'}
                    className={isOnline ? 'bg-emerald-600' : ''}
                  >
                    {isOnline ? 'Live Online' : 'Offline'}
                  </Badge>
                </div>
                <p className='text-sm text-muted-foreground mt-1'>
                  {perfData?.uptime_string
                    ? `مدة التشغيل المستمر (Uptime): ${perfData.uptime_string}`
                    : errorMsg || 'جارٍ فحص الاتصال بالخادم...'}
                </p>
              </div>
            </div>

            <div className='flex flex-wrap items-center gap-3 text-xs'>
              {perfData?.started_at && (
                <div className='bg-muted/80 px-3 py-1.5 rounded-lg border'>
                  <span className='text-muted-foreground ml-1'>بدء التشغيل:</span>
                  <span className='font-mono font-bold text-foreground'>{perfData.started_at}</span>
                </div>
              )}
              {perfData?.server_time && (
                <div className='bg-muted/80 px-3 py-1.5 rounded-lg border'>
                  <span className='text-muted-foreground ml-1'>توقيت السيرفر:</span>
                  <span className='font-mono font-bold text-foreground'>
                    {perfData.server_time}
                  </span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4 Primary KPI Cards */}
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
        {/* Latency */}
        <Card className='hover:shadow-md transition-shadow'>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-sm font-bold text-muted-foreground'>
              سرعة الاستجابة (Latency)
            </CardTitle>
            <div className='p-2 rounded-lg bg-orange-500/10 text-orange-600'>
              <Zap className='h-4 w-4' />
            </div>
          </CardHeader>
          <CardContent>
            <div className='flex items-baseline gap-2'>
              <span className='text-3xl font-black tracking-tight text-foreground'>
                {latencyMs !== null ? `${latencyMs}` : '-'}
              </span>
              <span className='text-xs font-semibold text-muted-foreground'>ms</span>
              {latencyMs !== null && (
                <Badge
                  variant='outline'
                  className={`mr-auto text-[10px] font-bold ${
                    latencyMs < 180
                      ? 'border-emerald-500 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                      : latencyMs < 480
                        ? 'border-blue-500 text-blue-600 bg-blue-50 dark:bg-blue-950/40'
                        : 'border-amber-500 text-amber-600 bg-amber-50 dark:bg-amber-950/40'
                  }`}
                >
                  {latencyMs < 180 ? 'ممتاز' : latencyMs < 480 ? 'طبيعي (اتصال دولي)' : 'بطيء'}
                </Badge>
              )}
            </div>
            <p className='text-xs text-muted-foreground mt-2'>
              زمن ذهاب وإياب الطلب بين المتصفح والخادم
            </p>
          </CardContent>
        </Card>

        {/* CPU & Architecture */}
        <Card className='hover:shadow-md transition-shadow'>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-sm font-bold text-muted-foreground'>
              أنوية المعالج (CPU)
            </CardTitle>
            <div className='p-2 rounded-lg bg-blue-500/10 text-blue-600'>
              <Cpu className='h-4 w-4' />
            </div>
          </CardHeader>
          <CardContent>
            <div className='flex items-baseline gap-2'>
              <span className='text-3xl font-black tracking-tight text-foreground'>
                {perfData?.cpus || '-'}
              </span>
              <span className='text-xs font-semibold text-muted-foreground'>Cores</span>
              {perfData?.arch && (
                <Badge variant='outline' className='mr-auto text-[10px] font-mono'>
                  {perfData.os} / {perfData.arch}
                </Badge>
              )}
            </div>
            <p className='text-xs text-muted-foreground mt-2'>
              إصدار المحرك: {perfData?.go_version || '-'}
            </p>
          </CardContent>
        </Card>

        {/* Active Goroutines */}
        <Card className='hover:shadow-md transition-shadow'>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-sm font-bold text-muted-foreground'>
              المهام المتزامنة (Goroutines)
            </CardTitle>
            <div className='p-2 rounded-lg bg-violet-500/10 text-violet-600'>
              <Layers className='h-4 w-4' />
            </div>
          </CardHeader>
          <CardContent>
            <div className='flex items-baseline gap-2'>
              <span className='text-3xl font-black tracking-tight text-foreground'>
                {perfData?.goroutines || '-'}
              </span>
              <span className='text-xs font-semibold text-muted-foreground'>Active Threads</span>
            </div>
            <p className='text-xs text-muted-foreground mt-2'>
              عدد العمليات البرمجية قيد التنفيذ اللحظي
            </p>
          </CardContent>
        </Card>

        {/* Database Connections */}
        <Card className='hover:shadow-md transition-shadow'>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-sm font-bold text-muted-foreground'>
              قاعدة البيانات (PostgreSQL)
            </CardTitle>
            <div className='p-2 rounded-lg bg-emerald-500/10 text-emerald-600'>
              <Database className='h-4 w-4' />
            </div>
          </CardHeader>
          <CardContent>
            <div className='flex items-baseline gap-2'>
              <span className='text-3xl font-black tracking-tight text-foreground'>
                {perfData?.database ? perfData.database.open_connections : '-'}
              </span>
              <span className='text-xs font-semibold text-muted-foreground'>Open Pools</span>
              {perfData?.database && (
                <Badge
                  variant='outline'
                  className='mr-auto text-[10px] border-emerald-500 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                >
                  {perfData.database.status}
                </Badge>
              )}
            </div>
            <p className='text-xs text-muted-foreground mt-2'>
              مستخدمة الآن: {perfData?.database?.in_use ?? 0} | في الانتظار:{' '}
              {perfData?.database?.idle ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
