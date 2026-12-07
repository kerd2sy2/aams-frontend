'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { resolveAppBrandKey } from '@/components/aams/manual-identifier-picker';
import { attendanceApi, employeeApi, reportApi } from '@/lib/aams/services';
import { targetWebApi } from '@/lib/aams/target-api';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { smartMatch } from '@/lib/aams/smart-search';
import { getEmployeeWorkStatus, isAbscondedOrResigned } from '@/lib/aams/employee-status';
import type { Employee, PaginatedResponse, WorkSessionDetail } from '@/types/aams';
import {
  addDaysToDateStr,
  compareEmployeesByKey,
  extractSessionDateKey,
  formatAppLabel,
  getCompletedEndDayForMonth,
  makeIdentifierValue,
  parseEmployeeDefaultApp,
  type IdentifierOption,
  type RosterFilter,
  type RosterItem,
  type RosterSummary
} from './manual-entry-helpers';

export interface ManualEntryBranchTab {
  id: string;
  name: string;
  count: number;
  missing: number;
}

interface UseManualEntryQueriesParams {
  selectedMonth: string;
  selectedEmployee: Employee | null;
  selectedBranchId: string;
  headerSearch: string;
  rosterFilter: RosterFilter;
  localAbsentDays: Record<string, string>;
}

