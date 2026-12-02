'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableFooter
} from '@/components/ui/table';
import { TableSkeleton } from '@/components/aams/skeletons';
import { Icons } from '@/components/icons';
import { reportApi, settingsApi } from '@/lib/aams/services';
import type { DailyReportResponse, DailyEmployeeRow } from '@/types/aams';
import { QRCodeImage } from '@/components/aams/employee-codes';
import { Printer, Calendar, TrendingUp, Route, Fuel, Users, Building2, Layers } from 'lucide-react';

function formatArabicDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isToday(dateStr: string): boolean {
  const today = formatDateInput(new Date());
  return dateStr === today;
}

async function downloadExcelFile(url: string, filename: string): Promise<void> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  });
  if (!res.ok) throw new Error('فشل التحميل');
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(objectUrl);
}

function getInitialReportDate(): string {
  const now = new Date();
  if (now.getHours() < 10) {
    const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return formatDateInput(y);
  }
  return formatDateInput(now);
}

export default function DailyReportPage() {
  const [selectedDate, setSelectedDate] = useState<string>(() => getInitialReportDate());
  const [isDownloading, setIsDownloading] = useState(false);

  const { data, isLoading, isFetching } = useQuery<DailyReportResponse>({
    queryKey: ['daily-report', selectedDate],
    queryFn: () => reportApi.getDailyReport(selectedDate),
    refetchInterval: isToday(selectedDate) ? 60_000 : false
  });

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => settingsApi.getPublic(),
    staleTime: 10 * 60 * 1000
  });

  const brandName = settings?.site_name || 'AAMS LOGISTICS';
  const brandLogo = settings?.logo_url || '/logo.png';

  const goToPrevDay = () => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() - 1);
    setSelectedDate(formatDateInput(d));
  };

  const goToNextDay = () => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + 1);
    setSelectedDate(formatDateInput(d));
  };

  const goToToday = () => setSelectedDate(formatDateInput(new Date()));

  const downloadExcel = async () => {
    setIsDownloading(true);
    try {
      await downloadExcelFile(
        `/api/v1/reports/daily/export?date=${encodeURIComponent(selectedDate)}`,
        `التقرير_اليومي_${selectedDate}.xlsx`
      );
    } catch {
      // silent
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    setTimeout(() => {
      window.print();
    }, 10);
  };

  // Direct scannable URL to immediately open this supervisor daily report
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const directReportUrl = `${origin}/dashboard/daily-report?date=${selectedDate}`;

  // Safe data normalization: supports both rows & employees from backend
  const rows: DailyEmployeeRow[] = (
    data?.rows ||
    (data as unknown as { employees?: DailyEmployeeRow[] })?.employees ||
    []
  ).map((r: any) => ({
    employee_id: r.employee_id || '',
    employee_name: r.employee_name || '',
    branch_name: r.branch_name || '',
    app_type: r.app_type || '',
    app_name: r.app_name || '',
    sessions_count: r.sessions_count ?? 1,
    total_km: Number(r.total_km ?? r.distance ?? 0),
    total_orders: Number(r.total_orders ?? r.orders_count ?? 0),
    total_fuel: Number(r.total_fuel ?? r.fuel_cost ?? 0)
  }));

  const appSummaries = data?.app_summaries || [];
  const totalOrders = data?.total_orders ?? rows.reduce((acc, r) => acc + r.total_orders, 0);
  const totalKM = data?.total_km ?? rows.reduce((acc, r) => acc + r.total_km, 0);
  const totalFuel = data?.total_fuel ?? rows.reduce((acc, r) => acc + r.total_fuel, 0);
  const totalSessions = rows.reduce((acc, r) => acc + (r.sessions_count || 1), 0);

  return (
    <PageContainer
      pageTitle='التقرير اليومي'
      pageHeaderAction={
        <div className='no-print flex flex-wrap items-center gap-2'>
          <div className='bg-card border-border flex items-center gap-1 rounded-xl border p-1'>
            <Button
              variant='ghost'
              size='icon-sm'
              onClick={goToPrevDay}
              aria-label='اليوم السابق'
              title='اليوم السابق'
            >
              <Icons.chevronRight className='size-4' />
            </Button>

            <input
              type='date'
              value={selectedDate}
              max={formatDateInput(new Date())}
              onChange={(e) => setSelectedDate(e.target.value)}
              className='min-w-[130px] rounded-lg bg-transparent px-2 py-1 text-center text-sm font-bold focus:outline-none'
            />

            <Button
              variant='ghost'
              size='icon-sm'
              onClick={goToNextDay}
              disabled={isToday(selectedDate)}
              aria-label='اليوم التالي'
              title='اليوم التالي'
            >
              <Icons.chevronLeft className='size-4' />
            </Button>
          </div>

          {!isToday(selectedDate) && (
            <Button
              variant='outline'
              size='sm'
              onClick={goToToday}
              className='text-xs font-bold whitespace-nowrap'
            >
              اليوم
            </Button>
          )}

          <Button onClick={handlePrint} variant='outline' className='gap-1.5 text-xs font-bold'>
            <Printer className='size-4' />
            طباعة
          </Button>

          {rows.length > 0 && (
            <Button
              onClick={downloadExcel}
              disabled={isDownloading}
              variant='brand'
              className='gap-1.5 text-xs font-bold'
            >
              {isDownloading ? (
                <Icons.spinner className='size-4 animate-spin' />
              ) : (
                <Icons.download className='size-4' />
              )}
              Excel
            </Button>
          )}
        </div>
      }
    >
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          @page {
            size: A4 portrait;
            margin: 10mm 8mm;
          }
          body {
            background: white !important;
            color: black !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .daily-report-wrapper {
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
          }
          .print-border {
            border: 1px solid #cbd5e1 !important;
          }
        }
      `}</style>

      {/* Clean Screen Container (Official Print Header appears on Print only) */}
      <div className='daily-report-wrapper relative space-y-4' dir='rtl'>
        {/* Print-only Subtle Watermark */}
        {brandLogo && (
          <div className='pointer-events-none absolute inset-0 z-0 hidden items-center justify-center overflow-hidden print:flex'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={brandLogo}
              alt='Watermark'
              className='h-80 w-80 select-none object-contain opacity-[0.04] grayscale contrast-125'
            />
          </div>
        )}

        <div className='relative z-10 space-y-4'>
          {/* Official Executive Header Banner — Print Only (zero clutter on screen) */}
          <div className='hidden rounded-xl border border-border bg-[#212121] p-4 text-white print:block'>
            <div className='flex items-center justify-between gap-4'>
              <div className='flex items-center gap-3.5 text-start'>
                {brandLogo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={brandLogo}
                    alt={brandName}
                    className='h-12 w-auto max-w-[50px] shrink-0 rounded-xl bg-white/10 p-1 object-contain'
                  />
                )}
                <div>
                  <h1 className='text-lg font-black tracking-wide text-white'>{brandName}</h1>
                  <div className='mt-1 flex items-center gap-2'>
                    <span className='rounded-full border border-[#ff8d4c]/40 bg-[#ff8d4c]/15 px-2.5 py-0.5 text-xs font-bold text-[#ff8d4c]'>
                      تقرير المشرف اليومي
                    </span>
                    <span className='flex items-center gap-1 text-xs font-medium text-white/75'>
                      <Calendar className='size-3.5 text-[#ff8d4c]' />
                      {formatArabicDate(selectedDate)}
                    </span>
                  </div>
                </div>
              </div>

              <div className='flex shrink-0 items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 p-2'>
                <div className='rounded-lg bg-white p-1'>
                  <QRCodeImage value={directReportUrl} size={52} />
                </div>
                <div className='pe-1 text-start leading-tight'>
                  <span className='block font-mono text-[10px] text-white/75'>
                    DATE: {selectedDate}
                  </span>
                  <span className='block font-mono text-[9px] font-bold text-[#ff8d4c]'>
                    DAILY SHIFT REPORT
                  </span>
                </div>
              </div>
            </div>
          </div>

          {isLoading || isFetching ? (
            <TableSkeleton rows={6} />
          ) : !data || rows.length === 0 ? (
            <Card className='border-dashed p-10 text-center'>
              <CardContent className='space-y-1.5 p-0 text-muted-foreground'>
                <Calendar className='mx-auto size-8 text-muted-foreground/40' />
                <p className='text-sm font-bold text-foreground'>
                  لا توجد بيانات دوام مسجلة لهذا اليوم
                </p>
                <p className='font-mono text-xs text-muted-foreground'>{selectedDate}</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Compact Inline Summary Strip — zero bulky cards */}
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm'>
                <div className='flex flex-wrap items-center gap-x-6 gap-y-2'>
                  <div className='flex items-center gap-2'>
                    <TrendingUp className='size-4 text-emerald-600 dark:text-emerald-400' />
                    <span className='text-xs font-semibold text-muted-foreground'>الطلبات</span>
                    <span className='font-mono text-sm font-black tabular-nums text-foreground'>
                      {totalOrders.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className='flex items-center gap-2'>
                    <Route className='size-4 text-purple-600 dark:text-purple-400' />
                    <span className='text-xs font-semibold text-muted-foreground'>المسافة</span>
                    <span className='font-mono text-sm font-black tabular-nums text-foreground'>
                      {totalKM.toFixed(1)} <span className='text-xs font-medium text-muted-foreground'>كم</span>
                    </span>
                  </div>
                  <div className='flex items-center gap-2'>
                    <Fuel className='size-4 text-[#e15200]' />
                    <span className='text-xs font-semibold text-muted-foreground'>الوقود</span>
                    <span className='font-mono text-sm font-black tabular-nums text-foreground'>
                      {totalFuel.toFixed(2)} <span className='text-xs font-medium text-muted-foreground'>ر.س</span>
                    </span>
                  </div>
                  <div className='flex items-center gap-2'>
                    <Users className='size-4 text-foreground' />
                    <span className='text-xs font-semibold text-muted-foreground'>المناديب</span>
                    <span className='font-mono text-sm font-black tabular-nums text-foreground'>
                      {rows.length}
                    </span>
                  </div>
                </div>
                <span className='text-xs font-semibold text-muted-foreground'>
                  {formatArabicDate(selectedDate)}
                </span>
              </div>

              {/* Main Employees Table */}
              <Card className='overflow-hidden border border-border py-0 shadow-none'>
                <CardHeader className='py-3.5 px-4 bg-muted/40 border-b border-border flex flex-row items-center justify-between'>
                  <CardTitle className='text-sm font-bold flex items-center gap-2'>
                    <Users className='size-4 text-primary' />
                    تفاصيل دوام المناديب ({rows.length} مندوب)
                  </CardTitle>
                </CardHeader>
                <CardContent className='p-0'>
                  <div className='overflow-x-auto'>
                    <Table>
                      <TableHeader className='bg-muted/20'>
                        <TableRow>
                          <TableHead className='font-bold text-xs'>الموظف</TableHead>
                          <TableHead className='font-bold text-xs text-center'>الفرع</TableHead>
                          <TableHead className='font-bold text-xs text-center'>التطبيق</TableHead>
                          <TableHead className='font-bold text-xs text-center'>
                            الكيلومترات
                          </TableHead>
                          <TableHead className='font-bold text-xs text-center'>الطلبات</TableHead>
                          <TableHead className='font-bold text-xs text-center'>الوقود</TableHead>
                          <TableHead className='font-bold text-xs text-center'>الشفتات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((row, idx) => (
                          <TableRow
                            key={`${row.employee_id}-${row.app_type || 'none'}-${row.branch_name || ''}-${idx}`}
                            className='hover:bg-muted/30'
                          >
                            <TableCell className='font-bold text-sm text-foreground'>
                              {row.employee_name}
                            </TableCell>
                            <TableCell className='text-center'>
                              {row.branch_name ? (
                                <Badge variant='outline' className='text-[10px] font-semibold'>
                                  <Building2 className='size-2.5 mr-1 text-muted-foreground inline' />
                                  {row.branch_name}
                                </Badge>
                              ) : (
                                '-'
                              )}
                            </TableCell>
                            <TableCell className='text-center'>
                              <span className='bg-primary/10 text-primary border border-primary/20 rounded-md px-2 py-0.5 text-xs font-bold'>
                                {row.app_name || row.app_type || '—'}
                              </span>
                            </TableCell>
                            <TableCell className='text-center font-mono tabular-nums text-sm'>
                              {row.total_km.toFixed(1)} كم
                            </TableCell>
                            <TableCell className='text-center font-mono tabular-nums font-black text-sm text-emerald-600 dark:text-emerald-400'>
                              {row.total_orders}
                            </TableCell>
                            <TableCell className='text-center font-mono tabular-nums text-sm'>
                              {row.total_fuel.toFixed(2)}
                            </TableCell>
                            <TableCell className='text-center font-mono tabular-nums text-xs font-bold'>
                              {row.sessions_count}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      <TableFooter className='bg-muted/40 font-bold'>
                        <TableRow>
                          <TableCell colSpan={3} className='text-right font-black'>
                            الإجمالي العام:
                          </TableCell>
                          <TableCell className='text-center font-mono font-black'>
                            {totalKM.toFixed(1)} كم
                          </TableCell>
                          <TableCell className='text-center font-mono font-black text-emerald-600 dark:text-emerald-400'>
                            {totalOrders}
                          </TableCell>
                          <TableCell className='text-center font-mono font-black'>
                            {totalFuel.toFixed(2)}
                          </TableCell>
                          <TableCell className='text-center font-mono font-black'>
                            {totalSessions}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              {/* Per-App Summary Table */}
              {appSummaries.length > 0 && (
                <Card className='overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xs'>
                  <CardHeader className='py-3.5 px-4 bg-muted/40 border-b border-border'>
                    <CardTitle className='text-sm font-bold flex items-center gap-2'>
                      <Layers className='size-4 text-primary' />
                      ملخص توزيع التطبيقات
                    </CardTitle>
                  </CardHeader>
                  <CardContent className='p-0'>
                    <div className='overflow-x-auto'>
                      <Table>
                        <TableHeader className='bg-muted/20'>
                          <TableRow>
                            <TableHead className='font-bold text-xs'>التطبيق</TableHead>
                            <TableHead className='font-bold text-xs text-center'>
                              عدد المناديب
                            </TableHead>
                            <TableHead className='font-bold text-xs text-center'>
                              إجمالي الطلبات
                            </TableHead>
                            <TableHead className='font-bold text-xs text-center'>
                              إجمالي الكيلومترات
                            </TableHead>
                            <TableHead className='font-bold text-xs text-center'>
                              إجمالي الوقود
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {appSummaries.map((s) => (
                            <TableRow key={s.app_type} className='hover:bg-muted/30'>
                              <TableCell className='font-bold text-sm'>
                                <span className='bg-primary/10 text-primary border border-primary/20 rounded-md px-2 py-0.5 text-xs font-black'>
                                  {s.app_name || s.app_type || 'غير محدد'}
                                </span>
                              </TableCell>
                              <TableCell className='text-center font-mono tabular-nums font-bold text-sm'>
                                {s.count}
                              </TableCell>
                              <TableCell className='text-center font-mono tabular-nums font-black text-sm text-emerald-600 dark:text-emerald-400'>
                                {s.total_orders}
                              </TableCell>
                              <TableCell className='text-center font-mono tabular-nums text-sm'>
                                {s.total_km.toFixed(1)} كم
                              </TableCell>
                              <TableCell className='text-center font-mono tabular-nums text-sm'>
                                {s.total_fuel.toFixed(2)} ريال
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
