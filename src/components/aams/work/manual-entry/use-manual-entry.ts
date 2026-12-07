'use client';

import { useState, useMemo, useEffect, useRef, type KeyboardEvent } from 'react';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { Employee } from '@/types/aams';
import {
  ABSENCE_REASONS,
  GRID_COLS,
  addDaysToDateStr,
  formatDateInput,
  generateMonthRows,
  summarizeDaySessions,
  type AbsenceTarget,
  type EntryRow,
  type GridColKey,
  type RosterFilter
} from './manual-entry-helpers';
import { useManualEntryQueries } from './use-manual-entry-queries';
import { useManualEntryMutations } from './use-manual-entry-mutations';

export function useManualEntry() {
  // Unified Smart Header Search
  const [headerSearch, setHeaderSearch] = usePageSearch(
    'ابحث باسم المندوب، رقم المفتاح، الهوية، أو اللوحة...'
  );

  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>('all');
  const [lastFocusedEmployeeId, setLastFocusedEmployeeId] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [activeCol, setActiveCol] = useState<GridColKey>('orders_count');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const todayStr = useMemo(() => formatDateInput(new Date()), []);

  // Absence modal state (works both from delegate cards and per-row in the table)
  const [absenceTarget, setAbsenceTarget] = useState<AbsenceTarget | null>(null);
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

  const pendingAutoFocusEmpRef = useRef<string | null>(null);

  const {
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
  } = useManualEntryQueries({
    selectedMonth,
    selectedEmployee,
    selectedBranchId,
    headerSearch,
    rosterFilter,
    localAbsentDays
  });

  const { absenceMutation, saveMutation } = useManualEntryMutations({
    selectedEmployee,
    setSelectedEmployee,
    setLastFocusedEmployeeId,
    setHeaderSearch,
    rows,
    setRows,
    selectedDefaultApp,
    absenceTarget,
    setAbsenceTarget,
    absenceReason,
    setAbsenceReason,
    customAbsenceReason,
    setCustomAbsenceReason,
    setLocalAbsentDays
  });

  const focusCell = (col: GridColKey, rowIdx: number) => {
    const el = cellRefs.current[col]?.[rowIdx];
    if (el) {
      el.focus();
      el.select?.();
      setActiveCol(col);
    }
  };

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
      if (colIdx < GRID_COLS.length - 1) {
        focusCell(GRID_COLS[colIdx + 1], rowIdx);
        return;
      }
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
      if (colIdx > 0) {
        focusCell(GRID_COLS[colIdx - 1], rowIdx);
        return;
      }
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

  const openAbsenceModal = (employee: Employee, date: string) => {
    setAbsenceReason(ABSENCE_REASONS[0]);
    setCustomAbsenceReason('');
    setAbsenceTarget({ employee, date });
  };

  const handleSelectEmployee = (emp: Employee) => {
    pendingAutoFocusEmpRef.current = emp.id;
    setSelectedEmployee(emp);
  };

  const handleSelectBranch = (branchId: string) => {
    setSelectedBranchId(branchId);
    if (selectedEmployee) {
      const empBranchKey = String(
        selectedEmployee.branch_id ||
          selectedEmployee.branch?.id ||
          selectedEmployee.branch?.name ||
          ''
      ).trim();
      if (empBranchKey !== branchId) {
        setSelectedEmployee(null);
      }
    }
  };

  const handleDateChange = (rowId: string, newDate: string) => {
    const summary = summarizeDaySessions(sessionsByDate.get(newDate));
    setRows((prev) => {
      const alreadyHasRowForDate = prev.some((r) => r.id !== rowId && r.date === newDate);
      return prev.map((r) => {
        if (r.id !== rowId) return r;
        // Adding a 2nd app/identifier row on an existing date: keep user's entered values intact
        if (alreadyHasRowForDate) {
          return { ...r, date: newDate };
        }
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
      });
    });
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

  return {
    availableBranches,
    activeBranchId,
    handleSelectBranch,
    headerSearch,
    setHeaderSearch,
    selectedEmployee,
    setSelectedEmployee,
    rosterFilter,
    setRosterFilter,
    lastFocusedEmployeeId,
    setLastFocusedEmployeeId,
    cardRefs,
    activeCol,
    setActiveCol,
    selectedMonth,
    setSelectedMonth,
    todayStr,
    absenceTarget,
    setAbsenceTarget,
    absenceReason,
    setAbsenceReason,
    customAbsenceReason,
    setCustomAbsenceReason,
    pickerRow,
    setPickerRow,
    rows,
    cellRefs,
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
    visibleRoster,
    formTotals,
    absenceMutation,
    saveMutation,
    handleCellKeyDown,
    openAbsenceModal,
    handleSelectEmployee,
    handleDateChange,
    handleRowIdentifierChange,
    handleRowChange,
    handleAddNextDayRow,
    handleAddWeekDays,
    handleRemoveRow
  };
}
