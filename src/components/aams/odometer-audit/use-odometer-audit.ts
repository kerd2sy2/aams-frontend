'use client';

import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { reportApi, workApi } from '@/lib/aams/services';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import type { WorkSessionDetail } from '@/types/aams';
import type {
  AuditDateFilter,
  AuditStats,
  AuditStatusFilter,
  AuditViewMode,
  PreviewImageState
} from './odometer-audit-types';

export function useOdometerAudit() {
  const queryClient = useQueryClient();

  // Filters State - Default to 'today' and 'pending'
  const [search] = usePageSearch('ابحث في الموافقات بالاسم، الهوية، أو الدباب...');
  const [statusFilter, setStatusFilter] = useState<AuditStatusFilter>('pending');
  const [editedOnly, setEditedOnly] = useState(false);
  const [dateFilter, setDateFilter] = useState<AuditDateFilter>('today');
  const [viewMode, setViewMode] = useState<AuditViewMode>('cards');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  // Dialog State for Single Image Preview
  const [previewImage, setPreviewImage] = useState<PreviewImageState | null>(null);

  // Dialog State for Side-by-Side Comparison
  const [comparisonSession, setComparisonSession] = useState<WorkSessionDetail | null>(null);

  // Side Sheet State for Review / Audit Action & Editing
  const [reviewModalSession, setReviewModalSession] = useState<WorkSessionDetail | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [editOrdersCount, setEditOrdersCount] = useState<number>(0);
  const [editStartKM, setEditStartKM] = useState<number>(0);
  const [editEndKM, setEditEndKM] = useState<number>(0);
  const [editFuelCost, setEditFuelCost] = useState<number>(0);

  // Track per-session quick-approve spinner
  const [approvingId, setApprovingId] = useState<string | null>(null);

  // 1) Fetch ALL pending (unreviewed) sessions across ALL dates (yesterday, today, tomorrow, older)
  // so no unapproved shift is ever hidden behind a single-day filter.
  const {
    data: pendingAllData,
    isLoading: isPendingLoading,
    refetch: refetchPending
  } = useQuery({
    queryKey: ['odometer-audits', 'pending-all-days'],
    queryFn: async () => {
      const res = await reportApi.getReports({
        is_reviewed: false,
        limit: 5000
      });
      return res?.data || [];
    }
  });

  // 2) Fetch completed sessions for selected period (used for 'reviewed' & 'all' tabs)
  const {
    data: reportsData,
    isLoading: isPeriodLoading,
    refetch: refetchPeriod
  } = useQuery({
    queryKey: ['odometer-audits', 'period', dateFilter],
    queryFn: async () => {
      let startDate: string | undefined;
      let endDate: string | undefined;
      const todayRiyadh = getTodayRiyadh();
      const [y, m, d] = todayRiyadh.split('-').map(Number);
      const formatYMD = (dt: Date) =>
        `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;

      if (dateFilter === 'today') {
        startDate = todayRiyadh;
        endDate = todayRiyadh;
      } else if (dateFilter === 'yesterday') {
        const yestDt = new Date(Date.UTC(y, m - 1, d - 1));
        const yestStr = formatYMD(yestDt);
        startDate = yestStr;
        endDate = yestStr;
      } else if (dateFilter === '7days') {
        const startDt = new Date(Date.UTC(y, m - 1, d - 6));
        startDate = formatYMD(startDt);
        endDate = todayRiyadh;
      } else if (dateFilter === 'month') {
        startDate = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
        endDate = todayRiyadh;
      }

      const res = await reportApi.getReports({
        start_date: startDate,
        end_date: endDate,
        limit: 5000
      });
      return res?.data || [];
    }
  });

  const isLoading =
    statusFilter === 'pending' ? isPendingLoading : isPeriodLoading || isPendingLoading;
  const refetch = async () => {
    await Promise.all([refetchPending(), refetchPeriod()]);
  };

  const isCompletedSession = (s: WorkSessionDetail) =>
    s.status === 'COMPLETED' || (Boolean(s.end_time) && s.status !== 'ACTIVE');

  const pendingAllSessions: WorkSessionDetail[] = useMemo(() => {
    const raw = Array.isArray(pendingAllData) ? pendingAllData : [];
    return raw.filter((s) => isCompletedSession(s) && !s.is_reviewed);
  }, [pendingAllData]);

  const periodSessions: WorkSessionDetail[] = useMemo(() => {
    const raw = Array.isArray(reportsData) ? reportsData : [];
    return raw.filter(isCompletedSession);
  }, [reportsData]);

  // Active dataset: 'pending' ALWAYS uses all-days pending sessions;
  // 'all' merges all-days pending + selected period reviewed sessions without duplicates.
  const sessions: WorkSessionDetail[] = useMemo(() => {
    if (statusFilter === 'pending') {
      return pendingAllSessions;
    }
    const map = new Map<string, WorkSessionDetail>();
    for (const s of pendingAllSessions) map.set(s.id, s);
    for (const s of periodSessions) map.set(s.id, s);
    return Array.from(map.values());
  }, [statusFilter, pendingAllSessions, periodSessions]);

  // Review & Edit mutation
  const reviewMutation = useMutation({
    mutationFn: async ({
      sessionId,
      isReviewed,
      notes,
      ordersCount,
      startKM,
      endKM,
      fuelCost
    }: {
      sessionId: string;
      isReviewed: boolean;
      notes?: string;
      ordersCount?: number;
      startKM?: number;
      endKM?: number;
      fuelCost?: number;
      mode?: 'edit' | 'approve';
    }) => {
      return workApi.reviewWorkSession(sessionId, {
        is_reviewed: isReviewed,
        review_notes: notes,
        orders_count: ordersCount,
        start_km: startKM,
        end_km: endKM,
        fuel_cost: fuelCost
      });
    },
    onSuccess: (_data, variables) => {
      if (variables.mode === 'approve') {
        toast.success('تمت مصادقة الشفت بنجاح');
      } else if (!variables.isReviewed) {
        toast.success('تم حفظ التعديلات بنجاح — يمكنك الضغط على مصادقة الآن');
      } else {
        toast.success('تم حفظ التعديلات بنجاح');
      }
      queryClient.invalidateQueries({ queryKey: ['odometer-audits'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setApprovingId(null);
      if (variables.mode !== 'approve') {
        setReviewModalSession(null);
        setReviewNotes('');
      }
    },
    onError: (err: unknown) => {
      setApprovingId(null);
      const e = err as { message?: string };
      toast.error(e?.message || 'تعذر تنفيذ العملية');
    }
  });

  // Calculate statistics: pending always reflects ALL unreviewed completed shifts across ALL days
  const stats = useMemo<AuditStats>(() => {
    const pending = pendingAllSessions.length;
    const reviewed = periodSessions.filter((s) => s.is_reviewed).length;
    const mergedMap = new Map<string, WorkSessionDetail>();
    for (const s of pendingAllSessions) mergedMap.set(s.id, s);
    for (const s of periodSessions) mergedMap.set(s.id, s);
    const merged = Array.from(mergedMap.values());
    const total = merged.length;
    const edited = sessions.filter((s) => s.is_edited_by_supervisor).length;

    return { total, reviewed, pending, edited };
  }, [pendingAllSessions, periodSessions, sessions]);

  // Filtered sessions
  const filteredSessions = useMemo(() => {
    const list = sessions.filter((s) => {
      // Smart Arabic & typo-tolerant search match
      if (search.trim()) {
        if (
          !smartMatch(
            search,
            s.employee_name || s.employee?.name,
            s.national_id || s.employee?.national_id,
            s.motorcycle_number
          )
        ) {
          return false;
        }
      }

      // Status filter
      if (statusFilter === 'pending' && s.is_reviewed) return false;
      if (statusFilter === 'reviewed' && !s.is_reviewed) return false;

      // Edited filter
      if (editedOnly && !s.is_edited_by_supervisor) return false;

      return true;
    });

    // Sort uncertified (pending review) first, then by start time descending
    return list.sort((a, b) => {
      if (!a.is_reviewed && b.is_reviewed) return -1;
      if (a.is_reviewed && !b.is_reviewed) return 1;
      return new Date(b.start_time).getTime() - new Date(a.start_time).getTime();
    });
  }, [sessions, search, statusFilter, editedOnly]);

  const totalFiltered = filteredSessions.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSessions = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredSessions.slice(start, start + pageSize);
  }, [filteredSessions, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [dateFilter, statusFilter, editedOnly, search]);

  const handleOpenReview = (session: WorkSessionDetail) => {
    setReviewModalSession(session);
    setReviewNotes(session.review_notes || '');
    setEditOrdersCount(session.orders_count || 0);
    setEditStartKM(session.start_km || 0);
    setEditEndKM(session.end_km || 0);
    setEditFuelCost(session.fuel_cost || 0);
  };

  const handleSaveEditsOnly = () => {
    if (!reviewModalSession) return;
    reviewMutation.mutate({
      sessionId: reviewModalSession.id,
      isReviewed: Boolean(reviewModalSession.is_reviewed),
      notes: reviewNotes,
      ordersCount: Number(editOrdersCount),
      startKM: Number(editStartKM),
      endKM: Number(editEndKM),
      fuelCost: Number(editFuelCost),
      mode: 'edit'
    });
  };

  const handleQuickApprove = (session: WorkSessionDetail) => {
    if (session.is_reviewed || approvingId === session.id) return;
    setApprovingId(session.id);
    reviewMutation.mutate({
      sessionId: session.id,
      isReviewed: true,
      notes: session.review_notes || '',
      mode: 'approve'
    });
  };

  return {
    search,
    statusFilter,
    setStatusFilter,
    editedOnly,
    setEditedOnly,
    dateFilter,
    setDateFilter,
    viewMode,
    setViewMode,
    currentPage,
    setCurrentPage,
    pageSize,
    previewImage,
    setPreviewImage,
    comparisonSession,
    setComparisonSession,
    reviewModalSession,
    setReviewModalSession,
    reviewNotes,
    setReviewNotes,
    editOrdersCount,
    setEditOrdersCount,
    editStartKM,
    setEditStartKM,
    editEndKM,
    setEditEndKM,
    editFuelCost,
    setEditFuelCost,
    approvingId,
    isLoading,
    refetch,
    stats,
    filteredSessions,
    paginatedSessions,
    totalFiltered,
    totalPages,
    safePage,
    reviewMutation,
    handleOpenReview,
    handleSaveEditsOnly,
    handleQuickApprove
  };
}
