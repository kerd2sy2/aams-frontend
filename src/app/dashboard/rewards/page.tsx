'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { useLocale } from '@/components/layout/locale-provider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { rewardsApi, type ScratchReward, type ScratchRewardStatus } from '@/lib/aams/rewards-api';
import { employeeApi } from '@/lib/aams/services';
import { smartMatch } from '@/lib/aams/smart-search';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { Employee } from '@/types/aams';
import { RewardsList } from '@/components/aams/rewards/rewards-list';
import { CreateRewardDialog } from '@/components/aams/rewards/create-reward-dialog';
import { ConfirmPayoutDialog } from '@/components/aams/rewards/confirm-payout-dialog';

export default function RewardsPage() {
  const { dir } = useLocale();
  const queryClient = useQueryClient();
  const [headerSearch] = usePageSearch('ابحث باسم الموظف أو الملاحظة...');

  const [statusFilter, setStatusFilter] = useState<'ALL' | ScratchRewardStatus>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<ScratchReward | null>(null);

  const [empSearch, setEmpSearch] = useState('');
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [amount, setAmount] = useState('100');
  const [title, setTitle] = useState('مكافأة خاصة');
  const [note, setNote] = useState('');

  const { data: rewardsRes, isLoading } = useQuery({
    queryKey: ['scratch-rewards', statusFilter],
    queryFn: () => rewardsApi.list({ status: statusFilter === 'ALL' ? undefined : statusFilter }),
    staleTime: 1000 * 15
  });

  const { data: employeesRes } = useQuery({
    queryKey: ['all-employees-cache'],
    queryFn: () => employeeApi.getAll({ limit: 500 }),
    staleTime: 1000 * 60 * 5
  });

  const allRewards = useMemo(() => rewardsRes?.data || [], [rewardsRes]);

  const filteredRewards = useMemo(() => {
    const q = headerSearch.trim();
    if (!q) return allRewards;
    return allRewards.filter((r) =>
      smartMatch(q, [r.employee_name, r.title, r.note, r.paid_by_name, String(r.amount)])
    );
  }, [allRewards, headerSearch]);

  const summary = useMemo(() => {
    let pending = 0;
    let scratched = 0;
    let paid = 0;
    let totalPaidAmount = 0;
    allRewards.forEach((r) => {
      if (r.status === 'PENDING') pending++;
      else if (r.status === 'SCRATCHED') scratched++;
      else if (r.status === 'PAID') {
        paid++;
        totalPaidAmount += Number(r.amount || 0);
      }
    });
    return { total: allRewards.length, pending, scratched, paid, totalPaidAmount };
  }, [allRewards]);

  const filteredEmployees = useMemo(() => {
    const list = (employeesRes?.data || []).filter(
      (e: Employee) => (!e.job_role || e.job_role === 'DRIVER') && !isAbscondedOrResigned(e)
    );
    const q = empSearch.trim();
    if (!q) return list.slice(0, 60);
    return list
      .filter((e: Employee) =>
        smartMatch(q, [e.name, e.key_number, e.national_id, e.motorcycle_number, e.phone])
      )
      .slice(0, 60);
  }, [employeesRes, empSearch]);

  const createMutation = useMutation({
    mutationFn: () =>
      rewardsApi.createBatch({
        employee_ids: selectedEmpIds,
        amount: parseFloat(toEnglishDigits(amount)),
        title: title.trim() || 'مكافأة خاصة',
        note: note.trim()
      }),
    onSuccess: (res) => {
      toast.success(`تم إصدار كرت المكافأة لـ ${res.count} موظف بنجاح`);
      queryClient.invalidateQueries({ queryKey: ['scratch-rewards'] });
      setCreateOpen(false);
      setSelectedEmpIds([]);
      setAmount('100');
      setTitle('مكافأة خاصة');
      setNote('');
      setEmpSearch('');
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string } }; message?: string };
      toast.error(e.response?.data?.error || e.message || 'تعذر إصدار المكافأة');
    }
  });

  const confirmPayoutMutation = useMutation({
    mutationFn: (id: string) => rewardsApi.confirmPayout(id),
    onSuccess: () => {
      toast.success('تم تأكيد صرف المكافأة وإخفاؤها من حساب الموظف بنجاح');
      queryClient.invalidateQueries({ queryKey: ['scratch-rewards'] });
      setConfirmTarget(null);
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string } }; message?: string };
      toast.error(e.response?.data?.error || e.message || 'تعذر تأكيد الصرف');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => rewardsApi.remove(id),
    onSuccess: () => {
      toast.success('تم حذف المكافأة');
      queryClient.invalidateQueries({ queryKey: ['scratch-rewards'] });
    },
    onError: () => toast.error('تعذر حذف المكافأة')
  });

  const toggleEmployee = (id: string) => {
    setSelectedEmpIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(toEnglishDigits(amount));
    if (selectedEmpIds.length === 0) {
      toast.error('اختر موظفاً واحداً على الأقل');
      return;
    }
    if (isNaN(num) || num <= 0) {
      toast.error('أدخل مبلغ مكافأة صحيح');
      return;
    }
    createMutation.mutate();
  };

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4' dir={dir}>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>المكافآت الفورية</h1>
            <Badge
              variant='secondary'
              className='rounded-full text-[11px] font-bold text-muted-foreground'
            >
              مستقلة عن الراتب
            </Badge>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ScratchRewardStatus)}
              className='h-11 rounded-xl border border-input bg-background px-3 text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-ring md:h-10 md:text-sm'
            >
              <option value='ALL'>كل الحالات</option>
              <option value='SCRATCHED'>تم الكشف — جاهز للصرف</option>
              <option value='PENDING'>بانتظار الخربشة</option>
              <option value='PAID'>تم الصرف</option>
            </select>

            <Button
              type='button'
              onClick={() => setCreateOpen(true)}
              className='h-11 gap-2 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-4 font-extrabold text-white hover:opacity-95 md:h-10'
            >
              <Plus className='size-4' />
              <span>إصدار كرت مكافأة</span>
            </Button>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-border/80 bg-card px-4 py-3 text-xs font-bold'>
          <span className='text-muted-foreground'>
            الإجمالي: <strong className='font-mono text-foreground'>{summary.total}</strong>
          </span>
          <span className='text-amber-600 dark:text-amber-400'>
            بانتظار الخربشة: <strong className='font-mono'>{summary.pending}</strong>
          </span>
          <span className='text-[#e15200] dark:text-[#ff8d4c]'>
            جاهزة للصرف: <strong className='font-mono'>{summary.scratched}</strong>
          </span>
          <span className='text-emerald-600 dark:text-emerald-400'>
            تم صرفها: <strong className='font-mono'>{summary.paid}</strong> (
            {summary.totalPaidAmount.toLocaleString('en-US')} ر.س)
          </span>
        </div>

        <RewardsList
          isLoading={isLoading}
          rewards={filteredRewards}
          onConfirmPayout={setConfirmTarget}
          onDelete={(id) => deleteMutation.mutate(id)}
        />
      </div>

      <CreateRewardDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        dir={dir}
        amount={amount}
        onAmountChange={setAmount}
        title={title}
        onTitleChange={setTitle}
        note={note}
        onNoteChange={setNote}
        empSearch={empSearch}
        onEmpSearchChange={setEmpSearch}
        filteredEmployees={filteredEmployees}
        selectedEmpIds={selectedEmpIds}
        onToggleEmployee={toggleEmployee}
        onClearSelection={() => setSelectedEmpIds([])}
        isPending={createMutation.isPending}
        onSubmit={handleSubmitCreate}
      />

      <ConfirmPayoutDialog
        target={confirmTarget}
        onClose={() => setConfirmTarget(null)}
        dir={dir}
        isPending={confirmPayoutMutation.isPending}
        onConfirm={(id) => confirmPayoutMutation.mutate(id)}
      />
    </PageContainer>
  );
}
