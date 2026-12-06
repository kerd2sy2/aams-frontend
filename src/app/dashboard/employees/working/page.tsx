'use client';

import { useMemo } from 'react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { employeeApi, reportApi } from '@/lib/aams/services';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import type { Employee, WorkSessionDetail } from '@/types/aams';
import { TableSkeleton } from '@/components/aams/skeletons';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/layout/page-header';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { ar } from 'date-fns/locale';
import { PlayCircle, FileText, Calendar } from 'lucide-react';
import { useLocale } from '@/components/layout/locale-provider';
import {
  WorkingDayGroup,
  type DayGroup,
  type WorkingEmployeeWithSession
} from './_components/working-day-group';

function getTodayStr() {
  return formatRiyadh(new Date(), 'yyyy-MM-dd');
}

function getYesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatRiyadh(d, 'yyyy-MM-dd');
}

export default function WorkingEmployeesPage() {
  const { t, dir } = useLocale();
  const [searchQuery] = usePageSearch('ابحث في العاملين الآن بالاسم، الهوية، أو المفتاح...');

  // Fetch employees list
  const { data: employeesData, isLoading: employeesLoading } = useOfflineQuery({
    queryKey: ['employees-all'],
    queryFn: () => employeeApi.getAll({ limit: 1000 }),
    staleTime: 5 * 1000,
    refetchInterval: 10 * 1000,
    cacheKey: 'employees_all'
  });

  // Fetch active sessions report
  const { data: reportsData, isLoading: reportsLoading } = useOfflineQuery({
    queryKey: ['active-work-sessions'],
    queryFn: () => reportApi.getReports({ limit: 1000 }),
    staleTime: 3 * 1000,
    refetchInterval: 6 * 1000,
    cacheKey: 'active_sessions_reports'
  });

  const isLoading = employeesLoading || reportsLoading;

  // Filter employees with active sessions
  const enrichedEmployees = useMemo(() => {
    if (!employeesData?.data) return [];

    const employees = employeesData.data;
    const reports = reportsData?.data || [];

    const activeReportsMap = new Map<string, WorkSessionDetail>();
    reports.forEach((rep: WorkSessionDetail) => {
      if (!rep.end_km && !rep.end_time && rep.employee_id) {
        activeReportsMap.set(rep.employee_id, rep);
      }
    });

    const working = employees.filter((emp: Employee) => {
      if (isAbscondedOrResigned(emp) && !activeReportsMap.has(emp.id)) return false;
      const s = (emp as any).status;
      return s === 'working' || s === 'in_duty' || activeReportsMap.has(emp.id);
    });

    return working.map((emp: Employee) => {
      const activeSession = activeReportsMap.get(emp.id);
      return {
        ...emp,
        activeSession,
        startTime: activeSession?.start_time || (emp as any).work_start_time,
        startKM: activeSession?.start_km ?? (emp as any).current_km,
        effectiveMotorcycle: (activeSession as any)?.motorcycle_number || emp.motorcycle_number,
        effectiveApp: (activeSession as any)?.application_id || emp.application_id
      };
    });
  }, [employeesData, reportsData]);

  // Apply search query
  const filteredEmployees = useMemo(() => {
    if (!searchQuery.trim()) return enrichedEmployees;
    return enrichedEmployees.filter((emp) =>
      smartMatch(
        searchQuery,
        emp.name,
        emp.national_id,
        emp.key_number,
        emp.effectiveMotorcycle,
        emp.effectiveApp
      )
    );
  }, [enrichedEmployees, searchQuery]);

  // Group working employees by start date
  const dayGroups = useMemo(() => {
    const todayStr = getTodayStr();
    const yesterdayStr = getYesterdayStr();

    const groupsMap = new Map<string, WorkingEmployeeWithSession[]>();

    filteredEmployees.forEach((emp) => {
      let dateKey = todayStr;
      if (emp.startTime) {
        try {
          dateKey = formatRiyadh(emp.startTime, 'yyyy-MM-dd');
        } catch {
          dateKey = todayStr;
        }
      }

      if (!groupsMap.has(dateKey)) {
        groupsMap.set(dateKey, []);
      }
      groupsMap.get(dateKey)!.push(emp);
    });

    // Sort dates descending
    const sortedKeys = Array.from(groupsMap.keys()).sort((a, b) => b.localeCompare(a));

    return sortedKeys.map((dateKey) => {
      const emps = groupsMap.get(dateKey)!;
      emps.sort((a, b) => {
        const ka = String(a.key_number || '');
        const kb = String(b.key_number || '');
        return ka.localeCompare(kb, undefined, { numeric: true });
      });

      const isToday = dateKey === todayStr;
      const isYesterday = dateKey === yesterdayStr;

      let title = `شفتات يوم ${formatRiyadh(dateKey, 'EEEE d MMMM yyyy', { locale: ar })}`;
      let subTitle = formatRiyadh(dateKey, 'yyyy/MM/dd');

      if (isToday) {
        title = `شفتات اليوم (${formatRiyadh(dateKey, 'EEEE d MMMM', { locale: ar })})`;
      } else if (isYesterday) {
        title = `شفتات أمس (${formatRiyadh(dateKey, 'EEEE d MMMM', { locale: ar })})`;
      }

      return {
        dateKey,
        title,
        subTitle,
        isToday,
        isYesterday,
        employees: emps
      };
    });
  }, [filteredEmployees]);

  const totalWorkingCount = enrichedEmployees.length;

  return (
    <PageContainer>
      <div className='space-y-6 max-w-7xl mx-auto' dir={dir}>
        <PageHeader
          category={t('Employees')}
          title={t('Working Now')}
          description={t('المناديب المتواجدون حالياً في شفت عمل مرتبين ومقسمين حسب تاريخ بدء الشفت')}
        />

        {/* Stats & Search Bar */}
        <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
          <Card className='border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent'>
            <CardContent className='flex items-center gap-4 p-4'>
              <div className='flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-sm'>
                <PlayCircle className='size-6' />
              </div>
              <div>
                <p className='text-xs font-semibold text-muted-foreground'>
                  {t('المناديب في الخدمة الآن')}
                </p>
                <p className='text-2xl font-black tabular-nums tracking-tight'>
                  {isLoading ? '...' : totalWorkingCount}{' '}
                  <span className='text-xs font-medium text-muted-foreground'>{t('Delegate')}</span>
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className='border-border bg-muted/40'>
            <CardContent className='flex items-center gap-4 p-4'>
              <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-foreground border border-border'>
                <Calendar className='size-6 text-primary' />
              </div>
              <div>
                <p className='text-xs font-semibold text-muted-foreground'>{t('الأيام المفتوحة')}</p>
                <p className='text-2xl font-black tabular-nums tracking-tight'>
                  {isLoading ? '...' : dayGroups.length}{' '}
                  <span className='text-xs font-medium text-muted-foreground'>
                    {dayGroups.length > 1 ? 'أيام مختلفة' : 'يوم واحد'}
                  </span>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Loading state */}
        {isLoading ? (
          <TableSkeleton rows={6} />
        ) : !enrichedEmployees.length ? (
          <Card className='p-10 md:p-14 text-center border-dashed border-2'>
            <div className='mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground'>
              <FileText className='size-8' />
            </div>
            <CardTitle className='text-lg'>{t('لا يوجد مناديب عاملين حالياً')}</CardTitle>
            <CardDescription className='mt-1.5 max-w-xs mx-auto'>
              {t('لا يوجد مناديب في شفت عمل حالياً. يمكنك بدء شفت جديد من صفحة بدء العمل.')}
            </CardDescription>
            <DashboardLink
              href='/dashboard/work/start'
              className={cn(
                buttonVariants({ variant: 'default', size: 'lg' }),
                'mt-6 h-11 font-bold gap-2'
              )}
            >
              {t('بدء شفت جديد')}
            </DashboardLink>
          </Card>
        ) : (
          /* Day Groups List */
          <div className='space-y-8'>
            {dayGroups.map((group: DayGroup) => (
              <WorkingDayGroup key={group.dateKey} group={group} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
