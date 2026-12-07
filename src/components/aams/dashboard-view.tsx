'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Gauge, Users } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { attendanceApi, dashboardApi, employeeApi, reportApi } from '@/lib/aams/services';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { useLocale } from '@/components/layout/locale-provider';
import {
  getOperationalTodayRiyadh,
  getTodayRiyadh,
  hasFlexibleShiftCutoffPassed,
  hasShiftCutoffPassed,
  isKeetaDriver,
  normalizeDriverShift,
  type DriverShift
} from '@/lib/aams/riyadh-time';
import type {
  AttendanceResponse,
  DashboardResponse,
  Employee,
  PaginatedResponse,
  WorkSessionDetail
} from '@/types/aams';
import { TopEmployeesCard } from '@/components/aams/top-employees-card';
import { DashboardSkeleton } from '@/components/aams/dashboard-skeleton';
import {
  CORBEL_STYLE,
  CorbelDonut,
  CorbelGauge
} from '@/components/aams/corbel/corbel-sales-dashboard';
import {
  DashboardAbsentDialog,
  type AbsentDriverRow,
  type FleetStatusCategory
} from '@/components/aams/dashboard-absent-dialog';
import {
  DashboardDailyPerformanceSection,
  type DashboardChartRange,
  type DashboardFocusedSeries
} from '@/components/aams/dashboard-daily-performance-section';

