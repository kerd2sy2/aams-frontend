'use client';

import type { Dispatch, SetStateAction } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { attendanceApi, workApi } from '@/lib/aams/services';
import type { Employee, PaginatedResponse } from '@/types/aams';
import { ABSENCE_REASONS, type AbsenceTarget, type EntryRow } from './manual-entry-helpers';

interface UseManualEntryMutationsParams {
  selectedEmployee: Employee | null;
  setSelectedEmployee: Dispatch<SetStateAction<Employee | null>>;
  setLastFocusedEmployeeId: Dispatch<SetStateAction<string | null>>;
  setHeaderSearch: (value: string) => void;
  rows: EntryRow[];
  setRows: Dispatch<SetStateAction<EntryRow[]>>;
  selectedDefaultApp: { application_id: string; application_type: string };
  absenceTarget: AbsenceTarget | null;
  setAbsenceTarget: Dispatch<SetStateAction<AbsenceTarget | null>>;
  absenceReason: string;
  setAbsenceReason: Dispatch<SetStateAction<string>>;
  customAbsenceReason: string;
  setCustomAbsenceReason: Dispatch<SetStateAction<string>>;
  setLocalAbsentDays: Dispatch<SetStateAction<Record<string, string>>>;
}

export function useManualEntryMutations({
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
}: UseManualEntryMutationsParams) {
  const queryClient = useQueryClient();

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
            ? { ...r, application_id: '', application_type: '', notes: `غياب: ${finalReason}` }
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
        queryClient.setQueryData<{ data?: Array<{ id?: string }> }>(['employees-working'], (old) =>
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
      const e = err as {
        response?: { data?: { error?: string; message?: string } };
        message?: string;
      };
      toast.error(
        e.response?.data?.error ||
          e.response?.data?.message ||
          e.message ||
          'حدث خطأ أثناء حفظ البيانات'
      );
    }
  });

  return { absenceMutation, saveMutation };
}
