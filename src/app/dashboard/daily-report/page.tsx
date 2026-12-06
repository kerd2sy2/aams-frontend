'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { useLocale } from '@/components/layout/locale-provider';
import { Button } from '@/components/ui/button';
import { TableSkeleton } from '@/components/aams/skeletons';
import { Icons } from '@/components/icons';
import { reportApi, settingsApi } from '@/lib/aams/services';
import { smartMatch } from '@/lib/aams/smart-search';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { DailyReportResponse, DailyEmployeeRow } from '@/types/aams';
import { Calendar, Fuel, Package, Printer, Route, Users } from 'lucide-react';
import {
  downloadExcelFile,
  formatArabicDate,
  formatDateInput,
  getAppVisual,
  getInitialReportDate,
  isToday
} from '@/components/aams/daily-report/daily-report-utils';
import { DailyReportPrintHeader } from '@/components/aams/daily-report/daily-report-print-header';
import { DailyReportTable } from '@/components/aams/daily-report/daily-report-table';

export default function DailyReportPage() {
  const { dir } = useLocale();
  const [searchQuery] = usePageSearch('ابحث باسم المندوب، الفرع، أو التطبيق...');
  const [selectedDate, setSelectedDate] = useState<string>(() => getInitialReportDate());
  const [appFilter, setAppFilter] = useState<string>('ALL');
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
      await downloadExcelFile(selectedDate, `التقرير_اليومي_${selectedDate}.xlsx`);
    } catch {
      toast.error('تعذر تحميل ملف Excel، حاول مرة أخرى');
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    setTimeout(() => window.print(), 10);
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const directReportUrl = `${origin}/dashboard/daily-report?date=${selectedDate}`;

  const allRows: DailyEmployeeRow[] = useMemo(() => {
    const raw =
      data?.rows || (data as unknown as { employees?: DailyEmployeeRow[] })?.employees || [];
    return raw
      .map((r: any) => ({
        employee_id: r.employee_id || '',
        employee_name: r.employee_name || '',
        branch_name: r.branch_name || '',
        app_type: r.app_type || '',
        app_name: r.app_name || '',
        sessions_count: Number(r.sessions_count ?? 1),
        total_km: Number(r.total_km ?? r.distance ?? 0),
        total_orders: Number(r.total_orders ?? r.orders_count ?? 0),
        total_fuel: Number(r.total_fuel ?? r.fuel_cost ?? 0)
      }))
      .sort((a, b) => b.total_orders - a.total_orders);
  }, [data]);

  const appBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        logo: string;
        color: string;
        orders: number;
        km: number;
        fuel: number;
        count: number;
      }
    >();
    allRows.forEach((r) => {
      const vis = getAppVisual(r.app_name || r.app_type);
      const cur = map.get(vis.key) || { ...vis, orders: 0, km: 0, fuel: 0, count: 0 };
      cur.orders += r.total_orders;
      cur.km += r.total_km;
      cur.fuel += r.total_fuel;
      cur.count += 1;
      map.set(vis.key, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.orders - a.orders);
  }, [allRows]);

  const rows = useMemo(() => {
    const q = searchQuery.trim();
    return allRows.filter((r) => {
      const vis = getAppVisual(r.app_name || r.app_type);
      if (appFilter !== 'ALL' && vis.key !== appFilter) return false;
      if (q) {
        return smartMatch(q, [r.employee_name, r.branch_name, r.app_name, r.app_type, vis.label]);
      }
      return true;
    });
  }, [allRows, appFilter, searchQuery]);

  const totalOrders = rows.reduce((acc, r) => acc + r.total_orders, 0);
  const totalKM = rows.reduce((acc, r) => acc + r.total_km, 0);
  const totalFuel = rows.reduce((acc, r) => acc + r.total_fuel, 0);
  const totalSessions = rows.reduce((acc, r) => acc + (r.sessions_count || 1), 0);

  return (
    <PageContainer>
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
        }
      `}</style>

      <div className='relative flex flex-col gap-4' dir={dir}>
        <DailyReportPrintHeader
          brandName={brandName}
          brandLogo={brandLogo}
          selectedDate={selectedDate}
          directReportUrl={directReportUrl}
        />

        <div className='no-print flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>
              التقرير التشغيلي اليومي
            </h1>
            <span className='rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground'>
              {formatArabicDate(selectedDate)}
            </span>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div className='flex items-center gap-0.5 rounded-xl border border-border bg-card p-1'>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                onClick={goToPrevDay}
                className='size-9 rounded-lg'
                aria-label='اليوم السابق'
              >
                <Icons.chevronRight className='size-4' />
              </Button>

              <input
                type='date'
                value={selectedDate}
                max={formatDateInput(new Date())}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className='h-9 min-w-[132px] rounded-lg bg-transparent px-2 text-center font-mono text-base font-bold text-foreground focus:outline-none md:text-sm'
              />

              <Button
                type='button'
                variant='ghost'
                size='icon'
                onClick={goToNextDay}
                disabled={isToday(selectedDate)}
                className='size-9 rounded-lg'
                aria-label='اليوم التالي'
              >
                <Icons.chevronLeft className='size-4' />
              </Button>
            </div>

            {!isToday(selectedDate) && (
              <Button
                type='button'
                variant='outline'
                onClick={goToToday}
                className='h-10 rounded-xl px-3 text-xs font-bold'
              >
                اليوم
              </Button>
            )}

            <Button
              type='button'
              variant='outline'
              onClick={handlePrint}
              className='h-10 gap-1.5 rounded-xl px-3.5 text-xs font-bold'
            >
              <Printer className='size-4' />
              <span>طباعة</span>
            </Button>

            {allRows.length > 0 && (
              <Button
                type='button'
                onClick={() => void downloadExcel()}
                disabled={isDownloading}
                className='h-10 gap-1.5 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-4 text-xs font-extrabold text-white hover:opacity-95'
              >
                {isDownloading ? (
                  <Icons.spinner className='size-4 animate-spin' />
                ) : (
                  <Icons.download className='size-4' />
                )}
                <span>Excel</span>
              </Button>
            )}
          </div>
        </div>

        {isLoading || isFetching ? (
          <TableSkeleton rows={6} />
        ) : !data || allRows.length === 0 ? (
          <div className='flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card py-14 text-center'>
            <Calendar className='size-9 text-muted-foreground/45' />
            <p className='text-sm font-extrabold text-foreground'>
              لا توجد بيانات دوام مسجلة لهذا اليوم
            </p>
            <p className='font-mono text-xs text-muted-foreground'>{selectedDate}</p>
          </div>
        ) : (
          <>
            <div className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card px-4 py-3'>
              <div className='flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-bold'>
                <span className='inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400'>
                  <Package className='size-4' />
                  الطلبات:{' '}
                  <strong className='font-mono text-base font-black'>
                    {totalOrders.toLocaleString('en-US')}
                  </strong>
                </span>
                <span className='inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-400'>
                  <Route className='size-4' />
                  المسافة:{' '}
                  <strong className='font-mono text-sm font-black'>
                    {totalKM.toFixed(1)}
                  </strong> كم
                </span>
                <span className='inline-flex items-center gap-1.5 text-[#e15200] dark:text-[#ff8d4c]'>
                  <Fuel className='size-4' />
                  الوقود:{' '}
                  <strong className='font-mono text-sm font-black'>
                    {totalFuel.toFixed(1)}
                  </strong>{' '}
                  ر.س
                </span>
                <span className='inline-flex items-center gap-1.5 text-foreground'>
                  <Users className='size-4 text-muted-foreground' />
                  المناديب: <strong className='font-mono text-sm font-black'>{rows.length}</strong>
                </span>
              </div>

              {appBreakdown.length > 0 && (
                <div className='no-print flex flex-wrap items-center gap-1.5'>
                  <button
                    type='button'
                    onClick={() => setAppFilter('ALL')}
                    className={cn(
                      'min-h-9 cursor-pointer rounded-full border px-3 py-1 text-xs font-extrabold transition-all',
                      appFilter === 'ALL'
                        ? 'border-[#e15200] bg-[#e15200] text-white'
                        : 'border-border bg-muted/40 text-foreground hover:bg-muted'
                    )}
                  >
                    الكل ({allRows.length})
                  </button>
                  {appBreakdown.map((app) => {
                    const active = appFilter === app.key;
                    return (
                      <button
                        key={app.key}
                        type='button'
                        onClick={() => setAppFilter(app.key)}
                        className={cn(
                          'flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold transition-all',
                          active
                            ? 'border-[#e15200] bg-[#e15200] text-white'
                            : 'border-border bg-muted/40 text-foreground hover:bg-muted'
                        )}
                      >
                        {app.logo && (
                          <img
                            src={app.logo}
                            alt={app.label}
                            className='size-4 rounded-sm bg-white object-contain p-0.5'
                          />
                        )}
                        <span>{app.label}</span>
                        <span
                          className={cn(
                            'font-mono text-[11px]',
                            active ? 'text-white/90' : 'text-muted-foreground'
                          )}
                        >
                          ({app.orders})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <DailyReportTable
              rows={rows}
              totalOrders={totalOrders}
              totalKM={totalKM}
              totalFuel={totalFuel}
              totalSessions={totalSessions}
            />
          </>
        )}
      </div>
    </PageContainer>
  );
}
