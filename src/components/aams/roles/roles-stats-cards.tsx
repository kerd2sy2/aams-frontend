'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';

interface RolesStatsCardsProps {
  total: number;
  system: number;
  custom: number;
  totalPermissionsCount: number;
}

export function RolesStatsCards({
  total,
  system,
  custom,
  totalPermissionsCount
}: RolesStatsCardsProps) {
  return (
    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
      <Card className='border-primary/20 bg-primary/5 shadow-sm'>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-sm font-medium'>إجمالي الأدوار</CardTitle>
          <Icons.key className='text-primary size-5' />
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold'>{total}</div>
          <p className='text-muted-foreground text-xs'>أدوار معرفة في النظام</p>
        </CardContent>
      </Card>

      <Card className='shadow-sm'>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-sm font-medium'>أدوار النظام الأساسية</CardTitle>
          <Icons.shield className='size-5 text-emerald-500' />
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold text-emerald-600 dark:text-emerald-400'>{system}</div>
          <p className='text-muted-foreground text-xs'>مدير عام، مشرف، محاسب، HR</p>
        </CardContent>
      </Card>

      <Card className='shadow-sm'>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-sm font-medium'>الأدوار المخصصة</CardTitle>
          <Icons.userPlus className='size-5 text-blue-500' />
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold text-blue-600 dark:text-blue-400'>{custom}</div>
          <p className='text-muted-foreground text-xs'>تم إنشاؤها وتخصيصها يدوياً</p>
        </CardContent>
      </Card>

      <Card className='shadow-sm'>
        <CardHeader className='flex flex-row items-center justify-between pb-2'>
          <CardTitle className='text-sm font-medium'>الصلاحيات المتاحة</CardTitle>
          <Icons.clipboardCheck className='size-5 text-amber-500' />
        </CardHeader>
        <CardContent>
          <div className='text-2xl font-bold text-amber-600 dark:text-amber-400'>
            {totalPermissionsCount}
          </div>
          <p className='text-muted-foreground text-xs'>صلاحية موزعة على 10 أقسام</p>
        </CardContent>
      </Card>
    </div>
  );
}