export function useManualEntryQueries({
  selectedMonth,
  selectedEmployee,
  selectedBranchId,
  headerSearch,
  rosterFilter,
  localAbsentDays
}: UseManualEntryQueriesParams) {
  // Expected date keys for the selected month up to operational YESTERDAY (06:00 AM Riyadh cutoff)
  const expectedDateKeys = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    if (!y || !m) return [] as string[];
    const endDay = getCompletedEndDayForMonth(selectedMonth);
    const keys: string[] = [];
    for (let d = 1; d <= endDay; d++) {
      keys.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return keys;
  }, [selectedMonth]);

  const expectedRangeBounds = useMemo(() => {
    if (expectedDateKeys.length === 0) return { start_date: undefined, end_date: undefined };
    return {
      start_date: expectedDateKeys[0],
      end_date: expectedDateKeys[expectedDateKeys.length - 1]
    };
  }, [expectedDateKeys]);

  // 1. Fetch all delegates + live working status + month sessions up to yesterday
  const { data: employeesRes, isLoading: isLoadingEmployees } = useOfflineQuery<
    PaginatedResponse<Employee>
  >({
    queryKey: ['all-employees-manual-entry'],
    queryFn: () => employeeApi.getAll({ limit: 1000 }),
    cacheKey: 'employees_manual_entry',
    staleTime: 60 * 1000
  });

  const { data: workingRes, isLoading: isLoadingWorking } = useQuery({
    queryKey: ['employees-working'],
    queryFn: () => employeeApi.getWorking(),
    staleTime: 30 * 1000
  });

  const { data: monthAllReportsRes, isLoading: isLoadingMonthOverview } = useQuery({
    queryKey: [
      'manual-entry-month-overview',
      expectedRangeBounds.start_date,
      expectedRangeBounds.end_date
    ],
    queryFn: () =>
      reportApi.getReports({
        start_date: expectedRangeBounds.start_date,
        // Include +1 day so post-midnight sessions (00:00–04:29 AM Riyadh) are fetched and attributed to end_date
        end_date: expectedRangeBounds.end_date
          ? addDaysToDateStr(expectedRangeBounds.end_date, 1)
          : undefined,
        limit: 2000
      }),
    enabled: Boolean(expectedRangeBounds.start_date && expectedRangeBounds.end_date),
    staleTime: 30 * 1000
  });

  const { data: monthAttendanceRes, isLoading: isLoadingMonthAttendance } = useQuery({
    queryKey: ['attendance-month', selectedMonth],
    queryFn: () => attendanceApi.getMonthAttendance(selectedMonth),
    enabled: Boolean(selectedMonth),
    staleTime: 30 * 1000
  });

  // Active identifiers list for per-row "المعرف والتطبيق" selection
  const { data: identifiersRes } = useQuery({
    queryKey: ['manual-entry-identifiers'],
    queryFn: () => targetWebApi.listIdentifiers(),
    staleTime: 60 * 1000
  });

  // Track identifier codes that have historical orders recorded in the selected month
  const usedIdentifierCodesInMonth = useMemo(() => {
    const used = new Set<string>();
    const list = (monthAllReportsRes?.data || []) as Array<{ application_id?: string }>;
    for (const s of list) {
      const code = String(s.application_id || '')
        .trim()
        .toLowerCase();
      if (code) used.add(code);
    }
    return used;
  }, [monthAllReportsRes]);

  const { identifierOptions, identifierLookup } = useMemo(() => {
    const list = Array.isArray(identifiersRes) ? identifiersRes : [];
    const seenOpts = new Set<string>();
    const opts: IdentifierOption[] = [];
    const byVal = new Map<string, IdentifierOption>();
    const byCode = new Map<string, IdentifierOption>();

    for (const item of list) {
      const status = String(
        (item as { account_status?: string }).account_status || ''
      ).toUpperCase();
      const isBlocked =
        Boolean(item.is_blocked) || status === 'SUSPENDED_PERM' || status === 'SUSPENDED_TEMP';
      const code = String(item.code || item.ninja_id || '').trim();
      const appType = String(item.app_name || '').trim();
      if (!code && !appType) continue;

      const val = makeIdentifierValue(appType, code);
      const baseName = String(item.name_ar || item.name || item.employee?.name || '').trim();
      const opt: IdentifierOption = {
        value: val,
        code,
        appType,
        appKey: resolveAppBrandKey(appType),
        appLabel: formatAppLabel(appType),
        accountName: isBlocked && baseName ? `${baseName} (محظور)` : baseName,
        avatar: String(item.avatar || '').trim() || undefined,
        employeeId: String(item.employee_id || item.employee?.id || '')
      };

      // Always register in lookup so historical shifts on blocked identifiers still show name & avatar
      if (!byVal.has(val)) byVal.set(val, opt);
      if (code && !byCode.has(code)) byCode.set(code, opt);

      // Include in picker if active OR if it has historical orders recorded this month
      const hasHistoricalOrders = Boolean(
        code && usedIdentifierCodesInMonth.has(code.toLowerCase())
      );
      if (isBlocked && !hasHistoricalOrders) continue;
      if (seenOpts.has(val)) continue;
      seenOpts.add(val);
      opts.push(opt);
    }
    return {
      identifierOptions: opts,
      identifierLookup: { byVal, byCode }
    };
  }, [identifiersRes, usedIdentifierCodesInMonth]);

  const selectedDefaultApp = useMemo(
    () => parseEmployeeDefaultApp(selectedEmployee, identifierOptions),
    [selectedEmployee, identifierOptions]
  );

  const isLoadingCards =
    isLoadingEmployees || isLoadingWorking || isLoadingMonthOverview || isLoadingMonthAttendance;

  // Merge persisted DB absences for the selected month + optimistic local absences
  const absentDaysMap = useMemo(() => {
    const map: Record<string, string> = {};
    const statusLabels: Record<string, string> = {
      absent: 'غياب',
      no_shift: 'بدون شيفت',
      sick_with_report: 'مرضي بتقرير',
      sick_without_report: 'مرضي بدون تقرير',
      doc_issue: 'مشكلة أوراق'
    };
    (monthAttendanceRes?.data || []).forEach((rec) => {
      if (rec.status && rec.status !== 'present' && rec.employee_id && rec.date) {
        map[`${rec.employee_id}:${rec.date}`] =
          rec.note?.trim() || statusLabels[rec.status] || 'غياب';
      }
    });
    Object.entries(localAbsentDays).forEach(([k, v]) => {
      if (v) map[k] = v;
    });
    return map;
  }, [monthAttendanceRes, localAbsentDays]);

  const workingSet = useMemo(() => {
    const set = new Set<string>();
    (workingRes?.data || []).forEach((w) => {
      if (w?.id) set.add(String(w.id));
    });
    return set;
  }, [workingRes]);

  // Map employee_id -> Set of YYYY-MM-DD dates recorded in expectedDateKeys + all recorded IDs in month
  const { recordedDaysByEmp, recordedEmpIdsInMonth } = useMemo(() => {
    const expectedSet = new Set(expectedDateKeys);
    const map = new Map<string, Set<string>>();
    const idSet = new Set<string>();
    (monthAllReportsRes?.data || []).forEach((s) => {
      const empId = String(s.employee_id || s.employee?.id || '');
      if (!empId) return;
      idSet.add(empId);
      const dateKey = extractSessionDateKey(s);
      if (!dateKey || !expectedSet.has(dateKey)) return;
      let days = map.get(empId);
      if (!days) {
        days = new Set<string>();
        map.set(empId, days);
      }
      days.add(dateKey);
    });
    return { recordedDaysByEmp: map, recordedEmpIdsInMonth: idSet };
  }, [monthAllReportsRes, expectedDateKeys]);

  const allEmployees = useMemo(() => {
    const list = employeesRes?.data || (Array.isArray(employeesRes) ? employeesRes : []);
    return list
      .filter((e: Employee) => {
        const role = String(e.job_role || '').toUpperCase();
        return !role.includes('ADMIN');
      })
      .sort(compareEmployeesByKey);
  }, [employeesRes]);

  const filteredEmployees = useMemo(() => {
    const q = headerSearch.trim();
    const eligible = allEmployees.filter((e) => {
      // Absconded/resigned delegates appear ONLY if they already have recorded sessions in this month
      if (isAbscondedOrResigned(e)) {
        return recordedEmpIdsInMonth.has(String(e.id));
      }
      return true;
    });

    if (!q) {
      // Show ACTIVE drivers + resigned/absconded who actually have recorded sessions this month
      return eligible.filter((e) => {
        if (isAbscondedOrResigned(e)) return true;
        const role = String(e.job_role || '').toUpperCase();
        if (role && role !== 'DRIVER') return false;
        const ws = getEmployeeWorkStatus(e);
        return ws === '' || ws === 'ACTIVE';
      });
    }
    return eligible.filter((e) =>
      smartMatch(q, [
        e.name,
        e.national_id,
        e.phone,
        e.motorcycle_number,
        e.key_number,
        e.employee_number
      ])
    );
  }, [allEmployees, headerSearch, recordedEmpIdsInMonth]);

  // 2. Fetch existing recorded sessions for selected delegate
  const monthBounds = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    if (!y || !m) return { start_date: undefined, end_date: undefined };
    const start_date = `${y}-${String(m).padStart(2, '0')}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const lastDayStr = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    const end_date = addDaysToDateStr(lastDayStr, 1);
    return { start_date, end_date };
  }, [selectedMonth]);

  const {
    data: employeeReportsRes,
    isLoading: isLoadingHistory,
    refetch: refetchEmployeeHistory
  } = useQuery({
    queryKey: [
      'employee-recorded-sessions',
      selectedEmployee?.id,
      monthBounds.start_date,
      monthBounds.end_date
    ],
    queryFn: () =>
      reportApi.getReports({
        employee_id: selectedEmployee!.id,
        start_date: monthBounds.start_date,
        end_date: monthBounds.end_date,
        limit: 500
      }),
    enabled: Boolean(selectedEmployee?.id)
  });

  const recordedSessions = useMemo<WorkSessionDetail[]>(() => {
    const raw = employeeReportsRes?.data || [];
    return [...raw].sort((a, b) => {
      const tA = a.start_time ? new Date(a.start_time).getTime() : 0;
      const tB = b.start_time ? new Date(b.start_time).getTime() : 0;
      return tA - tB;
    });
  }, [employeeReportsRes]);

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, WorkSessionDetail[]>();
    recordedSessions.forEach((s) => {
      const key = extractSessionDateKey(s);
      if (!key) return;
      const arr = map.get(key) || [];
      arr.push(s);
      map.set(key, arr);
    });
    return map;
  }, [recordedSessions]);

  const allRosterItems = useMemo<RosterItem[]>(() => {
    return filteredEmployees.map((emp) => {
      const isLeft = isAbscondedOrResigned(emp);
      const isWorking =
        !isLeft &&
        (workingSet.has(String(emp.id)) || Boolean(emp.is_working || emp.is_shift_active));
      const recordedDays = recordedDaysByEmp.get(String(emp.id));
      let coveredCount = 0;
      expectedDateKeys.forEach((dk) => {
        if (recordedDays?.has(dk) || absentDaysMap[`${emp.id}:${dk}`]) {
          coveredCount++;
        }
      });
      const missingDays = isLeft ? 0 : Math.max(0, expectedDateKeys.length - coveredCount);
      const needsRedFrame = !isLeft && !isWorking && missingDays > 0;
      return { emp, isWorking, coveredCount, missingDays, needsRedFrame };
    });
  }, [filteredEmployees, workingSet, recordedDaysByEmp, expectedDateKeys, absentDaysMap]);

  // Group available branches when user has multi-branch access (e.g. Branch 1 & Branch 2)
  const availableBranches = useMemo<ManualEntryBranchTab[]>(() => {
    const map = new Map<string, ManualEntryBranchTab>();
    for (const item of allRosterItems) {
      const bId = String(item.emp.branch_id || item.emp.branch?.id || '').trim();
      const bName = String(item.emp.branch?.name || '').trim();
      if (!bId && !bName) continue;
      const key = bId || bName;
      const existing = map.get(key);
      if (existing) {
        existing.count++;
        if (item.needsRedFrame) existing.missing++;
      } else {
        map.set(key, {
          id: key,
          name: bName || 'فرع',
          count: 1,
          missing: item.needsRedFrame ? 1 : 0
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  }, [allRosterItems]);

  const activeBranchId = useMemo(() => {
    if (availableBranches.length <= 1) return '';
    if (selectedBranchId && availableBranches.some((b) => b.id === selectedBranchId)) {
      return selectedBranchId;
    }
    return availableBranches[0].id;
  }, [availableBranches, selectedBranchId]);

  const rosterItems = useMemo<RosterItem[]>(() => {
    if (!activeBranchId) return allRosterItems;
    return allRosterItems.filter((item) => {
      const key = String(
        item.emp.branch_id || item.emp.branch?.id || item.emp.branch?.name || ''
      ).trim();
      return key === activeBranchId;
    });
  }, [allRosterItems, activeBranchId]);

  const rosterSummary = useMemo<RosterSummary>(() => {
    let missing = 0;
    let complete = 0;
    rosterItems.forEach((item) => {
      if (item.needsRedFrame) {
        missing++;
      } else {
        complete++;
      }
    });
    const firstMissingEmployee = rosterItems.find((item) => item.needsRedFrame)?.emp ?? null;
    return {
      all: rosterItems.length,
      missing,
      complete,
      firstMissingEmployee
    };
  }, [rosterItems]);

  const visibleRoster = useMemo(() => {
    if (rosterFilter === 'missing') return rosterItems.filter((item) => item.needsRedFrame);
    if (rosterFilter === 'complete') return rosterItems.filter((item) => !item.needsRedFrame);
    return rosterItems;
  }, [rosterItems, rosterFilter]);

  return {
    availableBranches,
    activeBranchId,
    identifierOptions,
    identifierLookup,
    selectedDefaultApp,
    isLoadingCards,
    absentDaysMap,
    workingSet,
    isLoadingHistory,
    refetchEmployeeHistory,
    sessionsByDate,
    rosterSummary,
    visibleRoster
  };
}
