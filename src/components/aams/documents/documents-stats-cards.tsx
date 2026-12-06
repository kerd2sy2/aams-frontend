'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';

interface DocumentsStatsCardsProps {
  totalCount: number;
  expiringCount: number;
  expiredCount: number;
}

export function DocumentsStatsCards({
  totalCount,
  expiringCount,
  expiredCount
}: DocumentsStatsCardsProps) {
  return (
    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
      <Card className='border-emerald-100 bg-emerald-50/40 dark:border-emerald-950/40 dark:bg-emerald-950/20'>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-sm font-medium text-emerald-900 dark:text-emerald-200'>
            إجمالي المستندات
          </CardTitle>
          <Icons.fileText className='h-4 w-4 text-emerald-600' />
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold text-emerald-700 dark:text-emerald-400'>
            {totalCount} <span className='text-sm font-normal text-slate-500'>وثيقة</span>
          </div>
        </CardContent>
      </Card>

      <Card className='border-amber-100 bg-amber-50/40 dark:border-amber-950/40 dark:bg-amber-950/20'>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-sm font-medium text-amber-900 dark:text-amber-200'>
            تنتهي قريباً (&lt; 30 يوم)
          </CardTitle>
          <Icons.clock className='h-4 w-4 text-amber-600' />
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold text-amber-700 dark:text-amber-400'>
            {expiringCount} <span className='text-sm font-normal text-slate-500'>وثيقة</span>
          </div>
        </CardContent>
      </Card>

      <Card className='border-rose-100 bg-rose-50/40 dark:border-rose-950/40 dark:bg-rose-950/20'>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-sm font-medium text-rose-900 dark:text-rose-200'>
            منتهية الصلاحية
          </CardTitle>
          <Icons.warning className='h-4 w-4 text-rose-600' />
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold text-rose-700 dark:text-rose-400'>
            {expiredCount} <span className='text-sm font-normal text-slate-500'>وثيقة</span>
          </div>
        </CardContent>
      </Card>

      <Card className='border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-sm font-medium text-slate-600 dark:text-slate-400'>
            وثائق صالحة وسارية
          </CardTitle>
          <Icons.check className='h-4 w-4 text-slate-500' />
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold text-slate-900 dark:text-slate-100'>
            {totalCount - expiredCount - expiringCount}{' '}
            <span className='text-sm font-normal text-slate-500'>وثيقة</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
