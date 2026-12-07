'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatsSkeleton } from '@/components/aams/skeletons';
import { Icons } from '@/components/icons';
import { attendanceApi } from '@/lib/aams/services';
import type { AttendanceInfo, AttendanceResponse } from '@/types/aams';
import {
  compareByKeyAsc,
  formatArabicDateLabel,
  getInitialAttendanceDate,
  getRiyadhToday,
  getStatusMeta,
  shiftDateStr,
  type FilterTab
} from '@/components/aams/attendance/utils';
import { AttendanceSummaryAndFilter } from '@/components/aams/attendance/AttendanceSummaryAndFilter';
import { AttendanceDriversList } from '@/components/aams/attendance/AttendanceDriversList';
import { AttendanceReasonSheet } from '@/components/aams/attendance/AttendanceReasonSheet';

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const [todayStr, setTodayStr] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery] = usePageSearch('ابحث في حضور المناديب بالاسم أو الهوية أو الفرع...');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [editingEmp, setEditingEmp] = useState<AttendanceInfo | null>(null);
  const [editStatus, setEditStatus] = useState<string>('absent');
  const [editNote, setEditNote] = useState<string>('');

  useEffect(() => {
    setTodayStr(getRiyadhToday());
    setSelectedDate(getInitialAttendanceDate());
  }, []);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['attendance', selectedDate],
    queryFn: () => attendanceApi.getAttendance(selectedDate),
    enabled: Boolean(selectedDate),
    staleTime: 5 * 1000,
    refetchInterval: 15 * 1000,
    refetchOnWindowFocus: true
  });

  const toggleMutation = useMutation({
    mutationFn: ({
      employeeId,
      newStatus,
      note
    }: {
      employeeId: string;
      newStatus: string;
      note?: string;
    }) => attendanceApi.toggle(employeeId, selectedDate, newStatus, note),
    onMutate: async ({ employeeId, newStatus, note }) => {
      setTogglingId(employeeId);
      await queryClient.cancelQueries({ queryKey: ['attendance', selectedDate] });
      const previous = queryClient.getQueryData<AttendanceResponse>(['attendance', selectedDate]);
      if (previous) {
        queryClient.setQueryData<AttendanceResponse>(['attendance', selectedDate], {
          ...previous,
          data: previous.data.map((e) =>
            e.employee_id === employeeId
              ? {
                  ...e,
                  status: newStatus,
                  note: note !== undefined ? note : e.note,
                  is_manual_status: true
                }
              : e
          )
        });
      }
      return { previous };
    },
    onSuccess: (_res, vars) => {
      const meta = getStatusMeta(vars.newStatus);
      toast.success(`تم تحديث الحالة إلى: ${meta.label}`);
      if (editingEmp && editingEmp.employee_id === vars.employeeId) {
        setEditingEmp(null);
      }
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['attendance', selectedDate], context.previous);
      }
      const message =
        (error as { response?: { data?: { error?: string } } }).response?.data?.error ??
        'فشل حفظ حالة الحضور';
      toast.error(message);
    },
    onSettled: () => {
      setTogglingId(null);
      queryClient.invalidateQueries({ queryKey: ['attendance', selectedDate] });
    }
  });

  const allDrivers = useMemo(() => data?.data ?? [], [data]);

  const stats = useMemo(() => {
    const total = allDrivers.length;
    const present = allDrivers.filter((e) => e.status === 'present').length;
    const pending = allDrivers.filter((e) => e.status === 'pending_shift').length;
    const absent = Math.max(0, total - present - pending);
    const autoActive = allDrivers.filter(
      (e) => e.status === 'present' && e.has_work_session
    ).length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, pending, absent, autoActive, rate };
  }, [allDrivers]);

  const filteredDrivers = useMemo(() => {
    let list = allDrivers;

    if (activeTab === 'present') {
      list = list.filter((e) => e.status === 'present');
    } else if (activeTab === 'pending') {
      list = list.filter((e) => e.status === 'pending_shift');
    } else if (activeTab === 'absent') {
      list = list.filter((e) => e.status !== 'present' && e.status !== 'pending_shift');
    }

    if (searchQuery.trim()) {
      list = list.filter((e) =>
        smartMatch(searchQuery, e.employee_name, e.key_number, e.national_id, e.branch_name, e.note)
      );
    }

    return [...list].sort(compareByKeyAsc);
  }, [allDrivers, activeTab, searchQuery]);

  const handleQuickToggle = (emp: AttendanceInfo) => {
    const nextStatus = emp.status === 'present' ? 'absent' : 'present';
    toggleMutation.mutate({
      employeeId: emp.employee_id,
      newStatus: nextStatus,
      note: nextStatus === 'present' ? '' : emp.note
    });
  };

  const openReasonSheet = (emp: AttendanceInfo) => {
    setEditingEmp(emp);
    setEditStatus(!emp.status || emp.status === 'pending_shift' ? 'absent' : emp.status);
    setEditNote(emp.note || '');
  };

  const handleSaveSheet = () => {
    if (!editingEmp) return;
    toggleMutation.mutate({
      employeeId: editingEmp.employee_id,
      newStatus: editStatus,
      note: editNote.trim()
    });
  };

  return (
    <PageContainer
      pageTitle='حضور المناديب'
      pageDescription={formatArabicDateLabel(selectedDate)}
      pageHeaderAction={
        <div className='flex items-center gap-1.5'>
          <Button
            type='button'
            variant='outline'
            size='icon'
            className='size-9 shrink-0'
            onClick={() => setSelectedDate((d) => shiftDateStr(d, -1))}
            disabled={!selectedDate}
            title='اليوم السابق'
          >
            <Icons.chevronRight className='size-4' />
          </Button>
          <Input
            type='date'
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className='h-9 w-[142px] text-base font-medium md:w-[152px] md:text-sm'
          />
          <Button
            type='button'
            variant='outline'
            size='icon'
            className='size-9 shrink-0'
            onClick={() => setSelectedDate((d) => shiftDateStr(d, 1))}
            disabled={!selectedDate || !todayStr || selectedDate >= todayStr}
            title='اليوم التالي'
          >
            <Icons.chevronLeft className='size-4' />
          </Button>
          {todayStr && selectedDate && selectedDate !== todayStr ? (
            <Button
              type='button'
              variant='secondary'
              size='sm'
              className='h-9 px-3 text-xs font-semibold'
              onClick={() => setSelectedDate(todayStr)}
            >
              اليوم
            </Button>
          ) : null}
        </div>
      }
    >
      {isLoading || !selectedDate ? (
        <StatsSkeleton />
      ) : (
        <div className='space-y-4'>
          <AttendanceSummaryAndFilter
            stats={stats}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            isFetching={isFetching}
          />

          <AttendanceDriversList
            drivers={filteredDrivers}
            togglingId={togglingId}
            onQuickToggle={handleQuickToggle}
            onOpenReasonSheet={openReasonSheet}
          />
        </div>
      )}

      <AttendanceReasonSheet
        editingEmp={editingEmp}
        selectedDate={selectedDate}
        editStatus={editStatus}
        editNote={editNote}
        isSaving={toggleMutation.isPending}
        onClose={() => setEditingEmp(null)}
        onStatusChange={setEditStatus}
        onNoteChange={setEditNote}
        onSave={handleSaveSheet}
      />
    </PageContainer>
  );
}
