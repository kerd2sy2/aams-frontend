'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Upload, Users } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { saveDailyReportsBatch } from '@/lib/aams/target-api';
import { cn } from '@/lib/utils';
import { parseNinjaCsv } from './parsers';
import { usePlatformReport } from './use-platform-report';
import { ReportDateFilter, ReportSearchInput } from './report-shared-ui';
import { NinjaCaptainsTable, NinjaKpiCards, NinjaOrdersTable } from './ninja-report-tables';
import type { CaptainSummary, NinjaOrderRecord } from './types';

export function NinjaReportView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DELIVERED' | 'CANCELED'>('ALL');
  const [viewMode, setViewMode] = useState<'CAPTAINS' | 'ORDERS'>('CAPTAINS');

  const report = usePlatformReport<NinjaOrderRecord>({
    platform: 'ninja',
    recordsKey: 'orders',
    parseFile: async (file) => {
      const text = await file.text();
      return parseNinjaCsv(text);
    },
    formatSuccessToast: (filesCount, successfulFiles, totalCount) =>
      filesCount === 1
        ? `تم حفظ تقرير نينجا بنجاح في قاعدة البيانات (${totalCount} طلب)`
        : `تم قراءة وحفظ ${successfulFiles} ملفات نينجا بنجاح (${totalCount} طلب)`,
    emptyErrorToast: 'لم يتم العثور على بيانات كافية في الملفات المحددة'
  });

  const orders = report.records;

  const captainsSummary = useMemo(() => {
    const map = new Map<string, CaptainSummary>();
    orders.forEach((ord) => {
      const cId = ord.captainId || 'Unknown';
      const info = report.captainLookup(cId, ord.captainName);
      const existing = map.get(cId) || {
        captainId: cId,
        captainNameAr: info.captainNameAr,
        captainNameEn: info.captainNameEn,
        displayName: info.displayName,
        avatar: info.avatar,
        mobile: info.mobile,
        employeeName: info.employeeName,
        isLinked: info.isLinked,
        avatarFallback: info.avatarFallback,
        totalOrders: 0,
        deliveredOrders: 0,
        canceledOrders: 0,
        avgTimeMinutes: 0,
        totalDistanceKm: 0,
        avgDistanceKm: 0
      };
      existing.totalOrders += 1;
      if (ord.status === 'DELIVERED') existing.deliveredOrders += 1;
      else if (ord.status === 'CANCELED') existing.canceledOrders += 1;
      existing.totalDistanceKm += ord.totalDistanceKm;
      existing.avgTimeMinutes += ord.totalTimeMinutes;
      map.set(cId, existing);
    });

    const list = Array.from(map.values()).map((cap) => {
      const delivered = cap.deliveredOrders || 1;
      return {
        ...cap,
        avgTimeMinutes: +(cap.avgTimeMinutes / delivered).toFixed(1),
        totalDistanceKm: +cap.totalDistanceKm.toFixed(1),
        avgDistanceKm: +(cap.totalDistanceKm / delivered).toFixed(1)
      };
    });

    if (orders.length > 0 && report.reportDate) {
      saveDailyReportsBatch(
        list.map((c) => ({
          date: report.reportDate,
          app: 'NINJA',
          identifier: c.captainId,
          captainName: c.captainNameAr || c.captainNameEn || c.displayName,
          deliveredOrders: c.deliveredOrders,
          totalOrders: c.totalOrders,
          totalDistanceKm: c.totalDistanceKm,
          avgDeliveryMinutes: c.avgTimeMinutes
        })),
        report.fileName
      );
    }

    return list.sort((a, b) => b.deliveredOrders - a.deliveredOrders);
  }, [orders, report.captainLookup, report.reportDate, report.fileName]);

  const deliveredOrdersCount = orders.filter((o) => o.status === 'DELIVERED').length;
  const canceledOrdersCount = orders.filter((o) => o.status === 'CANCELED').length;
  const totalDeliveredDistance = orders
    .filter((o) => o.status === 'DELIVERED')
    .reduce((acc, o) => acc + o.totalDistanceKm, 0);
  const avgDistancePerOrder =
    deliveredOrdersCount > 0 ? (totalDeliveredDistance / deliveredOrdersCount).toFixed(2) : '0';
  const totalDeliveredTime = orders
    .filter((o) => o.status === 'DELIVERED')
    .reduce((acc, o) => acc + o.totalTimeMinutes, 0);
  const avgTimePerOrder =
    deliveredOrdersCount > 0 ? (totalDeliveredTime / deliveredOrdersCount).toFixed(1) : '0';

  const filteredCaptains = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return captainsSummary;
    return captainsSummary.filter(
      (cap) =>
        cap.captainId.toLowerCase().includes(q) ||
        (cap.captainNameAr && cap.captainNameAr.toLowerCase().includes(q)) ||
        (cap.captainNameEn && cap.captainNameEn.toLowerCase().includes(q)) ||
        (cap.displayName && cap.displayName.toLowerCase().includes(q)) ||
        (cap.employeeName && cap.employeeName.toLowerCase().includes(q))
    );
  }, [captainsSummary, searchQuery]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return orders.filter((ord) => {
      if (statusFilter !== 'ALL' && ord.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ord.captainId.toLowerCase().includes(q) ||
        ord.orderId.toLowerCase().includes(q) ||
        ord.captainName.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length) report.processFiles(files);
  };

  return (
    <PageContainer
      pageTitle='تقرير نينجا اليومي'
      pageDescription='استيراد وتحليل تقارير طلبات نينجا اليومية بصيغة CSV، تفريغ أوردرات الكباتن، تدقيق الكيلومترات، وسرعة التوصيل'
      pageHeaderAction={
        <div className='flex items-center gap-2'>
          <input
            id='ninja-csv-upload'
            type='file'
            accept='.csv,text/csv'
            multiple
            className='hidden'
            onChange={handleFileUpload}
          />
          <label
            htmlFor='ninja-csv-upload'
            className={cn(
              buttonVariants({ variant: 'default', size: 'sm' }),
              'cursor-pointer gap-1.5 h-8 font-medium'
            )}
          >
            <Upload className='size-3.5' />
            <span>رفع ملفات CSV نينجا</span>
          </label>
          <DashboardLink
            href='/dashboard/identifiers'
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 gap-1.5')}
          >
            <span>سجل المعرفات</span>
          </DashboardLink>
        </div>
      }
    >
      <div className='space-y-6'>
        <Card className='border-primary/20 bg-primary/5'>
          <CardContent className='p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4'>
            <div className='flex items-center gap-3'>
              <div className='bg-primary/20 text-primary p-2.5 rounded-xl shrink-0'>
                <FileSpreadsheet className='size-6' />
              </div>
              <div>
                <h3 className='font-bold text-sm text-foreground flex items-center gap-2'>
                  <span>تقرير تشغيل نينجا</span>
                  {report.fileName && (
                    <Badge variant='outline' className='font-mono text-xs font-normal'>
                      {report.fileName}
                    </Badge>
                  )}
                  {report.reportDate && (
                    <Badge className='bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 border-emerald-600/20 text-[10px] gap-1'>
                      <CheckCircle2 className='size-3' />
                      <span>محفوظ في قاعدة البيانات</span>
                    </Badge>
                  )}
                </h3>
                <p className='text-xs text-muted-foreground mt-0.5'>
                  {report.reportDate
                    ? `تاريخ بيانات التقرير: ${report.reportDate} · تم حفظ الطلبات بالكامل في قاعدة البيانات ومطابقتها بالتاريخ الفعلي`
                    : 'قم برفع ملف أو عدة ملفات CSV صادرة من منصة نينجا ليتم حفظها تلقائياً في قاعدة البيانات وتفريغ إحصائيات الكباتن والطلبات'}
                </p>
              </div>
            </div>

            <div className='flex items-center gap-2 self-end sm:self-center'>
              <label
                htmlFor='ninja-csv-upload'
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'cursor-pointer gap-1.5 text-xs h-8'
                )}
              >
                <Upload className='size-3.5' />
                <span>اختر ملف أو عدة ملفات</span>
              </label>
            </div>
          </CardContent>
        </Card>

        <NinjaKpiCards
          totalOrdersCount={orders.length}
          deliveredOrdersCount={deliveredOrdersCount}
          canceledOrdersCount={canceledOrdersCount}
          totalCaptainsCount={captainsSummary.length}
          avgDistancePerOrder={avgDistancePerOrder}
          avgTimePerOrder={avgTimePerOrder}
        />

        <div className='flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b pb-3'>
          <div className='flex items-center gap-1.5'>
            <Button
              size='sm'
              variant={viewMode === 'CAPTAINS' ? 'default' : 'outline'}
              className='h-8 text-xs font-medium gap-1'
              onClick={() => setViewMode('CAPTAINS')}
            >
              <Users className='size-3.5' />
              <span>إحصائيات الكباتن ({captainsSummary.length})</span>
            </Button>
            <Button
              size='sm'
              variant={viewMode === 'ORDERS' ? 'default' : 'outline'}
              className='h-8 text-xs font-medium gap-1'
              onClick={() => setViewMode('ORDERS')}
            >
              <FileSpreadsheet className='size-3.5' />
              <span>قائمة الطلبات بالتفصيل ({orders.length})</span>
            </Button>
          </div>

          <div className='flex items-center gap-2'>
            <ReportDateFilter
              availableDates={report.availableDates}
              selectedDateFilter={report.selectedDateFilter}
              onChange={report.handleDateFilterChange}
            />
            {viewMode === 'ORDERS' && (
              <Select
                value={statusFilter}
                onValueChange={(val) =>
                  setStatusFilter((val || 'ALL') as 'ALL' | 'DELIVERED' | 'CANCELED')
                }
              >
                <SelectTrigger className='h-8 w-28 text-xs'>
                  <SelectValue placeholder='حالة الطلب' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='ALL'>جميع الحالات</SelectItem>
                  <SelectItem value='DELIVERED'>تم التوصيل</SelectItem>
                  <SelectItem value='CANCELED'>ملغي</SelectItem>
                </SelectContent>
              </Select>
            )}
            <ReportSearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder='بحث برقم المعرف أو الطلب...'
            />
          </div>
        </div>

        {orders.length === 0 ? (
          <Card className='py-16 text-center border-dashed'>
            <CardContent className='flex flex-col items-center justify-center space-y-3'>
              <div className='p-3 bg-muted rounded-full text-muted-foreground'>
                <Upload className='size-8' />
              </div>
              <h3 className='font-bold text-base text-foreground'>لا توجد بيانات معروضة حالياً</h3>
              <p className='text-xs text-muted-foreground max-w-sm'>
                يرجى الضغط على زر &quot;رفع ملفات CSV نينجا&quot; في أعلى الصفحة لاختيار ملف أو عدة
                ملفات وتفريغها وحفظها في قاعدة البيانات فوراً.
              </p>
              <label
                htmlFor='ninja-csv-upload'
                className={cn(
                  buttonVariants({ variant: 'default', size: 'sm' }),
                  'cursor-pointer mt-2'
                )}
              >
                اختيار ملفات التقارير
              </label>
            </CardContent>
          </Card>
        ) : viewMode === 'CAPTAINS' ? (
          <NinjaCaptainsTable captains={filteredCaptains} />
        ) : (
          <NinjaOrdersTable orders={filteredOrders} captainLookup={report.captainLookup} />
        )}
      </div>
    </PageContainer>
  );
}
