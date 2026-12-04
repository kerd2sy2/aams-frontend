'use client';

import React, { useState, useMemo, useEffect, useRef, type KeyboardEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ManualEntryRosterSkeleton } from '@/components/aams/dashboard-skeleton';
import {
  ManualIdentifierPickerDialog,
  ManualIdentifierTrigger,
  resolveAppBrandKey,
  type ManualIdentifierOption
} from '@/components/aams/manual-identifier-picker';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { attendanceApi, employeeApi, reportApi, workApi } from '@/lib/aams/services';
import { targetWebApi } from '@/lib/aams/target-api';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { useLocale } from '@/components/layout/locale-provider';
import { smartMatch } from '@/lib/aams/smart-search';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import { cn } from '@/lib/utils';
import type { Employee, PaginatedResponse, WorkSessionDetail } from '@/types/aams';
import {
  ArrowLeft,
  Bike,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Fuel,
  KeyRound,
  Package,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RefreshCw,
  Route,
  Save,
  Trash2,
  UserX,
  Users
} from 'lucide-react';

const ABSENCE_REASONS = [
  'مريض (بتقرير طبي)',
  'مريض بعذر دون تقرير',
  'لا يوجد شفت',
  'غياب بدون إذن',
  'إجازة رسمية / طارئة',
  'عطل في الدباب',
  'عذر شخصي مقبول',
  'أخرى'
] as const;

interface EntryRow {
  id: string;
  date: string; // YYYY-MM-DD
  orders_count: string;
  distance: string;
  fuel_cost: string;
  application_id: string;
  application_type: string;
  notes: string;
}

type IdentifierOption = ManualIdentifierOption;

type GridColKey = 'orders_count' | 'distance' | 'fuel_cost';
const GRID_COLS: GridColKey[] = ['orders_count', 'distance', 'fuel_cost'];

function formatAppLabel(app?: string | null): string {
  const raw = String(app || '').trim();
  if (!raw) return 'عام';
  const upper = raw.toUpperCase();
  if (upper.includes('KEETA') || raw.includes('كيتا')) return 'كيتا';
  if (upper.includes('NINJA') || raw.includes('نينجا')) return 'نينجا';
  if (upper.includes('HUNGER') || raw.includes('هنجر') || raw.includes('هنقر')) return 'هنقرستيشن';
  if (upper.includes('TOYOU') || upper.includes('TOYO') || raw.includes('تو يو')) return 'تو يو';
  return raw;
}

function makeIdentifierValue(appType?: string | null, appId?: string | null): string {
  return `${String(appType || '').trim()}||${String(appId || '').trim()}`;
}

function parseEmployeeDefaultApp(
  emp?: Employee | null,
  identifiers?: IdentifierOption[]
): { application_id: string; application_type: string } {
  if (!emp) return { application_id: '', application_type: '' };
  const directId = String(emp.application_id || '').trim();
  const directType = String(emp.application_type || '').trim();
  if (directId || directType) {
    return { application_id: directId, application_type: directType };
  }
  if (emp.assigned_apps) {
    try {
      const parsed = JSON.parse(emp.assigned_apps);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const first = parsed[0];
        const aid = String(first?.account_id || first?.code || first?.id || '').trim();
        const atype = String(first?.app_name || first?.app || first?.application_type || '').trim();
        if (aid || atype) return { application_id: aid, application_type: atype };
      }
    } catch {
      // ignore malformed JSON
    }
  }
  if (identifiers && identifiers.length > 0) {
    const linked = identifiers.find((i) => i.employeeId && i.employeeId === String(emp.id));
    if (linked) {
      return { application_id: linked.code, application_type: linked.appType };
    }
  }
  return { application_id: '', application_type: '' };
}

function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToDateStr(dateStr: string, days: number): string {
  try {
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3) return formatDateInput(new Date());
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + days);
    return formatDateInput(d);
  } catch {
    return formatDateInput(new Date());
  }
}

