'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { useLocale } from '@/components/layout/locale-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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
import { apiClient } from '@/lib/aams/axios';
import { smartMatch } from '@/lib/aams/smart-search';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { DailyReportResponse, DailyEmployeeRow } from '@/types/aams';
import { QRCodeImage } from '@/components/aams/employee-codes';
import {
  Building2,
  Calendar,
  Fuel,
  Package,
  Printer,
  Route,
  Users
} from 'lucide-react';

function formatArabicDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('ar-SA', {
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
  return dateStr === formatDateInput(new Date());
}

function getInitialReportDate(): string {
  const now = new Date();
  if (now.getHours() < 10) {
    const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return formatDateInput(y);
  }
  return formatDateInput(now);
}

function getAppVisual(rawApp?: string) {
  const up = String(rawApp || '').trim().toUpperCase();
  if (up.includes('KEETA') || up.includes('كيتا')) {
    return { key: 'KEETA', label: 'كيتا', logo: '/keeta.png', color: '#ea580c' };
  }
  if (up.includes('NINJA') || up.includes('نينجا')) {
    return { key: 'NINJA', label: 'نينجا', logo: '/ninja.png', color: '#10b981' };
  }
  if (up.includes('HUNGER') || up.includes('هنجر') || up.includes('هنقر')) {
    return { key: 'HUNGER', label: 'هنقرستيشن', logo: '/hungerstation.png', color: '#f59e0b' };
  }
  if (up.includes('TOYOU') || up.includes('TOYO') || up.includes('تو يو')) {
    return { key: 'TOYOU', label: 'تو يو', logo: '/toyou.png', color: '#ef4444' };
  }
  return { key: up || 'OTHER', label: rawApp?.trim() || 'عام', logo: '', color: '#64748b' };
}

async function downloadExcelFile(dateStr: string, filename: string): Promise<void> {
  const res = await apiClient.get('/reports/daily/export', {
    params: { date: dateStr },
    responseType: 'blob'
  });
  const blob = new Blob([res.data], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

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
      data?.rows ||
      (data as unknown as { employees?: DailyEmployeeRow[] })?.employees ||
      [];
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

  // Dynamic per-app breakdown computed from rows so it always matches the table 100%
  const appBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; logo: string; color: string; orders: number; km: number; fuel: number; count: number }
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
        {/* Print-only Executive Header Banner */}
        <div className='hidden rounded-xl border border-border bg-[#212121] p-4 text-white print:block'>
          <div className='flex items-center justify-between gap-4'>
            <div className='flex items-center gap-3.5 text-start'>
              {brandLogo && (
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

        {/* Single-Row Clean Screen Header & Date Controls */}
        <div className='no-print flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>التقرير التشغيلي اليومي</h1>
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
            {/* Compact Executive Summary Strip */}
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
                  <strong className='font-mono text-sm font-black'>{totalKM.toFixed(1)}</strong> كم
                </span>
                <span className='inline-flex items-center gap-1.5 text-[#e15200] dark:text-[#ff8d4c]'>
                  <Fuel className='size-4' />
                  الوقود:{' '}
                  <strong className='font-mono text-sm font-black'>{totalFuel.toFixed(1)}</strong>{' '}
                  ر.س
                </span>
                <span className='inline-flex items-center gap-1.5 text-foreground'>
                  <Users className='size-4 text-muted-foreground' />
                  المناديب: <strong className='font-mono text-sm font-black'>{rows.length}</strong>
                </span>
              </div>

              {/* Per-App Interactive Filter Pills with Real Logos */}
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
                        <span className={cn('font-mono text-[11px]', active ? 'text-white/90' : 'text-muted-foreground')}>
                          ({app.orders})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop & Print Crisp Table */}
            <div className='hidden overflow-x-auto rounded-2xl border border-border/80 bg-card md:block print:block'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/40 hover:bg-muted/40'>
                    <TableHead className='w-[52px] text-center font-mono text-xs'>#</TableHead>
                    <TableHead className='text-xs font-bold'>المندوب</TableHead>
                    <TableHead className='text-center text-xs font-bold'>الفرع</TableHead>
                    <TableHead className='text-center text-xs font-bold'>التطبيق</TableHead>
                    <TableHead className='text-center text-xs font-bold'>الطلبات</TableHead>
                    <TableHead className='text-center text-xs font-bold'>المسافة</TableHead>
                    <TableHead className='text-center text-xs font-bold'>الوقود</TableHead>
                    <TableHead className='text-center text-xs font-bold'>الشفتات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, idx) => {
                    const vis = getAppVisual(row.app_name || row.app_type);
                    const isTop3 = idx < 3 && row.total_orders > 0;
                    return (
                      <TableRow
                        key={`${row.employee_id}-${row.app_type || 'none'}-${idx}`}
                        className='transition-colors hover:bg-muted/30'
                      >
                        <TableCell className='text-center'>
                          <span
                            className={cn(
                              'inline-flex size-7 items-center justify-center rounded-full font-mono text-xs font-black',
                              idx === 0 && isTop3
                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                : idx === 1 && isTop3
                                  ? 'bg-slate-400/20 text-slate-700 dark:text-slate-300'
                                  : idx === 2 && isTop3
                                    ? 'bg-orange-500/20 text-orange-700 dark:text-orange-300'
                                    : 'text-muted-foreground'
                            )}
                          >
                            {idx + 1}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className='flex items-center gap-2.5'>
                            <Avatar className='size-8 shrink-0 border border-border print:hidden'>
                              <AvatarFallback className='bg-muted text-[11px] font-extrabold text-foreground'>
                                {row.employee_name.slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <span className='text-sm font-extrabold text-foreground'>
                              {row.employee_name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className='text-center'>
                          {row.branch_name ? (
                            <Badge variant='secondary' className='gap-1 rounded-full text-[11px] font-semibold'>
                              <Building2 className='size-3 text-muted-foreground' />
                              {row.branch_name}
                            </Badge>
                          ) : (
                            <span className='text-muted-foreground'>—</span>
                          )}
                        </TableCell>
                        <TableCell className='text-center'>
                          <span className='inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs font-bold text-foreground'>
                            {vis.logo && (
                              <img
                                src={vis.logo}
                                alt={vis.label}
                                className='size-4 rounded-sm bg-white object-contain p-0.5'
                              />
                            )}
                            <span>{vis.label}</span>
                          </span>
                        </TableCell>
                        <TableCell className='text-center'>
                          <span className='inline-flex min-w-[48px] items-center justify-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-sm font-black text-emerald-700 dark:text-emerald-300'>
                            {row.total_orders}
                          </span>
                        </TableCell>
                        <TableCell className='text-center font-mono text-sm font-bold text-foreground'>
                          {row.total_km.toFixed(1)}{' '}
                          <span className='text-[11px] font-medium text-muted-foreground'>كم</span>
                        </TableCell>
                        <TableCell className='text-center font-mono text-sm font-bold text-foreground'>
                          {row.total_fuel.toFixed(1)}{' '}
                          <span className='text-[11px] font-medium text-muted-foreground'>ر.س</span>
                        </TableCell>
                        <TableCell className='text-center font-mono text-xs font-bold text-muted-foreground'>
                          {row.sessions_count}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                <TableFooter>
                  <TableRow className='bg-muted/50 font-extrabold'>
                    <TableCell colSpan={4} className='text-xs font-black'>
                      الإجمالي ({rows.length} مندوب)
                    </TableCell>
                    <TableCell className='text-center font-mono text-sm font-black text-emerald-600 dark:text-emerald-400'>
                      {totalOrders.toLocaleString('en-US')}
                    </TableCell>
                    <TableCell className='text-center font-mono text-sm font-black'>
                      {totalKM.toFixed(1)} كم
                    </TableCell>
                    <TableCell className='text-center font-mono text-sm font-black'>
                      {totalFuel.toFixed(1)} ر.س
                    </TableCell>
                    <TableCell className='text-center font-mono text-sm font-black'>
                      {totalSessions}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>

            {/* Mobile Card View (< md) */}
            <div className='flex flex-col gap-2.5 md:hidden print:hidden'>
              {rows.map((row, idx) => {
                const vis = getAppVisual(row.app_name || row.app_type);
                return (
                  <div
                    key={`m-${row.employee_id}-${idx}`}
                    className='flex flex-col gap-2.5 rounded-2xl border border-border/80 bg-card p-3.5'
                  >
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex min-w-0 items-center gap-2.5'>
                        <span className='inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-black text-foreground'>
                          {idx + 1}
                        </span>
                        <div className='min-w-0'>
                          <p className='truncate text-sm font-extrabold text-foreground'>
                            {row.employee_name}
                          </p>
                          <div className='mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                            {vis.logo && (
                              <img
                                src={vis.logo}
                                alt={vis.label}
                                className='size-3.5 rounded-sm bg-white object-contain'
                              />
                            )}
                            <span className='font-bold'>{vis.label}</span>
                            {row.branch_name && (
                              <>
                                <span>·</span>
                                <span>{row.branch_name}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className='shrink-0 rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-sm font-black text-emerald-700 dark:text-emerald-300'>
                        {row.total_orders} طلب
                      </span>
                    </div>

                    <div className='grid grid-cols-3 gap-2 rounded-xl bg-muted/40 px-3 py-2 text-center text-xs'>
                      <div>
                        <span className='block text-[10px] text-muted-foreground'>المسافة</span>
                        <span className='font-mono font-bold text-foreground'>
                          {row.total_km.toFixed(1)} كم
                        </span>
                      </div>
                      <div>
                        <span className='block text-[10px] text-muted-foreground'>الوقود</span>
                        <span className='font-mono font-bold text-foreground'>
                          {row.total_fuel.toFixed(1)} ر.س
                        </span>
                      </div>
                      <div>
                        <span className='block text-[10px] text-muted-foreground'>الشفتات</span>
                        <span className='font-mono font-bold text-foreground'>
                          {row.sessions_count}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </PageContainer>
  );
}
