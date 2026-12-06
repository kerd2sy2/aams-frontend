'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { saveDailyReportsBatch } from '@/lib/aams/target-api';
import { cn } from '@/lib/utils';
import { exportKeetaSummaryExcel, parseKeetaExcel } from './parsers';
import { usePlatformReport } from './use-platform-report';
import { ReportDateFilter, ReportSearchInput } from './report-shared-ui';
import { KeetaCaptainsTable, KeetaKpiCards } from './keeta-report-table';
import type { KeetaRow } from './types';

export function KeetaReportView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState<'all' | 'car' | 'bike'>('all');

  const report = usePlatformReport<KeetaRow>({
    platform: 'keeta',
    recordsKey: 'records',
    parseFile: async (file, captainLookup) => {
      const buffer = await file.arrayBuffer();
      return parseKeetaExcel(buffer, captainLookup);
    },
    onFileParsed: (parsedRows, fileDate, fileName) => {
      saveDailyReportsBatch(
        parsedRows.map((r) => ({
          date: r.date || fileDate,
          app: 'KEETA',
          identifier: r.driverId,
          captainName: r.driverNameAr || r.driverNameEn,
          deliveredOrders: r.deliveredTasks,
          totalOrders: r.acceptedTasks,
          onlineDurationStr: r.onlineDurationStr,
          delayedOrders: r.delayedTasks,
          punctualityRate: r.punctualityRate ?? undefined,
          avgDeliveryMinutes: r.avgDeliveryDurationMinutes ?? undefined
        })),
        fileName
      );
    },
    formatSuccessToast: (filesCount, successfulFiles, totalCount) =>
      filesCount === 1
        ? `تم حفظ تقرير كيتا بنجاح (${totalCount} كابتن)`
        : `تم قراءة وحفظ ${successfulFiles} ملفات كيتا بنجاح في قاعدة البيانات (${totalCount} سجل)`,
    emptyErrorToast: 'لم يتم العثور على بيانات صالحة في الملفات المحددة'
  });

  const data = report.records;

  const stats = useMemo(() => {
    const totalDrivers = data.length;
    const totalAccepted = data.reduce((sum, r) => sum + (Number(r.acceptedTasks) || 0), 0);
    const totalDelivered = data.reduce((sum, r) => sum + (Number(r.deliveredTasks) || 0), 0);
    const totalRejected = data.reduce((sum, r) => sum + (Number(r.rejectedTasks) || 0), 0);
    const totalDelayed = data.reduce((sum, r) => sum + (Number(r.delayedTasks) || 0), 0);
    const completionRate = totalAccepted > 0 ? (totalDelivered / totalAccepted) * 100 : 0;

    const driversWithDuration = data.filter(
      (r) =>
        r.avgDeliveryDurationMinutes !== null &&
        r.avgDeliveryDurationMinutes !== undefined &&
        Number(r.avgDeliveryDurationMinutes) > 0
    );
    const avgDuration =
      driversWithDuration.length > 0
        ? driversWithDuration.reduce((sum, r) => sum + Number(r.avgDeliveryDurationMinutes), 0) /
          driversWithDuration.length
        : 0;

    const driversWithPunctuality = data.filter(
      (r) => r.punctualityRate !== null && r.punctualityRate !== undefined
    );
    const avgPunctuality =
      driversWithPunctuality.length > 0
        ? (driversWithPunctuality.reduce((sum, r) => sum + Number(r.punctualityRate), 0) /
            driversWithPunctuality.length) *
          100
        : 0;

    return {
      totalDrivers,
      totalAccepted,
      totalDelivered,
      totalRejected,
      totalDelayed,
      completionRate,
      avgDuration,
      avgPunctuality
    };
  }, [data]);

  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return data.filter((row) => {
      const driverIdStr = String(row.driverId || '').trim();
      const nameEnStr = String(row.driverNameEn || '').toLowerCase();
      const nameArStr = String(row.driverNameAr || '').toLowerCase();
      const mobileStr = String(row.mobile || '').trim();
      const matchSearch =
        !query ||
        driverIdStr.includes(query) ||
        nameEnStr.includes(query) ||
        nameArStr.includes(query) ||
        mobileStr.includes(query);

      const vType = String(row.vehicleType || '').toLowerCase();
      const isCar = vType.includes('car') || vType.includes('سيارة');
      const matchVehicle =
        vehicleFilter === 'all' ? true : vehicleFilter === 'car' ? isCar : !isCar;

      return matchSearch && matchVehicle;
    });
  }, [data, searchTerm, vehicleFilter]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length) report.processFiles(files);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files
      ? Array.from(e.dataTransfer.files).filter(
          (f) => f.name.endsWith('.xlsx') || f.name.endsWith('.xls')
        )
      : [];
    if (!files.length) {
      toast.error('يرجى اختيار ملفات Excel بصيغة .xlsx أو .xls');
      return;
    }
    report.processFiles(files);
  };

  return (
    <PageContainer>
      <div className='space-y-6' dir='rtl'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4'>
          <div className='flex items-center gap-3'>
            <span className='text-3xl'>🛵</span>
            <div>
              <h1 className='text-2xl font-bold tracking-tight text-foreground'>
                تقرير كيتا اليومي
              </h1>
              <p className='text-sm text-muted-foreground'>
                رفع وتحليل تقارير شفتات وأداء كباتن كيتا (Excel) وحساب مؤشرات التسليم والالتزام
              </p>
            </div>
          </div>

          <div className='flex items-center gap-2'>
            <label
              htmlFor='keeta-excel-upload'
              className={cn(
                buttonVariants({ variant: 'default', size: 'sm' }),
                'cursor-pointer gap-1.5 h-8 font-medium bg-emerald-600 hover:bg-emerald-700 text-white'
              )}
            >
              <Upload className='size-3.5' />
              <span>رفع ملفات كيتا (Excel)</span>
            </label>
            <DashboardLink
              href='/dashboard/identifiers'
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 gap-1.5')}
            >
              <span>سجل المعرفات</span>
            </DashboardLink>
            {data.length > 0 && (
              <Button
                variant='outline'
                size='sm'
                onClick={() => exportKeetaSummaryExcel(data, report.reportDate)}
                className='h-8 gap-1.5'
              >
                <Download className='size-3.5' />
                <span>تصدير (Excel)</span>
              </Button>
            )}
          </div>
        </div>

        <Card
          className='border-dashed border-2 bg-muted/20 hover:bg-muted/30 transition-colors'
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <CardContent className='flex flex-col items-center justify-center p-8 text-center'>
            <div className='p-4 rounded-full bg-emerald-500/10 text-emerald-600 mb-3'>
              <FileSpreadsheet className='h-8 w-8' />
            </div>
            <h3 className='font-semibold text-lg mb-1'>
              اسحب وأفلت تقارير كيتا (Excel) هنا (ملف واحد أو عدة ملفات)
            </h3>
            <p className='text-sm text-muted-foreground mb-4 max-w-md'>
              يدعم رفع أكثر من ملف في وقت واحد، حيث يتم حفظ كل ملف بتاريخه تلقائياً في قاعدة البيانات
            </p>
            <div className='flex items-center gap-3'>
              <input
                id='keeta-excel-upload'
                type='file'
                accept='.xlsx, .xls'
                multiple
                className='hidden'
                onChange={handleFileUpload}
                disabled={report.loading}
              />
              <label
                htmlFor='keeta-excel-upload'
                className='inline-flex items-center justify-center rounded-md font-medium transition-colors px-4 py-2 text-sm cursor-pointer gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
              >
                <Upload className='h-4 w-4' />
                <span>
                  {report.loading ? 'جاري التحميل والمعالجة...' : 'اختر ملف أو عدة ملفات من جهازك'}
                </span>
              </label>
            </div>

            {report.fileName && (
              <div className='mt-4 flex flex-wrap items-center justify-center gap-2 text-xs bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-3.5 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800'>
                <FileSpreadsheet className='h-3.5 w-3.5' />
                <span>
                  الملف الحالي: <strong>{report.fileName}</strong>
                </span>
                {report.reportDate && <span>(تاريخ: {report.reportDate})</span>}
                <span>({data.length} كابتن)</span>
                <Badge className='bg-emerald-600 text-white text-[10px] py-0 px-1.5 gap-1'>
                  <CheckCircle2 className='size-2.5' />
                  <span>محفوظ في الداتابيز</span>
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {data.length > 0 && <KeetaKpiCards stats={stats} />}

        {data.length > 0 && (
          <Card>
            <CardHeader className='p-4 border-b'>
              <div className='flex flex-col md:flex-row items-center justify-between gap-4'>
                <div>
                  <CardTitle className='text-lg'>سجل أداء كباتن كيتا في الشفت</CardTitle>
                  <CardDescription>
                    عرض تفصيلي لكل كابتن مع صورته وساعات الاتصال والمهام المكتملة ومعدلات التأخير
                  </CardDescription>
                </div>

                <div className='flex flex-wrap items-center gap-2 w-full md:w-auto'>
                  <ReportDateFilter
                    availableDates={report.availableDates}
                    selectedDateFilter={report.selectedDateFilter}
                    onChange={report.handleDateFilterChange}
                  />
                  <div className='flex items-center bg-muted p-1 rounded-lg'>
                    <Button
                      variant={vehicleFilter === 'all' ? 'default' : 'ghost'}
                      size='sm'
                      onClick={() => setVehicleFilter('all')}
                      className='text-xs h-7'
                    >
                      الكل ({data.length})
                    </Button>
                    <Button
                      variant={vehicleFilter === 'car' ? 'default' : 'ghost'}
                      size='sm'
                      onClick={() => setVehicleFilter('car')}
                      className='text-xs h-7'
                    >
                      سيارات
                    </Button>
                    <Button
                      variant={vehicleFilter === 'bike' ? 'default' : 'ghost'}
                      size='sm'
                      onClick={() => setVehicleFilter('bike')}
                      className='text-xs h-7'
                    >
                      دراجات
                    </Button>
                  </div>
                  <ReportSearchInput
                    value={searchTerm}
                    onChange={setSearchTerm}
                    placeholder='بحث بالمعرف أو الاسم أو الجوال...'
                    className='relative w-full md:w-60'
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className='p-0'>
              <KeetaCaptainsTable rows={filteredData} captainLookup={report.captainLookup} />
            </CardContent>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