function formatArabicDayName(dateStr: string): string {
  try {
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3) return dateStr;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString('ar-SA', {
      weekday: 'short',
      month: 'numeric',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

function extractSessionDateKey(s: WorkSessionDetail): string {
  if (!s.start_time) return '';
  try {
    const d = new Date(s.start_time);
    if (isNaN(d.getTime())) return String(s.start_time).slice(0, 10);
    const riyadhMs = d.getTime() + 3 * 60 * 60 * 1000;
    const rd = new Date(riyadhMs);
    const y = rd.getUTCFullYear();
    const m = String(rd.getUTCMonth() + 1).padStart(2, '0');
    const day = String(rd.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch {
    return String(s.start_time).slice(0, 10);
  }
}

function summarizeDaySessions(existingList?: WorkSessionDetail[]) {
  if (!existingList || existingList.length === 0) return null;
  const orders = existingList.reduce((sum, s) => sum + Number(s.orders_count ?? 0), 0);
  const distance = existingList.reduce((sum, s) => sum + Number(s.distance ?? 0), 0);
  const fuel = existingList.reduce((sum, s) => sum + Number(s.fuel_cost ?? 0), 0);
  const latest = existingList[existingList.length - 1];
  return {
    orders,
    distance: Math.round(distance * 10) / 10,
    fuel: Math.round(fuel * 100) / 100,
    application_id: String(latest?.application_id || '').trim(),
    application_type: String(latest?.application_type || '').trim(),
    notes: latest?.notes || ''
  };
}

function parseKeyNumber(keyStr?: string | null): number | null {
  if (!keyStr) return null;
  const match = toEnglishDigits(String(keyStr)).match(/\d+/);
  if (match) {
    const n = parseInt(match[0], 10);
    return isNaN(n) ? null : n;
  }
  return null;
}

function compareEmployeesByKey(a: Employee, b: Employee): number {
  const keyA = parseKeyNumber(a.key_number);
  const keyB = parseKeyNumber(b.key_number);
  if (keyA !== null && keyB !== null) {
    if (keyA !== keyB) return keyA - keyB;
    return (a.name || '').localeCompare(b.name || '', 'ar');
  }
  if (keyA !== null) return -1;
  if (keyB !== null) return 1;
  return (a.name || '').localeCompare(b.name || '', 'ar');
}

function generateMonthRows(
  monthStr: string,
  sessionsMap?: Map<string, WorkSessionDetail[]>,
  defaultApp?: { application_id: string; application_type: string }
): EntryRow[] {
  const [y, m] = monthStr.split('-').map(Number);
  if (!y || !m) return [];

  const now = new Date();
  const currentY = now.getFullYear();
  const currentM = now.getMonth() + 1;
  const currentD = now.getDate();

  let targetEndDay: number;
  if (y === currentY && m === currentM) {
    targetEndDay = Math.max(1, currentD - 1);
  } else if (y < currentY || (y === currentY && m < currentM)) {
    targetEndDay = new Date(y, m, 0).getDate();
  } else {
    targetEndDay = 1;
  }

  const defId = defaultApp?.application_id || '';
  const defType = defaultApp?.application_type || '';

  const generatedRows: EntryRow[] = [];
  for (let d = 1; d <= targetEndDay; d++) {
    const dateKey = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const summary = summarizeDaySessions(sessionsMap?.get(dateKey));
    // Preserve saved session's own identifier/app for existing days; default to employee's linked identifier for new days
    const rowAppId = summary ? summary.application_id || defId : defId;
    const rowAppType = summary ? summary.application_type || defType : defType;
    generatedRows.push({
      id: `row-${dateKey}-${d}`,
      date: dateKey,
      orders_count: summary ? String(summary.orders) : '',
      distance: summary ? String(summary.distance) : '',
      fuel_cost: summary ? String(summary.fuel) : '',
      application_id: rowAppId,
      application_type: rowAppType,
      notes: summary?.notes || ''
    });
  }
  return generatedRows;
}

export default function ManualOrdersEntryPage() {
  const { dir } = useLocale();
  const queryClient = useQueryClient();

  // Unified Smart Header Search
  const [headerSearch, setHeaderSearch] = usePageSearch(
    'ابحث باسم المندوب، رقم المفتاح، الهوية، أو اللوحة...'
  );

  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [rosterFilter, setRosterFilter] = useState<'all' | 'missing' | 'complete'>('all');
  const [isRosterCollapsed, setIsRosterCollapsed] = useState(false);
  const [lastFocusedEmployeeId, setLastFocusedEmployeeId] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [activeCol, setActiveCol] = useState<GridColKey>('orders_count');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const todayStr = useMemo(() => formatDateInput(new Date()), []);

  // Absence modal state (works both from delegate cards and per-row in the table)
  const [absenceTarget, setAbsenceTarget] = useState<{
    employee: Employee;
    date: string;
  } | null>(null);
  const [absenceReason, setAbsenceReason] = useState<string>(ABSENCE_REASONS[0]);
  const [customAbsenceReason, setCustomAbsenceReason] = useState('');
  const [localAbsentDays, setLocalAbsentDays] = useState<Record<string, string>>({});
  const [pickerRow, setPickerRow] = useState<EntryRow | null>(null);

  const [rows, setRows] = useState<EntryRow[]>(() => {
    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return generateMonthRows(currentMonthStr);
  });

  // Matrix of input refs for vertical column-first Tab/Enter navigation
  const cellRefs = useRef<Record<GridColKey, Array<HTMLInputElement | null>>>({
    orders_count: [],
    distance: [],
    fuel_cost: []
  });

  const focusCell = (col: GridColKey, rowIdx: number) => {
    const el = cellRefs.current[col]?.[rowIdx];
    if (el) {
      el.focus();
      el.select?.();
      setActiveCol(col);
    }
  };

  const pendingAutoFocusEmpRef = useRef<string | null>(null);

  const isRowPendingEntry = (row: EntryRow): boolean => {
    if (!row?.date) return false;
    const hasSavedSession = Boolean(sessionsByDate.get(row.date)?.length);
    const isAbsent = Boolean(
      selectedEmployee && absentDaysMap[`${selectedEmployee.id}:${row.date}`]
    );
    return !hasSavedSession && !isAbsent;
  };

  // Smart keyboard navigation:
  // - Tab / Shift+Tab moves across the empty (unrecorded & non-absent) day's Orders -> Distance -> Fuel,
  //   skipping already-recorded and absent days so data entry is instant.
  // - Enter saves immediately and returns to the delegate list.
  // - ArrowUp / ArrowDown still navigate freely across all rows in the same column.
  const handleCellKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    colKey: GridColKey,
    rowIdx: number
  ) => {
    const colIdx = GRID_COLS.indexOf(colKey);
    const lastRow = rows.length - 1;

    if (e.key === 'Enter') {
      e.preventDefault();
      if (!saveMutation.isPending) {
        saveMutation.mutate();
      }
      return;
    }

    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      // 1. Move horizontally within the same row: Orders -> Distance -> Fuel
      if (colIdx < GRID_COLS.length - 1) {
        focusCell(GRID_COLS[colIdx + 1], rowIdx);
        return;
      }
      // 2. From Fuel, jump to the next empty (unrecorded & non-absent) row's Orders
      const pendingIndices = rows
        .map((r, i) => (isRowPendingEntry(r) ? i : -1))
        .filter((i) => i >= 0);
      const nextPending = pendingIndices.find((i) => i > rowIdx);
      if (nextPending !== undefined) {
        focusCell(GRID_COLS[0], nextPending);
      } else if (pendingIndices.length > 0 && pendingIndices[0] !== rowIdx) {
        focusCell(GRID_COLS[0], pendingIndices[0]);
      } else if (rowIdx < lastRow) {
        focusCell(GRID_COLS[0], rowIdx + 1);
      }
      return;
    }

    if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault();
      // 1. Move backwards horizontally within the same row: Fuel -> Distance -> Orders
      if (colIdx > 0) {
        focusCell(GRID_COLS[colIdx - 1], rowIdx);
        return;
      }
      // 2. From Orders, jump to the previous empty (unrecorded & non-absent) row's Fuel
      const pendingIndices = rows
        .map((r, i) => (isRowPendingEntry(r) ? i : -1))
        .filter((i) => i >= 0);
      const prevPending = [...pendingIndices].reverse().find((i) => i < rowIdx);
      if (prevPending !== undefined) {
        focusCell(GRID_COLS[GRID_COLS.length - 1], prevPending);
      } else if (rowIdx > 0) {
        focusCell(GRID_COLS[GRID_COLS.length - 1], rowIdx - 1);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (rowIdx < lastRow) {
        focusCell(colKey, rowIdx + 1);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (rowIdx > 0) {
        focusCell(colKey, rowIdx - 1);
      }
    }
  };

  // Expected date keys for the selected month up to YESTERDAY (e.g. today=3 -> days 1..2)
  const expectedDateKeys = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    if (!y || !m) return [] as string[];
    const now = new Date();
    const curY = now.getFullYear();
    const curM = now.getMonth() + 1;
    const curD = now.getDate();
    let endDay: number;
    if (y === curY && m === curM) {
      endDay = Math.max(1, curD - 1);
    } else if (y < curY || (y === curY && m < curM)) {
      endDay = new Date(y, m, 0).getDate();
    } else {
      endDay = 1;
    }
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
        end_date: expectedRangeBounds.end_date,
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

  const identifierOptions = useMemo<IdentifierOption[]>(() => {
    const list = Array.isArray(identifiersRes) ? identifiersRes : [];
    const seen = new Set<string>();
    const opts: IdentifierOption[] = [];
    for (const item of list) {
      const status = String((item as { account_status?: string }).account_status || '').toUpperCase();
      if (item.is_blocked || status === 'SUSPENDED_PERM' || status === 'SUSPENDED_TEMP') continue;
      const code = String(item.code || item.ninja_id || '').trim();
      const appType = String(item.app_name || '').trim();
      if (!code && !appType) continue;
      const val = makeIdentifierValue(appType, code);
      if (seen.has(val)) continue;
      seen.add(val);
      opts.push({
        value: val,
        code,
        appType,
        appKey: resolveAppBrandKey(appType),
        appLabel: formatAppLabel(appType),
        accountName: String(item.name_ar || item.name || item.employee?.name || '').trim(),
        avatar: String(item.avatar || '').trim() || undefined,
        employeeId: String(item.employee_id || item.employee?.id || '')
      });
    }
    return opts;
  }, [identifiersRes]);

  const identifierLookup = useMemo(() => {
    const byVal = new Map<string, IdentifierOption>();
    const byCode = new Map<string, IdentifierOption>();
    for (const opt of identifierOptions) {
      byVal.set(opt.value, opt);
      if (opt.code) byCode.set(opt.code, opt);
    }
    return { byVal, byCode };
  }, [identifierOptions]);

  const selectedDefaultApp = useMemo(
    () => parseEmployeeDefaultApp(selectedEmployee, identifierOptions),
    [selectedEmployee, identifierOptions]
  );

  const isLoadingCards =
    isLoadingEmployees ||
    isLoadingWorking ||
    isLoadingMonthOverview ||
    isLoadingMonthAttendance;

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

  // Map employee_id -> Set of YYYY-MM-DD dates recorded in expectedDateKeys
  const recordedDaysByEmp = useMemo(() => {
    const expectedSet = new Set(expectedDateKeys);
    const map = new Map<string, Set<string>>();
    (monthAllReportsRes?.data || []).forEach((s) => {
      const empId = String(s.employee_id || s.employee?.id || '');
      const dateKey = extractSessionDateKey(s);
      if (!empId || !dateKey || !expectedSet.has(dateKey)) return;
      let days = map.get(empId);
      if (!days) {
        days = new Set<string>();
        map.set(empId, days);
      }
      days.add(dateKey);
    });
    return map;
  }, [monthAllReportsRes, expectedDateKeys]);

  const absenceMutation = useMutation({
    mutationFn: async () => {
      if (!absenceTarget) throw new Error('لم يتم تحديد المندوب');
      const finalReason =
        absenceReason === 'أخرى' ? customAbsenceReason.trim() || 'غياب' : absenceReason;
      return attendanceApi.toggle(
        absenceTarget.employee.id,
        absenceTarget.date,
        'absent',
        finalReason
      );
    },
    onSuccess: () => {
      if (!absenceTarget) return;
      const finalReason =
        absenceReason === 'أخرى' ? customAbsenceReason.trim() || 'غياب' : absenceReason;
      const key = `${absenceTarget.employee.id}:${absenceTarget.date}`;
      setLocalAbsentDays((prev) => ({ ...prev, [key]: finalReason }));
      setRows((prev) =>
        prev.map((r) =>
          r.date === absenceTarget.date && selectedEmployee?.id === absenceTarget.employee.id
            ? { ...r, notes: `غياب: ${finalReason}` }
            : r
        )
      );
      toast.success(`تم تسجيل غياب ${absenceTarget.employee.name} (${finalReason})`);
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-month'] });
      setAbsenceTarget(null);
      setAbsenceReason(ABSENCE_REASONS[0]);
      setCustomAbsenceReason('');
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string } }; message?: string };
      toast.error(e.response?.data?.error || e.message || 'تعذر تسجيل الغياب');
    }
  });

  const openAbsenceModal = (employee: Employee, date: string) => {
    setAbsenceReason(ABSENCE_REASONS[0]);
    setCustomAbsenceReason('');
    setAbsenceTarget({ employee, date });
  };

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
    if (!q) {
      // Show only ACTIVE drivers by default; sick/doc-issue or supervisors appear only when explicitly searched
      return allEmployees.filter((e) => {
        const role = String(e.job_role || '').toUpperCase();
        if (role && role !== 'DRIVER') return false;
        const ws = String((e as { work_status?: string }).work_status || 'ACTIVE').toUpperCase();
        return ws === '' || ws === 'ACTIVE';
      });
    }
    return allEmployees.filter((e) =>
      smartMatch(q, [
        e.name,
        e.national_id,
        e.phone,
        e.motorcycle_number,
        e.key_number,
        e.employee_number
      ])
    );
  }, [allEmployees, headerSearch]);

  // 2. Fetch existing recorded sessions for selected delegate
  const monthBounds = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    if (!y || !m) return { start_date: undefined, end_date: undefined };
    const start_date = `${y}-${String(m).padStart(2, '0')}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const end_date = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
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

  // Rebuild rows cleanly whenever employee, month, or loaded sessions change
  useEffect(() => {
    if (!selectedEmployee) return;
    setRows(generateMonthRows(selectedMonth, sessionsByDate, selectedDefaultApp));
  }, [
    selectedEmployee?.id,
    selectedMonth,
    sessionsByDate,
    selectedDefaultApp.application_id,
    selectedDefaultApp.application_type
  ]);

  // Auto-focus the first empty (unrecorded & non-absent) day's Orders cell once history loads
  useEffect(() => {
    if (!selectedEmployee || isLoadingHistory || rows.length === 0) return;
    if (pendingAutoFocusEmpRef.current !== selectedEmployee.id) return;
    pendingAutoFocusEmpRef.current = null;
    const firstPendingIdx = rows.findIndex((r) => {
      const hasSaved = Boolean(sessionsByDate.get(r.date)?.length);
      const isAbs = Boolean(absentDaysMap[`${selectedEmployee.id}:${r.date}`]);
      return !hasSaved && !isAbs;
    });
    const targetIdx = firstPendingIdx >= 0 ? firstPendingIdx : rows.length - 1;
    setTimeout(() => focusCell('orders_count', targetIdx), 50);
  }, [selectedEmployee?.id, isLoadingHistory, rows, sessionsByDate, absentDaysMap]);

  const handleSelectEmployee = (emp: Employee) => {
    pendingAutoFocusEmpRef.current = emp.id;
    setSelectedEmployee(emp);
  };

  const handleDateChange = (rowId: string, newDate: string) => {
    const summary = summarizeDaySessions(sessionsByDate.get(newDate));
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        if (summary) {
          return {
            ...r,
            date: newDate,
            orders_count: String(summary.orders),
            distance: String(summary.distance),
            fuel_cost: String(summary.fuel),
            application_id: summary.application_id || selectedDefaultApp.application_id,
            application_type: summary.application_type || selectedDefaultApp.application_type,
            notes: summary.notes || r.notes
          };
        }
        return {
          ...r,
          date: newDate,
          application_id: selectedDefaultApp.application_id,
          application_type: selectedDefaultApp.application_type
        };
      })
    );
  };

  const handleRowIdentifierChange = (rowId: string, encodedValue: string) => {
    const [appType = '', appId = ''] = encodedValue.split('||');
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? { ...r, application_type: appType.trim(), application_id: appId.trim() }
          : r
      )
    );
  };

  const handleRowChange = (rowId: string, field: keyof EntryRow, value: string) => {
    const cleanVal =
      field === 'orders_count'
        ? toEnglishDigits(value).replace(/[^0-9]/g, '')
        : field === 'distance' || field === 'fuel_cost'
          ? toEnglishDigits(value).replace(/[^0-9.]/g, '')
          : value;
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, [field]: cleanVal } : r)));
  };

  const handleAddNextDayRow = () => {
    setRows((prev) => {
      const lastRow = prev[prev.length - 1];
      const baseDate = lastRow?.date || `${selectedMonth}-01`;
      const nextDate = addDaysToDateStr(baseDate, 1);
      const summary = summarizeDaySessions(sessionsByDate.get(nextDate));
      return [
        ...prev,
        {
          id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          date: nextDate,
          orders_count: summary ? String(summary.orders) : '',
          distance: summary ? String(summary.distance) : '',
          fuel_cost: summary ? String(summary.fuel) : '',
          application_id: summary
            ? summary.application_id || selectedDefaultApp.application_id
            : selectedDefaultApp.application_id,
          application_type: summary
            ? summary.application_type || selectedDefaultApp.application_type
            : selectedDefaultApp.application_type,
          notes: summary?.notes || ''
        }
      ];
    });
  };

  const handleAddWeekDays = () => {
    setRows((prev) => {
      const lastRow = prev[prev.length - 1];
      let curDate = lastRow?.date || `${selectedMonth}-01`;
      const added: EntryRow[] = [];
      for (let i = 1; i <= 7; i++) {
        curDate = addDaysToDateStr(curDate, 1);
        const summary = summarizeDaySessions(sessionsByDate.get(curDate));
        added.push({
          id: `row-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          date: curDate,
          orders_count: summary ? String(summary.orders) : '',
          distance: summary ? String(summary.distance) : '',
          fuel_cost: summary ? String(summary.fuel) : '',
          application_id: summary
            ? summary.application_id || selectedDefaultApp.application_id
            : selectedDefaultApp.application_id,
          application_type: summary
            ? summary.application_type || selectedDefaultApp.application_type
            : selectedDefaultApp.application_type,
          notes: summary?.notes || ''
        });
      }
      return [...prev, ...added];
    });
  };

  const handleRemoveRow = (rowId: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== rowId) : prev));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedEmployee) throw new Error('يرجى اختيار المندوب أولاً');
      const validEntries = rows
        .filter(
          (r) =>
            r.date &&
            (r.orders_count.trim() !== '' || r.distance.trim() !== '' || r.fuel_cost.trim() !== '')
        )
        .map((r) => ({
          date: r.date,
          orders_count: Math.max(0, parseInt(r.orders_count || '0', 10) || 0),
          distance: Math.max(0, parseFloat(r.distance || '0') || 0),
          fuel_cost: Math.max(0, parseFloat(r.fuel_cost || '0') || 0),
          application_id: r.application_id.trim(),
          application_type: r.application_type.trim() || selectedDefaultApp.application_type || '',
          notes: r.notes.trim() || 'إدخال يدوي من لوحة التحكم'
        }));

      if (validEntries.length === 0) {
        throw new Error('يرجى إدخال عدد الطلبات أو المسافة أو البنزين ليوم واحد على الأقل');
      }

      return workApi.saveManualEntries({
        employee_id: selectedEmployee.id,
        entries: validEntries
      });
    },
    onSuccess: (res) => {
      const savedId = selectedEmployee?.id ? String(selectedEmployee.id) : null;
      toast.success(res.message || `تم حفظ بيانات (${res.count}) أيام عمل بنجاح`);
      if (savedId) {
        // Immediately clear stale "يعمل الآن" status in cached working & employee lists
        queryClient.setQueryData<PaginatedResponse<Employee>>(
          ['all-employees-manual-entry'],
          (old) =>
            old
              ? {
                  ...old,
                  data: (old.data || []).map((e) =>
                    String(e.id) === savedId
                      ? { ...e, is_working: false, is_shift_active: false }
                      : e
                  )
                }
              : old
        );
        queryClient.setQueryData<{ data?: Array<{ id?: string }> }>(
          ['employees-working'],
          (old) =>
            old
              ? {
                  ...old,
                  data: (old.data || []).filter((w) => String(w?.id) !== savedId)
                }
              : old
        );
      }
      queryClient.invalidateQueries({ queryKey: ['employees-working'] });
      queryClient.invalidateQueries({ queryKey: ['all-employees-manual-entry'] });
      queryClient.invalidateQueries({ queryKey: ['employee-recorded-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['manual-entry-month-overview'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['daily-report'] });
      queryClient.invalidateQueries({ queryKey: ['employee-orders-reports'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      if (savedId) setLastFocusedEmployeeId(savedId);
      setSelectedEmployee(null);
      setHeaderSearch('');
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string; message?: string } }; message?: string };
      toast.error(
        e.response?.data?.error ||
          e.response?.data?.message ||
          e.message ||
          'حدث خطأ أثناء حفظ البيانات'
      );
    }
  });

  const formTotals = useMemo(() => {
    let orders = 0;
    let km = 0;
    let fuel = 0;
    rows.forEach((r) => {
      orders += parseInt(r.orders_count || '0', 10) || 0;
      km += parseFloat(r.distance || '0') || 0;
      fuel += parseFloat(r.fuel_cost || '0') || 0;
    });
    return { orders, km, fuel };
  }, [rows]);

  const rosterItems = useMemo(() => {
    return filteredEmployees.map((emp) => {
      const isWorking =
        workingSet.has(String(emp.id)) || Boolean(emp.is_working || emp.is_shift_active);
      const recordedDays = recordedDaysByEmp.get(String(emp.id));
      let coveredCount = 0;
      expectedDateKeys.forEach((dk) => {
        if (recordedDays?.has(dk) || absentDaysMap[`${emp.id}:${dk}`]) {
          coveredCount++;
        }
      });
      const missingDays = Math.max(0, expectedDateKeys.length - coveredCount);
      const needsRedFrame = !isWorking && missingDays > 0;
      return { emp, isWorking, coveredCount, missingDays, needsRedFrame };
    });
  }, [filteredEmployees, workingSet, recordedDaysByEmp, expectedDateKeys, absentDaysMap]);

  const rosterSummary = useMemo(() => {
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

  const selectedEmployeeMeta = useMemo(() => {
    if (!selectedEmployee) return null;
    return (
      rosterItems.find((item) => String(item.emp.id) === String(selectedEmployee.id)) || null
    );
  }, [rosterItems, selectedEmployee]);

  // Scroll back to the exact delegate row after saving
  useEffect(() => {
    if (!lastFocusedEmployeeId) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        const el = cardRefs.current[lastFocusedEmployeeId];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [lastFocusedEmployeeId, visibleRoster.length]);

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-3' dir={dir}>
        {/* Single-Row Clean Page Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>
              الإدخال اليدوي للطلبات
            </h1>
            <Badge
              variant='secondary'
              className='rounded-full px-2.5 py-0.5 font-mono text-xs font-bold'
            >
              {rosterSummary.all} مندوب
            </Badge>
            {rosterSummary.missing > 0 && (
              <Badge className='rounded-full bg-red-500/12 px-2.5 py-0.5 text-xs font-bold text-red-700 hover:bg-red-500/12 dark:text-red-300'>
                {rosterSummary.missing} ناقص أيام
              </Badge>
            )}
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div className='flex items-center gap-1.5 rounded-xl border border-input bg-card px-2.5'>
              <Calendar className='size-4 text-muted-foreground' />
              <Input
                type='month'
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                className='h-10 w-[148px] border-0 bg-transparent px-1 font-mono text-base font-bold shadow-none focus-visible:ring-0 md:text-sm'
              />
            </div>

            {selectedEmployee && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => {
                  if (selectedEmployee?.id) setLastFocusedEmployeeId(String(selectedEmployee.id));
                  setSelectedEmployee(null);
                }}
                className='min-h-10 gap-1.5 rounded-full px-4 font-bold lg:hidden'
              >
                <span>قائمة المناديب</span>
                <ArrowLeft className='size-3.5 ltr:rotate-180' />
              </Button>
            )}
          </div>
        </div>

        {/* Unified Master-Detail Split Ledger Card */}
        <div
          className={cn(
            'flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] border border-border bg-card shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none',
            isRosterCollapsed && selectedEmployee
              ? 'lg:grid lg:grid-cols-[minmax(0,1fr)]'
              : 'lg:grid lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[265px_minmax(0,1fr)]'
          )}
        >
          {/* Right Rail: Compact Interactive Delegate Roster */}
          <aside
            className={cn(
              'min-h-0 flex-col border-b border-border/70 bg-muted/15 lg:border-b-0 lg:border-e',
              selectedEmployee ? (isRosterCollapsed ? 'hidden' : 'hidden lg:flex') : 'flex flex-1'
            )}
          >
            {/* Roster Filter Pills */}
            <div className='flex items-center gap-1 border-b border-border/70 px-2 py-2'>
              {(
                [
                  { id: 'all', label: 'الكل', count: rosterSummary.all },
                  { id: 'missing', label: 'ناقص', count: rosterSummary.missing },
                  { id: 'complete', label: 'مكتمل', count: rosterSummary.complete }
                ] as const
              ).map((tab) => {
                const isActive = rosterFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type='button'
                    onClick={() => setRosterFilter(tab.id)}
                    className={cn(
                      'flex flex-1 cursor-pointer items-center justify-center gap-0.5 rounded-full px-1.5 py-1 text-[10px] font-bold whitespace-nowrap transition-all',
                      isActive
                        ? tab.id === 'missing'
                          ? 'bg-red-600 text-white shadow-xs'
                          : 'bg-foreground text-background shadow-xs'
                        : 'bg-background/80 text-muted-foreground hover:bg-background hover:text-foreground'
                    )}
                  >
                    <span>{tab.label}</span>
                    <span className='font-mono opacity-80'>({tab.count})</span>
                  </button>
                );
              })}
            </div>

            {/* Roster Rows */}
            <div className='flex-1 divide-y divide-border/50 overflow-y-auto lg:max-h-[calc(100vh-250px)]'>
              {isLoadingCards ? (
                <ManualEntryRosterSkeleton count={10} />
              ) : visibleRoster.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-2 px-4 py-14 text-center'>
                  <Users className='size-7 text-muted-foreground/55' />
                  <p className='text-xs font-bold text-muted-foreground'>
                    لا يوجد مندوب مطابق للبحث أو الفلتر
                  </p>
                  {(headerSearch.trim() || rosterFilter !== 'all') && (
                    <button
                      type='button'
                      onClick={() => {
                        setHeaderSearch('');
                        setRosterFilter('all');
                      }}
                      className='cursor-pointer text-xs font-bold text-[#e15200] hover:underline'
                    >
                      عرض جميع المناديب
                    </button>
                  )}
                </div>
              ) : (
                visibleRoster.map(({ emp, isWorking, missingDays, needsRedFrame }) => {
                  const isSelected = String(selectedEmployee?.id) === String(emp.id);
                  const isLastFocused = lastFocusedEmployeeId === String(emp.id);

                  return (
                    <button
                      key={emp.id}
                      ref={(el) => {
                        cardRefs.current[String(emp.id)] = el;
                      }}
                      type='button'
                      onClick={() => handleSelectEmployee(emp)}
                      className={cn(
                        'flex w-full cursor-pointer items-center justify-between gap-2.5 px-3.5 py-2.5 text-start transition-colors',
                        isSelected
                          ? 'border-s-4 border-s-[#e15200] bg-[#e15200]/[0.09]'
                          : needsRedFrame
                            ? 'bg-red-500/[0.04] hover:bg-red-500/[0.08]'
                            : 'hover:bg-muted/50',
                        !isSelected &&
                          isLastFocused &&
                          'bg-emerald-500/[0.06] ring-1 ring-inset ring-emerald-500/60'
                      )}
                    >
                      <div className='flex min-w-0 flex-1 items-center gap-2.5'>
                        <Avatar className='size-9 shrink-0 border border-border/80'>
                          <AvatarImage src={emp.personal_image} alt={emp.name} />
                          <AvatarFallback className='bg-[#212121] text-[11px] font-bold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'>
                            {emp.name?.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div className='min-w-0 flex-1'>
                          <div className='flex items-center gap-1.5'>
                            <p
                              className={cn(
                                'truncate text-[13px] font-extrabold',
                                isSelected ? 'text-[#e15200] dark:text-[#ff8d4c]' : 'text-foreground'
                              )}
                            >
                              {emp.name}
                            </p>
                          </div>
                          <div className='mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground'>
                            {emp.key_number && (
                              <span className='font-mono font-bold text-[#e15200] dark:text-[#ff8d4c]'>
                                #{emp.key_number}
                              </span>
                            )}
                            <span className='inline-flex items-center gap-1 truncate font-mono'>
                              {emp.motorcycle_number ? (
                                <>
                                  <Bike className='size-3 shrink-0' />
                                  {emp.motorcycle_number}
                                </>
                              ) : (
                                emp.national_id || '—'
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className='shrink-0'>
                        {isWorking ? (
                          <span className='inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300'>
                            يعمل
                          </span>
                        ) : missingDays > 0 ? (
                          <span className='inline-flex rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:text-red-300'>
                            ناقص {missingDays}
                          </span>
                        ) : (
                          <span className='inline-flex rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300'>
                            مكتمل
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Left Workspace Pane: Readiness Overview OR Live Excel Entry Ledger */}
          <section
            className={cn(
              'min-h-0 min-w-0 flex-1 flex-col bg-card',
              !selectedEmployee ? 'hidden lg:flex' : 'flex'
            )}
          >
            {!selectedEmployee ? (
              <div className='flex flex-1 flex-col items-center justify-center p-6 text-center lg:p-10'>
                <div className='flex w-full max-w-lg flex-col items-center gap-5'>
                  <div className='flex size-14 items-center justify-center rounded-2xl bg-[#e15200]/12 text-[#e15200] dark:text-[#ff8d4c]'>
                    <ClipboardList className='size-7' />
                  </div>

                  <div className='space-y-1.5'>
                    <h2 className='text-lg font-black text-foreground'>
                      اختر مندوباً من القائمة لفتح دفتر الإدخال السريع
                    </h2>
                    <p className='text-xs font-semibold text-muted-foreground'>
                      جميع المناديب والأيام غير المسجلة لشهر{' '}
                      <span className='font-mono font-bold text-foreground'>{selectedMonth}</span>{' '}
                      تظهر مباشرة في القائمة الجانبية
                    </p>
                  </div>

                  <div className='grid w-full grid-cols-3 gap-2.5'>
                    <div className='rounded-2xl border border-border/80 bg-muted/25 p-3'>
                      <p className='text-[11px] font-bold text-muted-foreground'>إجمالي المناديب</p>
                      <p className='mt-1 font-mono text-2xl font-black text-foreground'>
                        {rosterSummary.all}
                      </p>
                    </div>
                    <div className='rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3'>
                      <p className='text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                        مكتمل / يعمل
                      </p>
                      <p className='mt-1 font-mono text-2xl font-black text-emerald-700 dark:text-emerald-300'>
                        {rosterSummary.complete}
                      </p>
                    </div>
                    <div className='rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-3'>
                      <p className='text-[11px] font-bold text-red-700 dark:text-red-300'>
                        ناقص أيام
                      </p>
                      <p className='mt-1 font-mono text-2xl font-black text-red-700 dark:text-red-300'>
                        {rosterSummary.missing}
                      </p>
                    </div>
                  </div>

                  {(rosterSummary.firstMissingEmployee || visibleRoster[0]?.emp) && (
                    <Button
                      type='button'
                      onClick={() =>
                        handleSelectEmployee(
                          rosterSummary.firstMissingEmployee || visibleRoster[0].emp
                        )
                      }
                      className='h-11 gap-2 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-6 text-sm font-extrabold text-white shadow-sm hover:opacity-95'
                    >
                      <span>
                        {rosterSummary.firstMissingEmployee
                          ? `فتح أول مندوب ناقص: ${rosterSummary.firstMissingEmployee.name}`
                          : `فتح أول مندوب: ${visibleRoster[0].emp.name}`}
                      </span>
                      <ArrowLeft className='size-4 ltr:rotate-180' />
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className='flex min-h-0 flex-1 flex-col'>
                {/* Integrated Top Delegate Summary & Actions Strip */}
                <div className='flex flex-wrap items-center justify-between gap-2.5 border-b border-border/70 bg-muted/20 px-3 py-2.5'>
                  <div className='flex min-w-0 flex-wrap items-center gap-2.5'>
                    <div className='flex min-w-0 items-center gap-2'>
                      <Button
                        type='button'
                        variant='outline'
                        size='icon'
                        onClick={() => setIsRosterCollapsed((prev) => !prev)}
                        className='hidden size-8 shrink-0 rounded-lg lg:inline-flex'
                        title={isRosterCollapsed ? 'إظهار قائمة المناديب' : 'طي قائمة المناديب'}
                        aria-label={
                          isRosterCollapsed ? 'إظهار قائمة المناديب' : 'طي قائمة المناديب'
                        }
                      >
                        {isRosterCollapsed ? (
                          <PanelRightOpen className='size-4' />
                        ) : (
                          <PanelRightClose className='size-4' />
                        )}
                      </Button>
                      <Avatar className='size-9 shrink-0 border border-border'>
                        <AvatarImage
                          src={selectedEmployee.personal_image}
                          alt={selectedEmployee.name}
                        />
                        <AvatarFallback className='bg-[#212121] text-xs font-bold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'>
                          {selectedEmployee.name?.slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className='min-w-0'>
                        <div className='flex flex-wrap items-center gap-1.5'>
                          <h2 className='truncate text-sm font-black text-foreground'>
                            {selectedEmployee.name}
                          </h2>
                          {selectedEmployee.key_number && (
                            <Badge
                              variant='outline'
                              className='border-[#e15200]/35 bg-[#e15200]/10 font-mono text-[10px] font-bold text-[#e15200] dark:text-[#ff8d4c]'
                            >
                              <KeyRound className='me-0.5 size-2.5' />#{selectedEmployee.key_number}
                            </Badge>
                          )}
                          {selectedEmployeeMeta && !selectedEmployeeMeta.isWorking && selectedEmployeeMeta.missingDays > 0 && (
                            <Badge className='bg-red-500/15 text-[10px] font-bold text-red-700 hover:bg-red-500/15 dark:text-red-300'>
                              ناقص {selectedEmployeeMeta.missingDays} أيام
                            </Badge>
                          )}
                        </div>
                        <div className='mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold'>
                          <span className='inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400'>
                            <Package className='size-3' />
                            الطلبات: <strong className='font-mono text-xs'>{formTotals.orders}</strong>
                          </span>
                          <span className='inline-flex items-center gap-1 text-sky-600 dark:text-sky-400'>
                            <Route className='size-3' />
                            المسافة: <strong className='font-mono text-xs'>{formTotals.km.toFixed(1)}</strong> كم
                          </span>
                          <span className='inline-flex items-center gap-1 text-amber-600 dark:text-amber-400'>
                            <Fuel className='size-3' />
                            البنزين: <strong className='font-mono text-xs'>{formTotals.fuel.toFixed(1)}</strong> ر.س
                          </span>
                          <span className='inline-flex items-center gap-1 text-muted-foreground'>
                            <CheckCircle2 className='size-3 text-emerald-600' />
                            مسجل:{' '}
                            <strong className='font-mono text-foreground'>{sessionsByDate.size}</strong> ي
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className='flex flex-wrap items-center gap-1.5'>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      onClick={() => void refetchEmployeeHistory()}
                      className='size-8 rounded-lg'
                      aria-label='تحديث'
                    >
                      <RefreshCw className={cn('size-3.5', isLoadingHistory && 'animate-spin')} />
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={handleAddNextDayRow}
                      className='h-8 gap-1 rounded-lg px-2.5 text-xs font-bold'
                    >
                      <Plus className='size-3.5' />
                      <span>+ يوم</span>
                    </Button>
                    <Button
                      type='button'
                      variant='secondary'
                      size='sm'
                      onClick={handleAddWeekDays}
                      className='h-8 rounded-lg px-2.5 text-xs font-bold'
                    >
                      +7 أيام
                    </Button>
                    <LoadingButton
                      type='button'
                      loading={saveMutation.isPending}
                      loadingLabel='جاري الحفظ...'
                      onClick={() => saveMutation.mutate()}
                      className='h-8 gap-1.5 rounded-lg bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-3 text-xs font-extrabold text-white hover:opacity-95'
                    >
                      <Save className='size-3.5' />
                      <span>حفظ واعتماد</span>
                    </LoadingButton>
                  </div>
                </div>

                {/* Vertical Tab Hint Bar */}
                <div className='flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-background/60 px-3 py-1 text-[10px] font-semibold text-muted-foreground'>
                  <span>
                    ترتيب الإدخال السريع:{' '}
                    <strong className='text-emerald-600 dark:text-emerald-400'>1. الطلبات</strong> ←{' '}
                    <strong className='text-sky-600 dark:text-sky-400'>2. المسافات</strong> ←{' '}
                    <strong className='text-amber-600 dark:text-amber-400'>3. البنزين</strong>
                  </span>
                  <span className='rounded-full bg-muted px-2 py-0.5 font-mono text-[10px]'>
                    Tab / Enter = السطر التالي ↓
                  </span>
                </div>

                {/* Clean Excel-Grade Entry Table Inside the Big Card */}
                <div className='flex-1 overflow-auto overscroll-contain lg:max-h-[calc(100vh-310px)]'>
                  <Table>
                    <TableHeader>
                      <TableRow className='bg-muted/45 hover:bg-muted/45'>
                        <TableHead className='w-7 px-1 text-center font-mono text-[11px]'>#</TableHead>
                        <TableHead className='w-[128px] px-1.5 text-[11px] font-bold'>
                          التاريخ / اليوم
                        </TableHead>
                        <TableHead
                          className={cn(
                            'w-[76px] px-1 text-center text-[11px] font-extrabold whitespace-nowrap transition-colors',
                            activeCol === 'orders_count' &&
                              'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          )}
                        >
                          1. الطلبات ↓
                        </TableHead>
                        <TableHead
                          className={cn(
                            'w-[78px] px-1 text-center text-[11px] font-extrabold whitespace-nowrap transition-colors',
                            activeCol === 'distance' &&
                              'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          )}
                        >
                          2. كم ↓
                        </TableHead>
                        <TableHead
                          className={cn(
                            'w-[78px] px-1 text-center text-[11px] font-extrabold whitespace-nowrap transition-colors',
                            activeCol === 'fuel_cost' &&
                              'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          )}
                        >
                          3. بنزين ↓
                        </TableHead>
                        <TableHead className='min-w-[140px] px-1.5 text-[11px] font-bold'>
                          المعرف والتطبيق
                        </TableHead>
                        <TableHead className='w-[80px] px-1 text-center text-[11px] font-bold'>
                          إجراء
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((row, idx) => {
                        const existingForDay = sessionsByDate.get(row.date);
                        const hasExisting = Boolean(existingForDay && existingForDay.length > 0);
                        const rowAbsentReason =
                          absentDaysMap[`${selectedEmployee.id}:${row.date}`] || '';
                        const isAllZero =
                          !hasExisting &&
                          (!row.orders_count || Number(row.orders_count) === 0) &&
                          (!row.distance || Number(row.distance) === 0) &&
                          (!row.fuel_cost || Number(row.fuel_cost) === 0);
                        const isEmpWorkingToday =
                          row.date === todayStr &&
                          (workingSet.has(String(selectedEmployee.id)) ||
                            Boolean(
                              selectedEmployee.is_working || selectedEmployee.is_shift_active
                            ));
                        const isRowRed = isAllZero && !rowAbsentReason && !isEmpWorkingToday;

                        return (
                          <TableRow
                            key={row.id}
                            className={cn(
                              'transition-colors',
                              isRowRed
                                ? 'bg-red-500/[0.06] ring-1 ring-inset ring-red-500/40'
                                : rowAbsentReason
                                  ? 'bg-amber-500/[0.06]'
                                  : hasExisting && 'bg-emerald-500/[0.04]'
                            )}
                          >
                            <TableCell className='px-1 py-1.5 text-center font-mono text-[11px] font-bold text-muted-foreground'>
                              {idx + 1}
                            </TableCell>

                            <TableCell className='px-1.5 py-1.5'>
                              <div className='flex w-[120px] flex-col gap-0.5'>
                                <Input
                                  type='date'
                                  value={row.date}
                                  onChange={(e) => handleDateChange(row.id, e.target.value)}
                                  className='h-7 w-full rounded-md px-1 font-mono text-[11px] font-bold'
                                />
                                <div className='flex items-center justify-between gap-1 px-0.5'>
                                  <span className='truncate text-[10px] font-bold text-muted-foreground'>
                                    {formatArabicDayName(row.date)}
                                  </span>
                                  {rowAbsentReason ? (
                                    <span className='shrink-0 rounded bg-amber-500/15 px-1 text-[9px] font-bold text-amber-700 dark:text-amber-300'>
                                      غائب
                                    </span>
                                  ) : hasExisting ? (
                                    <span className='shrink-0 rounded bg-emerald-500/15 px-1 text-[9px] font-bold text-emerald-700 dark:text-emerald-300'>
                                      مسجل
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </TableCell>

                            {/* 1. Orders Column */}
                            <TableCell
                              className={cn(
                                'px-1 py-1.5',
                                activeCol === 'orders_count' && 'bg-emerald-500/[0.04]'
                              )}
                            >
                              <Input
                                ref={(el) => {
                                  cellRefs.current.orders_count[idx] = el;
                                }}
                                type='text'
                                inputMode='numeric'
                                placeholder='0'
                                value={row.orders_count}
                                onFocus={() => setActiveCol('orders_count')}
                                onKeyDown={(e) => handleCellKeyDown(e, 'orders_count', idx)}
                                onChange={(e) =>
                                  handleRowChange(row.id, 'orders_count', e.target.value)
                                }
                                className='h-8 rounded-md px-1 text-center font-mono text-sm font-extrabold focus-visible:ring-emerald-500 md:text-xs'
                              />
                            </TableCell>

                            {/* 2. Distance Column */}
                            <TableCell
                              className={cn(
                                'px-1 py-1.5',
                                activeCol === 'distance' && 'bg-sky-500/[0.04]'
                              )}
                            >
                              <Input
                                ref={(el) => {
                                  cellRefs.current.distance[idx] = el;
                                }}
                                type='text'
                                inputMode='decimal'
                                placeholder='0'
                                value={row.distance}
                                onFocus={() => setActiveCol('distance')}
                                onKeyDown={(e) => handleCellKeyDown(e, 'distance', idx)}
                                onChange={(e) =>
                                  handleRowChange(row.id, 'distance', e.target.value)
                                }
                                className='h-8 rounded-md px-1 text-center font-mono text-sm font-bold focus-visible:ring-sky-500 md:text-xs'
                              />
                            </TableCell>

                            {/* 3. Fuel Column */}
                            <TableCell
                              className={cn(
                                'px-1 py-1.5',
                                activeCol === 'fuel_cost' && 'bg-amber-500/[0.04]'
                              )}
                            >
                              <Input
                                ref={(el) => {
                                  cellRefs.current.fuel_cost[idx] = el;
                                }}
                                type='text'
                                inputMode='decimal'
                                placeholder='0'
                                value={row.fuel_cost}
                                onFocus={() => setActiveCol('fuel_cost')}
                                onKeyDown={(e) => handleCellKeyDown(e, 'fuel_cost', idx)}
                                onChange={(e) =>
                                  handleRowChange(row.id, 'fuel_cost', e.target.value)
                                }
                                className='h-8 rounded-md px-1 text-center font-mono text-sm font-bold focus-visible:ring-amber-500 md:text-xs'
                              />
                            </TableCell>

                            {/* 4. Identifier & App Column */}
                            <TableCell className='px-1.5 py-1.5'>
                              {(() => {
                                const currentVal = makeIdentifierValue(
                                  row.application_type,
                                  row.application_id
                                );
                                const defaultVal = makeIdentifierValue(
                                  selectedDefaultApp.application_type,
                                  selectedDefaultApp.application_id
                                );
                                const isDifferentFromDefault =
                                  Boolean(row.application_id || row.application_type) &&
                                  currentVal !== defaultVal;
                                const matchedOpt =
                                  identifierLookup.byVal.get(currentVal) ||
                                  (row.application_id
                                    ? identifierLookup.byCode.get(row.application_id)
                                    : undefined);

                                return (
                                  <ManualIdentifierTrigger
                                    rowAppType={row.application_type}
                                    rowAppId={row.application_id}
                                    matchedOption={matchedOpt}
                                    appLabel={formatAppLabel(row.application_type)}
                                    isDifferentFromDefault={isDifferentFromDefault}
                                    onClick={() => setPickerRow(row)}
                                  />
                                );
                              })()}
                            </TableCell>

                            <TableCell className='px-1 py-1.5 text-center'>
                              <div className='inline-flex items-center justify-center gap-0.5'>
                                <Button
                                  type='button'
                                  size='sm'
                                  variant='outline'
                                  onClick={() => openAbsenceModal(selectedEmployee, row.date)}
                                  className={cn(
                                    'h-7 gap-0.5 rounded-md px-1.5 text-[10px] font-bold',
                                    rowAbsentReason
                                      ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                      : 'border-red-500/40 text-red-600 hover:bg-red-500/10 dark:text-red-400'
                                  )}
                                >
                                  <UserX className='size-3' />
                                  <span>{rowAbsentReason ? 'غائب' : 'غياب'}</span>
                                </Button>
                                <Button
                                  type='button'
                                  variant='ghost'
                                  size='icon'
                                  disabled={rows.length <= 1}
                                  onClick={() => handleRemoveRow(row.id)}
                                  className='size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive'
                                  aria-label='حذف السطر'
                                >
                                  <Trash2 className='size-3.5' />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                    <TableFooter>
                      <TableRow className='bg-muted/50 font-extrabold'>
                        <TableCell colSpan={2} className='px-2 py-2 text-[11px]'>
                          الإجمالي ({rows.length} ي)
                        </TableCell>
                        <TableCell className='px-1 py-2 text-center font-mono text-xs text-emerald-600 dark:text-emerald-400'>
                          {formTotals.orders}
                        </TableCell>
                        <TableCell className='px-1 py-2 text-center font-mono text-xs text-sky-600 dark:text-sky-400'>
                          {formTotals.km.toFixed(1)}
                        </TableCell>
                        <TableCell className='px-1 py-2 text-center font-mono text-xs text-amber-600 dark:text-amber-400'>
                          {formTotals.fuel.toFixed(1)}
                        </TableCell>
                        <TableCell colSpan={2} className='px-1 py-2'></TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Absence Reason Modal (Dropdown + Custom Note) */}
      <Dialog
        open={Boolean(absenceTarget)}
        onOpenChange={(open) => {
          if (!open) setAbsenceTarget(null);
        }}
      >
        <DialogContent dir={dir} showCloseButton={false} className='p-5 sm:max-w-md'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2 text-base font-extrabold'>
              <UserX className='size-5 text-red-600' />
              <span>تسجيل غياب للمندوب</span>
            </DialogTitle>
          </DialogHeader>

          {absenceTarget && (
            <div className='flex flex-col gap-4'>
              <div className='flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-sm'>
                <span className='font-extrabold text-foreground'>
                  {absenceTarget.employee.name}
                </span>
                <span className='font-mono text-xs font-bold text-muted-foreground'>
                  {absenceTarget.date}
                </span>
              </div>

              <div className='flex flex-col gap-1.5'>
                <label className='text-xs font-bold text-foreground'>سبب الغياب</label>
                <select
                  value={absenceReason}
                  onChange={(e) => setAbsenceReason(e.target.value)}
                  className='h-11 w-full rounded-xl border border-input bg-background px-3 text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring md:text-sm'
                >
                  {ABSENCE_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </div>

              {absenceReason === 'أخرى' && (
                <div className='flex flex-col gap-1.5'>
                  <label className='text-xs font-bold text-foreground'>اكتب سبب الغياب</label>
                  <Input
                    type='text'
                    value={customAbsenceReason}
                    onChange={(e) => setCustomAbsenceReason(e.target.value)}
                    placeholder='اكتب السبب هنا...'
                    className='h-11 rounded-xl text-base md:text-sm'
                    autoFocus
                  />
                </div>
              )}

              <div className='flex items-center justify-end gap-2 pt-1'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setAbsenceTarget(null)}
                  className='h-11 rounded-xl px-4 font-bold'
                >
                  إلغاء
                </Button>
                <LoadingButton
                  type='button'
                  loading={absenceMutation.isPending}
                  loadingLabel='جاري التسجيل...'
                  onClick={() => absenceMutation.mutate()}
                  className='h-11 rounded-xl bg-red-600 px-5 font-extrabold text-white hover:bg-red-700'
                >
                  تأكيد تسجيل الغياب
                </LoadingButton>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Visual App-First Identifier Picker Dialog */}
      <ManualIdentifierPickerDialog
        open={Boolean(pickerRow)}
        onClose={() => setPickerRow(null)}
        options={identifierOptions}
        currentValue={
          pickerRow ? makeIdentifierValue(pickerRow.application_type, pickerRow.application_id) : ''
        }
        currentAppType={pickerRow?.application_type || selectedDefaultApp.application_type || ''}
        employeeId={selectedEmployee ? String(selectedEmployee.id) : ''}
        rowDateLabel={pickerRow ? formatArabicDayName(pickerRow.date) : undefined}
        onSelect={(val) => {
          if (pickerRow) handleRowIdentifierChange(pickerRow.id, val);
        }}
      />
    </PageContainer>
  );
}