const parseKeyNumberSortValue = (raw?: string): number => {
  const normalized = String(raw || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .trim();
  const match = normalized.match(/\d+/);
  if (!match) return Number.POSITIVE_INFINITY;
  const num = Number.parseInt(match[0], 10);
  return Number.isFinite(num) ? num : Number.POSITIVE_INFINITY;
};

const compareByKeyNumber = (a: AbsentDriverRow, b: AbsentDriverRow): number => {
  const keyA = parseKeyNumberSortValue(a.key_number);
  const keyB = parseKeyNumberSortValue(b.key_number);
  if (keyA !== keyB) return keyA - keyB;
  const strA = String(a.key_number || '').trim();
  const strB = String(b.key_number || '').trim();
  if (strA !== strB) return strA.localeCompare(strB, 'ar', { numeric: true });
  return String(a.employee_name || '').localeCompare(String(b.employee_name || ''), 'ar');
};

export function DashboardView() {
  const queryClient = useQueryClient();
  const { locale, dir } = useLocale();
  const isAr = locale !== 'en';
  const [chartRange, setChartRange] = useState<DashboardChartRange>('month');
  const [focusedSeries, setFocusedSeries] = useState<DashboardFocusedSeries>('all');
  const [statHoverIdx, setStatHoverIdx] = useState<number | null>(null);
  const [activeStatusModal, setActiveStatusModal] = useState<FleetStatusCategory | null>(null);
  const [sheetCategory, setSheetCategory] = useState<FleetStatusCategory>('absent');
  const [savingExcuseEmpId, setSavingExcuseEmpId] = useState<string | null>(null);
  const [updatingShiftEmpId, setUpdatingShiftEmpId] = useState<string | null>(null);
  const [isAutoAssigningShifts, setIsAutoAssigningShifts] = useState(false);

  const openStatusModal = (category: FleetStatusCategory) => {
    setSheetCategory(category);
    setActiveStatusModal(category);
  };

  const { data: attendanceRes, isLoading: isLoadingAttendance } = useQuery({
    queryKey: ['dashboard-today-attendance'],
    queryFn: () => attendanceApi.getAttendance(getOperationalTodayRiyadh()),
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: false
  });

  const { data: employeesRes, isLoading: isLoadingSickEmployees } = useQuery({
    queryKey: ['dashboard-sick-leave-employees'],
    queryFn: () => employeeApi.getAll({ page: 1, limit: 500 }),
    staleTime: 60_000,
    refetchOnWindowFocus: false
  });

  const markExcusedMutation = useMutation({
    mutationFn: async ({ employeeId, excuseNote }: { employeeId: string; excuseNote: string }) => {
      const targetDate = attendanceRes?.date?.trim() || getOperationalTodayRiyadh();
      try {
        return await attendanceApi.toggle(employeeId, targetDate, 'excused', excuseNote);
      } catch (err: unknown) {
        const axErr = err as { response?: { status?: number; data?: { error?: string } } };
        if (
          axErr?.response?.status === 400 &&
          String(axErr?.response?.data?.error || '').includes('حالة الحضور غير صالحة')
        ) {
          return await attendanceApi.toggle(
            employeeId,
            targetDate,
            'sick_without_report',
            excuseNote
          );
        }
        throw err;
      }
    },
    onMutate: ({ employeeId }) => {
      setSavingExcuseEmpId(employeeId);
    },
    onSuccess: (_res, { employeeId, excuseNote }) => {
      const prevAttendance = queryClient.getQueryData<AttendanceResponse>([
        'dashboard-today-attendance'
      ]);
      const prevRow = prevAttendance?.data?.find((row) => row.employee_id === employeeId);
      const prevSt = String(prevRow?.status || '').toLowerCase();
      const prevNote = String(prevRow?.note || '');
      const wasAlreadyExcused =
        prevSt === 'excused' ||
        prevSt.startsWith('sick') ||
        (prevSt !== 'present' && (prevNote.includes('مريض') || prevNote.includes('مرض')));

      queryClient.setQueryData<AttendanceResponse | undefined>(
        ['dashboard-today-attendance'],
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            data: prev.data.map((row) =>
              row.employee_id === employeeId ? { ...row, status: 'excused', note: excuseNote } : row
            )
          };
        }
      );
      if (!wasAlreadyExcused) {
        queryClient.setQueryData<DashboardResponse | undefined>(['dashboard-stats'], (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            sick_employees: Number(prev.sick_employees ?? 0) + 1
          };
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['dashboard-today-attendance'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success(isAr ? 'تم تسجيل الغياب بعذر بنجاح' : 'Excused absence saved');
    },
    onError: (err: unknown) => {
      const axErr = err as { response?: { data?: { error?: string } } };
      toast.error(
        axErr?.response?.data?.error ||
          (isAr ? 'فشل في تسجيل الغياب بعذر' : 'Failed to save excused absence')
      );
    },
    onSettled: () => {
      setSavingExcuseEmpId(null);
    }
  });

  const handleMarkExcused = async (employeeId: string, excuseNote: string) => {
    await markExcusedMutation.mutateAsync({ employeeId, excuseNote });
  };

  const employeeById = useMemo(() => {
    const map = new Map<string, Employee>();
    for (const emp of employeesRes?.data ?? []) {
      map.set(emp.id, emp);
    }
    return map;
  }, [employeesRes]);

  const handleToggleShift = async (employeeId: string, nextShift: DriverShift) => {
    setUpdatingShiftEmpId(employeeId);
    try {
      const emp = employeeById.get(employeeId);
      const payload: Partial<Employee> = { shift: nextShift };
      if (emp?.role_id) payload.role_id = emp.role_id;
      if (emp?.role_name) payload.role_name = emp.role_name;
      if (emp?.permissions) payload.permissions = emp.permissions;

      await employeeApi.update(employeeId, payload);

      queryClient.setQueryData<PaginatedResponse<Employee> | undefined>(
        ['dashboard-sick-leave-employees'],
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            data: prev.data.map((item) =>
              item.id === employeeId ? { ...item, shift: nextShift } : item
            )
          };
        }
      );
      void queryClient.invalidateQueries({ queryKey: ['dashboard-today-attendance'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-sick-leave-employees'] });
      toast.success(
        nextShift === 'flexible'
          ? isAr
            ? 'تم تحويله لوردية مرن (كيتا)'
            : 'Assigned to Flexible (Keeta) shift'
          : nextShift === 'morning'
            ? isAr
              ? 'تم تحويله لوردية 6 ص – 6 م'
              : 'Assigned to 6 AM – 6 PM shift'
            : isAr
              ? 'تم تحويله لوردية 12 ظ – 12 ص'
              : 'Assigned to 12 PM – 12 AM shift'
      );
    } catch {
      toast.error(isAr ? 'فشل تحديث الوردية' : 'Failed to update shift');
    } finally {
      setUpdatingShiftEmpId(null);
    }
  };

  const handleAutoAssignBranch1Shifts = async () => {
    if (isAutoAssigningShifts) return;
    setIsAutoAssigningShifts(true);
    try {
      const [attData, empData] = await Promise.all([
        attendanceRes
          ? Promise.resolve(attendanceRes)
          : attendanceApi.getAttendance(getOperationalTodayRiyadh()),
        employeesRes ? Promise.resolve(employeesRes) : employeeApi.getAll({ page: 1, limit: 500 })
      ]);

      const empMap = new Map<string, Employee>();
      for (const e of empData?.data ?? []) {
        empMap.set(e.id, e);
      }

      const attendanceList = attData?.data ?? [];
      const isBranch1 = (branchName?: string) => {
        const b = String(branchName || '').trim();
        return /فرع\s*1(?!\d)|branch\s*1(?!\d)|^1$/i.test(b);
      };

      const branch1Rows = attendanceList.filter((row) =>
        isBranch1(row.branch_name || empMap.get(row.employee_id)?.branch?.name)
      );
      const uniqueBranches = new Set(
        attendanceList
          .map((r) => String(r.branch_name || empMap.get(r.employee_id)?.branch?.name || '').trim())
          .filter(Boolean)
      );
      const targetRows =
        branch1Rows.length > 0 ? branch1Rows : uniqueBranches.size <= 1 ? attendanceList : [];

      if (targetRows.length === 0) {
        toast.error(isAr ? 'لم يتم العثور على مناديب في فرع 1' : 'No drivers found in Branch 1');
        return;
      }

      const tasks: Array<{ empId: string; shift: DriverShift; emp?: Employee }> = [];
      let morningCount = 0;
      let eveningCount = 0;
      let flexibleCount = 0;

      for (const row of targetRows) {
        const emp = empMap.get(row.employee_id);
        const isFlexible =
          Boolean(row.is_flexible) ||
          row.shift === 'flexible' ||
          isKeetaDriver(
            row.application_type || emp?.application_type,
            row.assigned_apps || emp?.assigned_apps
          );

        if (isFlexible) {
          flexibleCount += 1;
          const rawShift = String(row.shift || emp?.shift || '')
            .trim()
            .toLowerCase();
          if (rawShift !== 'flexible') {
            tasks.push({ empId: row.employee_id, shift: 'flexible', emp });
          }
          continue;
        }

        const st = String(row.status || '').toLowerCase();
        const wentOut = st === 'present' || Boolean(row.has_work_session);
        const targetShift: DriverShift = wentOut ? 'morning' : 'evening';
        if (targetShift === 'morning') morningCount += 1;
        else eveningCount += 1;

        const currentShift = normalizeDriverShift(row.shift || emp?.shift);
        if (currentShift !== targetShift) {
          tasks.push({ empId: row.employee_id, shift: targetShift, emp });
        }
      }

      const batchSize = 5;
      for (let i = 0; i < tasks.length; i += batchSize) {
        const batch = tasks.slice(i, i + batchSize);
        await Promise.all(
          batch.map(({ empId, shift, emp }) => {
            const payload: Partial<Employee> = { shift };
            if (emp?.role_id) payload.role_id = emp.role_id;
            if (emp?.role_name) payload.role_name = emp.role_name;
            if (emp?.permissions) payload.permissions = emp.permissions;
            return employeeApi.update(empId, payload);
          })
        );
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dashboard-today-attendance'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-sick-leave-employees'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
      ]);

      toast.success(
        isAr
          ? `تم توزيع ورديات فرع 1: ${morningCount} وردية 6 ص – 6 م، ${eveningCount} وردية 12 ظ – 12 ص${flexibleCount > 0 ? `، ${flexibleCount} مرن (كيتا)` : ''}`
          : `Branch 1 shifts assigned: ${morningCount} (6 AM – 6 PM), ${eveningCount} (12 PM – 12 AM)${flexibleCount > 0 ? `, ${flexibleCount} Flexible (Keeta)` : ''}`
      );
    } catch {
      toast.error(isAr ? 'حدث خطأ أثناء توزيع الورديات' : 'Failed to assign shifts');
    } finally {
      setIsAutoAssigningShifts(false);
    }
  };

  const fleetByStatus = useMemo(() => {
    const list = attendanceRes?.data ?? [];
    const working: AbsentDriverRow[] = [];
    const finished: AbsentDriverRow[] = [];
    const excused: AbsentDriverRow[] = [];
    const pending: AbsentDriverRow[] = [];
    const absent: AbsentDriverRow[] = [];

    for (const row of list) {
      const emp = employeeById.get(row.employee_id);
      const appType = row.application_type || emp?.application_type;
      const assignedApps = row.assigned_apps || emp?.assigned_apps;
      const isFlexible =
        Boolean(row.is_flexible) ||
        row.shift === 'flexible' ||
        isKeetaDriver(appType, assignedApps);
      const shift = normalizeDriverShift(isFlexible ? 'flexible' : row.shift || emp?.shift);
      const enrichedRow: AbsentDriverRow = {
        ...row,
        key_number: row.key_number || emp?.key_number,
        shift,
        is_flexible: isFlexible,
        last_shift_start_at: row.last_shift_start_at,
        cutoff_at: row.cutoff_at,
        application_type: appType
      };
      const st = String(row.status || '').toLowerCase();
      const note = String(row.note || '');
      const sessionSt = String(row.session_status || '').toUpperCase();

      if (st === 'present') {
        if (sessionSt === 'ACTIVE') {
          working.push(enrichedRow);
        } else {
          finished.push(enrichedRow);
        }
      } else {
        const isExcusedOrSick =
          st === 'excused' ||
          st.startsWith('sick') ||
          note.includes('مريض') ||
          note.includes('مرض');
        if (isExcusedOrSick) {
          excused.push(enrichedRow);
        } else {
          const isExplicitManualAbsent = Boolean(row.is_manual_status) && st === 'absent';
          if (isExplicitManualAbsent) {
            absent.push(enrichedRow);
          } else if (st === 'pending_shift') {
            pending.push(enrichedRow);
          } else if (isFlexible) {
            if (hasFlexibleShiftCutoffPassed(row.last_shift_start_at, row.cutoff_at)) {
              absent.push(enrichedRow);
            } else {
              pending.push(enrichedRow);
            }
          } else if (hasShiftCutoffPassed(shift)) {
            absent.push(enrichedRow);
          } else {
            pending.push(enrichedRow);
          }
        }
      }
    }

    const excusedIds = new Set(excused.map((item) => item.employee_id));
    const nonDriverRoles = new Set(['SUPER_ADMIN', 'ADMIN', 'SUPERVISOR', 'MANAGER', 'EDARA']);
    for (const emp of employeesRes?.data ?? []) {
      if (excusedIds.has(emp.id)) continue;
      const workStatus = String(emp.work_status || '').toUpperCase();
      if (workStatus !== 'SICK_LEAVE') continue;
      const jobRole = String(emp.job_role || '').toUpperCase();
      const roleName = String(emp.role_name || '').toUpperCase();
      if (jobRole && jobRole !== 'DRIVER') continue;
      if (roleName && nonDriverRoles.has(roleName)) continue;
      excused.push({
        employee_id: emp.id,
        employee_name: emp.name,
        branch_name: emp.branch?.name,
        key_number: emp.key_number,
        shift: normalizeDriverShift(emp.shift),
        status: 'sick_with_report',
        note: isAr ? 'إجازة مرضية' : 'Sick Leave'
      });
    }

    excused.sort(compareByKeyNumber);
    pending.sort(compareByKeyNumber);
    absent.sort(compareByKeyNumber);

    return { working, finished, excused, pending, absent };
  }, [attendanceRes, employeesRes, employeeById, isAr]);

  const { data: stats, isLoading } = useOfflineQuery<DashboardResponse>({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardApi.getStats(),
    staleTime: 20_000,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    cacheKey: 'dashboard_stats'
  });

  // Compute previous month boundaries once
  const prevMonthMeta = useMemo(() => {
    const todayStr = getTodayRiyadh();
    const [yStr, mStr] = todayStr.split('-');
    const prevDate = new Date(Number(yStr), Number(mStr) - 2, 1);
    const pYear = prevDate.getFullYear();
    const pMonth = prevDate.getMonth() + 1;
    const pMonthStr = String(pMonth).padStart(2, '0');
    const pDays = new Date(pYear, pMonth, 0).getDate();
    return {
      yearStr: String(pYear),
      monthStr: pMonthStr,
      daysInMonth: pDays,
      startDate: `${pYear}-${pMonthStr}-01`,
      endDate: `${pYear}-${pMonthStr}-${String(pDays).padStart(2, '0')}`
    };
  }, []);

  // Only fetch previous month's sessions when the user selects "الشهر الماضي"
  const { data: prevMonthRes, isLoading: isLoadingPrevMonth } = useQuery({
    queryKey: ['dashboard-prev-month-chart', prevMonthMeta.startDate, prevMonthMeta.endDate],
    queryFn: () =>
      reportApi.getReports({
        start_date: prevMonthMeta.startDate,
        end_date: prevMonthMeta.endDate,
        limit: 10000
      }),
    enabled: chartRange === 'prevMonth',
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  });

  const totalEmployees = Number(stats?.total_employees ?? 0);
  const todayEmployees = Number(stats?.today_employees ?? 0);
  const workingEmployees = Number(stats?.working_employees ?? 0);
  const finishedEmployees = Number(stats?.finished_employees ?? 0);
  const sickEmployees = Number(stats?.sick_employees ?? 0);

  // Current calendar month days (1..28/29/30/31) with Orders + Distance + Fuel combined per day
  const { chartData, weekRangeLabel } = useMemo(() => {
    const todayStr = getTodayRiyadh();
    const [yearStr, monthStr, dayStr] = todayStr.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const dayNum = Number(dayStr);
    const daysInMonth = new Date(year, month, 0).getDate();

    const ordersByDate = new Map<string, number>();
    const distanceByDate = new Map<string, number>();
    const fuelByDate = new Map<string, number>();

    (stats?.orders_chart ?? []).forEach((item) => {
      if (item.date) ordersByDate.set(String(item.date), Math.round(Number(item.value || 0)));
    });
    (stats?.distance_chart ?? []).forEach((item) => {
      if (item.date) distanceByDate.set(String(item.date), Math.round(Number(item.value || 0)));
    });
    (stats?.fuel_cost_chart ?? []).forEach((item) => {
      if (item.date) fuelByDate.set(String(item.date), Math.round(Number(item.value || 0)));
    });

    const fullMonth = Array.from({ length: daysInMonth }, (_, idx) => {
      const day = idx + 1;
      const dateStr = `${yearStr}-${monthStr}-${String(day).padStart(2, '0')}`;
      return {
        label: String(day),
        fullLabel: `${monthStr}-${String(day).padStart(2, '0')}`,
        value: ordersByDate.get(dateStr) ?? 0,
        distance: distanceByDate.get(dateStr) ?? 0,
        fuel: fuelByDate.get(dateStr) ?? 0
      };
    });

    const weekIndex = Math.floor((dayNum - 1) / 7);
    const weekStart = weekIndex * 7 + 1;
    const weekEnd = Math.min(weekStart + 6, daysInMonth);
    const twoWeekStart = dayNum <= 14 ? 1 : 15;
    const twoWeekEnd = dayNum <= 14 ? Math.min(14, daysInMonth) : daysInMonth;

    if (chartRange === 'prevMonth') {
      const pOrders = new Map<string, number>();
      const pDist = new Map<string, number>();
      const pFuel = new Map<string, number>();
      const sessions: WorkSessionDetail[] = Array.isArray(prevMonthRes?.data)
        ? prevMonthRes.data
        : [];
      sessions.forEach((s) => {
        if (!s.is_reviewed || !s.start_time) return;
        const dKey = String(s.start_time).slice(0, 10);
        pOrders.set(dKey, (pOrders.get(dKey) ?? 0) + Number(s.orders_count || 0));
        pDist.set(dKey, (pDist.get(dKey) ?? 0) + Number(s.distance || 0));
        pFuel.set(dKey, (pFuel.get(dKey) ?? 0) + Number(s.fuel_cost || 0));
      });

      const prevFullMonth = Array.from({ length: prevMonthMeta.daysInMonth }, (_, idx) => {
        const day = idx + 1;
        const dateStr = `${prevMonthMeta.yearStr}-${prevMonthMeta.monthStr}-${String(day).padStart(2, '0')}`;
        return {
          label: String(day),
          fullLabel: `${prevMonthMeta.monthStr}-${String(day).padStart(2, '0')}`,
          value: Math.round(pOrders.get(dateStr) ?? 0),
          distance: Math.round(pDist.get(dateStr) ?? 0),
          fuel: Math.round(pFuel.get(dateStr) ?? 0)
        };
      });

      return {
        chartData: prevFullMonth,
        weekRangeLabel: `${weekStart}–${weekEnd}`
      };
    }

    const sliced =
      chartRange === 'week'
        ? fullMonth.slice(weekStart - 1, weekEnd)
        : chartRange === 'twoWeeks'
          ? fullMonth.slice(twoWeekStart - 1, twoWeekEnd)
          : fullMonth;

    return {
      chartData: sliced,
      weekRangeLabel: `${weekStart}–${weekEnd}`
    };
  }, [
    stats?.orders_chart,
    stats?.distance_chart,
    stats?.fuel_cost_chart,
    chartRange,
    prevMonthRes,
    prevMonthMeta
  ]);

  const chartStats = useMemo(() => {
    const getVal = (d: (typeof chartData)[number]) =>
      focusedSeries === 'distance' ? d.distance : focusedSeries === 'fuel' ? d.fuel : d.value;

    const unit =
      focusedSeries === 'distance'
        ? isAr
          ? 'كم'
          : 'km'
        : focusedSeries === 'fuel'
          ? isAr
            ? 'ر.س'
            : 'SAR'
          : isAr
            ? 'طلب'
            : 'ord';

    const activeEntries = chartData
      .map((d, idx) => ({ val: getVal(d), idx }))
      .filter((d) => d.val > 0);

    if (activeEntries.length === 0) {
      return {
        unit,
        maxVal: 0,
        maxIdx: null as number | null,
        avgVal: 0,
        avgIdx: null as number | null,
        minVal: 0,
        minIdx: null as number | null
      };
    }
    let maxEntry = activeEntries[0];
    let minEntry = activeEntries[0];
    let sum = 0;
    for (const d of activeEntries) {
      sum += d.val;
      if (d.val > maxEntry.val) maxEntry = d;
      if (d.val < minEntry.val) minEntry = d;
    }
    const avgVal = Math.round(sum / activeEntries.length);
    let avgEntry = activeEntries[0];
    let bestDiff = Math.abs(activeEntries[0].val - avgVal);
    for (const d of activeEntries) {
      const diff = Math.abs(d.val - avgVal);
      if (diff < bestDiff) {
        bestDiff = diff;
        avgEntry = d;
      }
    }
    return {
      unit,
      maxVal: maxEntry.val,
      maxIdx: maxEntry.idx,
      avgVal,
      avgIdx: avgEntry.idx,
      minVal: minEntry.val,
      minIdx: minEntry.idx
    };
  }, [chartData, focusedSeries, isAr]);

  const fleetAttendanceScore = useMemo(() => {
    if (totalEmployees > 0) {
      return Math.min(100, Math.round((todayEmployees / totalEmployees) * 100));
    }
    return todayEmployees > 0 ? 100 : 0;
  }, [totalEmployees, todayEmployees]);

  const absentOrNotStarted = Math.max(0, totalEmployees - todayEmployees - sickEmployees);

  if (isLoading && !stats) {
    return (
      <PageContainer>
        <DashboardSkeleton />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <style>{CORBEL_STYLE}</style>
      <div className='flex flex-1 flex-col gap-6 pb-0' dir={dir}>
        {/* Page 1: Fills viewport below sticky header and ends flush with sidebar bottom */}
        <div className='flex flex-col gap-4 md:min-h-[calc(100svh-6.125rem)]'>
          {/* Top Pair: Fleet Attendance Gauge + Fleet Status Donut */}
          <div
            className='cb grid flex-1 grid-cols-1 gap-4 md:grid-cols-2'
            style={
              {
                '--cb-text': 'var(--foreground)',
                '--cb-muted': 'var(--muted-foreground)',
                '--cb-faint': 'var(--muted-foreground)',
                '--cb-surface': 'var(--card)',
                '--cb-well': 'var(--muted)',
                '--cb-primary': 'var(--foreground)',
                '--cb-primary-2': '#ff8d4c',
                '--cb-c1': '#10b981',
                '--cb-c2': 'var(--foreground)',
                '--cb-c3': '#f59e0b',
                '--cb-c4': '#e15200'
              } as React.CSSProperties
            }
          >
            {/* Attendance Gauge Card */}
            <section className='flex h-full flex-col justify-between gap-4 rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='flex items-center justify-between gap-2.5'>
                <div className='flex items-center gap-2.5'>
                  <div className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                    <Gauge className='size-4' strokeWidth={2.2} />
                  </div>
                  <h2 className='text-[15px] font-extrabold text-foreground'>
                    {isAr ? 'نسبة حضور الأسطول اليوم' : 'Fleet Attendance Today'}
                  </h2>
                </div>
              </div>

              <div className='flex flex-1 items-center justify-center py-1'>
                <CorbelGauge
                  score={fleetAttendanceScore}
                  subtitle={isAr ? 'معدل الحضور اليومي' : 'Daily attendance rate'}
                />
              </div>
            </section>

            {/* Fleet Status Donut Card */}
            <section className='flex h-full flex-col justify-between gap-4 rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='flex items-center justify-between gap-2.5'>
                <div className='flex items-center gap-2.5'>
                  <div className='flex size-9 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                    <Users className='size-4' strokeWidth={2.2} />
                  </div>
                  <h2 className='text-[15px] font-extrabold text-foreground'>
                    {isAr ? 'توزيع الأسطول اليوم' : 'Fleet Distribution Today'}
                  </h2>
                  <span className='inline-flex items-center rounded-full border border-border/70 bg-muted/60 px-2.5 py-0.5 font-mono text-xs font-extrabold text-foreground tabular-nums'>
                    {(totalEmployees || todayEmployees).toLocaleString('en-US')}
                  </span>
                </div>
              </div>

              <div className='flex flex-1 items-center justify-center py-1'>
                <div className='w-full'>
                  <CorbelDonut
                    total={totalEmployees || todayEmployees}
                    totalLabel={isAr ? 'إجمالي المناديب' : 'Total delegates'}
                    hideTotalHeader
                    parts={[
                      {
                        label: isAr ? 'يعمل الآن' : 'Working Now',
                        value: workingEmployees,
                        color: '#10b981',
                        onClick: () => openStatusModal('working')
                      },
                      {
                        label: isAr ? 'أنهى الوردية' : 'Finished Shift',
                        value: finishedEmployees,
                        color: '#0ea5e9',
                        onClick: () => openStatusModal('finished')
                      },
                      {
                        label: isAr ? 'الغياب بعذر' : 'Excused Absence',
                        value: attendanceRes ? fleetByStatus.excused.length : sickEmployees,
                        color: '#f59e0b',
                        onClick: () => openStatusModal('excused')
                      },
                      {
                        label: isAr ? 'غياب' : 'Absent',
                        value: attendanceRes ? fleetByStatus.absent.length : absentOrNotStarted,
                        color: '#94a3b8',
                        onClick: () => openStatusModal('absent')
                      }
                    ]}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Top 5 Performers Card Completing Screen 1 */}
          <TopEmployeesCard />
        </div>

        {/* Page 2: Exact viewport fit ending flush with floating sidebar bottom */}
        <DashboardDailyPerformanceSection
          isAr={isAr}
          chartRange={chartRange}
          onChartRangeChange={setChartRange}
          weekRangeLabel={weekRangeLabel}
          focusedSeries={focusedSeries}
          onFocusedSeriesChange={setFocusedSeries}
          statHoverIdx={statHoverIdx}
          onStatHoverIdxChange={setStatHoverIdx}
          chartData={chartData}
          chartStats={chartStats}
          isLoadingChart={isLoading || (chartRange === 'prevMonth' && isLoadingPrevMonth)}
        />
      </div>

      <DashboardAbsentDialog
        open={activeStatusModal !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setActiveStatusModal(null);
        }}
        category={sheetCategory}
        dir={dir}
        isAr={isAr}
        attendanceDate={attendanceRes?.date}
        isLoadingAttendance={
          isLoadingAttendance || (sheetCategory === 'excused' && isLoadingSickEmployees)
        }
        fallbackCount={
          sheetCategory === 'working'
            ? workingEmployees
            : sheetCategory === 'finished'
              ? finishedEmployees
              : sheetCategory === 'excused'
                ? sickEmployees
                : sheetCategory === 'pending'
                  ? fleetByStatus.pending.length
                  : absentOrNotStarted
        }
        drivers={fleetByStatus[sheetCategory]}
        pendingDrivers={fleetByStatus.pending}
        onMarkExcused={handleMarkExcused}
        savingEmployeeId={savingExcuseEmpId}
        onToggleShift={handleToggleShift}
        updatingShiftEmployeeId={updatingShiftEmpId}
        onAutoAssignShifts={handleAutoAssignBranch1Shifts}
        isAutoAssigningShifts={isAutoAssigningShifts}
      />
    </PageContainer>
  );
}
