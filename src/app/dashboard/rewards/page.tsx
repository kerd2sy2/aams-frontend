'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCircle2, Gift, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { useLocale } from '@/components/layout/locale-provider';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { rewardsApi, type ScratchReward, type ScratchRewardStatus } from '@/lib/aams/rewards-api';
import { employeeApi } from '@/lib/aams/services';
import { smartMatch } from '@/lib/aams/smart-search';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/aams';

const BANKNOTE_DENOMINATIONS = [5, 10, 20, 100, 200, 500] as const;

function getBanknoteSrc(val: number): string | null {
  const rounded = Math.round(Number(val || 0));
  if ((BANKNOTE_DENOMINATIONS as readonly number[]).includes(rounded)) {
    return `/banknote/${rounded}.png`;
  }
  return null;
}

const STATUS_META: Record<
  ScratchRewardStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: 'بانتظار الخربشة',
    badgeClass:
      'bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300'
  },
  SCRATCHED: {
    label: 'تم الكشف — جاهز للصرف',
    badgeClass:
      'bg-[#e15200]/15 text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'
  },
  PAID: {
    label: 'تم الصرف',
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
  }
};

export default function RewardsPage() {
  const { dir } = useLocale();
  const queryClient = useQueryClient();
  const [headerSearch] = usePageSearch('ابحث باسم الموظف أو الملاحظة...');

  const [statusFilter, setStatusFilter] = useState<'ALL' | ScratchRewardStatus>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<ScratchReward | null>(null);

  // Create form state
  const [empSearch, setEmpSearch] = useState('');
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [amount, setAmount] = useState('100');
  const [title, setTitle] = useState('مكافأة خاصة');
  const [note, setNote] = useState('');

  const { data: rewardsRes, isLoading } = useQuery({
    queryKey: ['scratch-rewards', statusFilter],
    queryFn: () =>
      rewardsApi.list({ status: statusFilter === 'ALL' ? undefined : statusFilter }),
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
    setSelectedEmpIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
        {/* Single-Row Header & Toolbar */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-2.5'>
            <h1 className='text-xl font-black tracking-tight text-foreground'>
              المكافآت الفورية
            </h1>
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

        {/* Compact Single-Line Summary Bar */}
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

        {/* Rewards List: Desktop Table + Mobile Card View */}
        {isLoading ? (
          <Card className='flex-1 rounded-2xl'>
            <CardContent className='py-12 text-center text-sm text-muted-foreground'>
              جاري تحميل المكافآت...
            </CardContent>
          </Card>
        ) : filteredRewards.length === 0 ? (
          <Card className='flex-1 rounded-2xl border-dashed'>
            <CardContent className='flex flex-col items-center justify-center gap-2 py-12 text-center'>
              <Gift className='size-8 text-muted-foreground/60' />
              <p className='text-sm font-bold text-muted-foreground'>
                لا توجد مكافآت خربشة مطابقة حالياً
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Desktop Table */}
            <div className='hidden flex-1 overflow-x-auto rounded-2xl border border-border/80 bg-card md:block'>
              <table className='w-full text-sm'>
                <thead>
                  <tr className='border-b border-border bg-muted/40 text-xs font-bold text-muted-foreground'>
                    <th className='px-4 py-3 text-start'>الموظف</th>
                    <th className='px-4 py-3 text-start'>المبلغ</th>
                    <th className='px-4 py-3 text-start'>السبب / الملاحظة</th>
                    <th className='px-4 py-3 text-start'>الحالة</th>
                    <th className='px-4 py-3 text-start'>التاريخ</th>
                    <th className='px-4 py-3 text-end'>الإجراء</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-border/70'>
                  {filteredRewards.map((item) => {
                    const meta = STATUS_META[item.status] || STATUS_META.PENDING;
                    return (
                      <tr key={item.id} className='transition-colors hover:bg-muted/30'>
                        <td className='px-4 py-3 font-bold text-foreground'>
                          <div>{item.employee_name}</div>
                          {item.employee?.key_number && (
                            <span className='font-mono text-[11px] font-medium text-muted-foreground'>
                              مفتاح {item.employee.key_number}
                            </span>
                          )}
                        </td>
                        <td className='px-4 py-3'>
                          {getBanknoteSrc(item.amount) ? (
                            <div className='inline-flex items-center gap-2'>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={getBanknoteSrc(item.amount)!}
                                alt={`${item.amount} ر.س`}
                                className='h-10 w-[88px] rounded-md border border-border/60 object-cover shadow-2xs'
                              />
                            </div>
                          ) : (
                            <span className='font-mono text-base font-black text-[#e15200] dark:text-[#ff8d4c]'>
                              {Number(item.amount).toLocaleString('en-US')} ر.س
                            </span>
                          )}
                        </td>
                        <td className='max-w-[240px] truncate px-4 py-3 text-xs text-muted-foreground'>
                          {item.note || item.title || '—'}
                        </td>
                        <td className='px-4 py-3'>
                          <Badge className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold', meta.badgeClass)}>
                            {meta.label}
                          </Badge>
                          {item.status === 'PAID' && item.paid_by_name && (
                            <p className='mt-1 text-[10px] text-muted-foreground'>
                              بواسطة: {item.paid_by_name}
                            </p>
                          )}
                        </td>
                        <td className='px-4 py-3 font-mono text-xs text-muted-foreground'>
                          {formatRiyadh(new Date(item.created_at), 'yyyy-MM-dd HH:mm')}
                        </td>
                        <td className='px-4 py-3 text-end'>
                          <div className='inline-flex items-center justify-end gap-2'>
                            {item.status !== 'PAID' ? (
                              <>
                                <Button
                                  type='button'
                                  size='sm'
                                  onClick={() => setConfirmTarget(item)}
                                  className='min-h-9 gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700'
                                >
                                  <CheckCircle2 className='size-3.5' />
                                  <span>تأكيد الصرف</span>
                                </Button>
                                <Button
                                  type='button'
                                  size='icon'
                                  variant='ghost'
                                  onClick={() => deleteMutation.mutate(item.id)}
                                  className='size-9 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive'
                                  aria-label='حذف'
                                >
                                  <Trash2 className='size-4' />
                                </Button>
                              </>
                            ) : (
                              <span className='inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400'>
                                <Check className='size-3.5' />
                                <span>تم التأكيد</span>
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className='flex flex-col gap-2.5 md:hidden'>
              {filteredRewards.map((item) => {
                const meta = STATUS_META[item.status] || STATUS_META.PENDING;
                return (
                  <Card key={item.id} className='rounded-2xl border-border/80'>
                    <CardContent className='flex flex-col gap-3 p-4'>
                      <div className='flex items-start justify-between gap-2'>
                        <div className='min-w-0'>
                          <p className='truncate text-sm font-extrabold text-foreground'>
                            {item.employee_name}
                          </p>
                          <p className='text-xs text-muted-foreground'>
                            {item.note || item.title || 'مكافأة خاصة'}
                          </p>
                        </div>
                        {getBanknoteSrc(item.amount) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={getBanknoteSrc(item.amount)!}
                            alt={`${item.amount} ر.س`}
                            className='h-10 w-[88px] shrink-0 rounded-md border border-border/60 object-cover'
                          />
                        ) : (
                          <span className='shrink-0 font-mono text-lg font-black text-[#e15200] dark:text-[#ff8d4c]'>
                            {Number(item.amount).toLocaleString('en-US')} ر.س
                          </span>
                        )}
                      </div>

                      <div className='flex flex-wrap items-center justify-between gap-2'>
                        <Badge className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold', meta.badgeClass)}>
                          {meta.label}
                        </Badge>
                        <span className='font-mono text-[11px] text-muted-foreground'>
                          {formatRiyadh(new Date(item.created_at), 'yyyy-MM-dd HH:mm')}
                        </span>
                      </div>

                      {item.status !== 'PAID' && (
                        <div className='flex items-center gap-2 pt-1'>
                          <Button
                            type='button'
                            onClick={() => setConfirmTarget(item)}
                            className='h-11 flex-1 gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700'
                          >
                            <CheckCircle2 className='size-4' />
                            <span>تأكيد صرف المكافأة</span>
                          </Button>
                          <Button
                            type='button'
                            variant='outline'
                            onClick={() => deleteMutation.mutate(item.id)}
                            className='size-11 shrink-0 rounded-xl text-destructive hover:bg-destructive/10'
                            aria-label='حذف'
                          >
                            <Trash2 className='size-4' />
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Create Scratch Reward Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent
          dir={dir}
          showCloseButton={false}
          className='flex max-h-[90dvh] flex-col gap-4 p-4 sm:max-w-lg sm:p-5'
        >
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2 text-base font-extrabold'>
              <Sparkles className='size-5 text-[#e15200]' />
              <span>إصدار كرت مكافأة (خربشة) لموظفين محددين</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmitCreate} className='flex flex-col gap-4'>
            {/* Visual Banknote Denomination Picker */}
            <div className='flex flex-col gap-2'>
              <label className='text-xs font-bold text-foreground'>
                اختر فئة المكافأة <span className='text-destructive'>*</span>
              </label>
              <div className='grid grid-cols-3 gap-2'>
                {BANKNOTE_DENOMINATIONS.map((denom) => {
                  const selected = Number(toEnglishDigits(amount)) === denom;
                  return (
                    <button
                      key={denom}
                      type='button'
                      onClick={() => setAmount(String(denom))}
                      className={cn(
                        'relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 p-1.5 transition-all',
                        selected
                          ? 'border-[#e15200] bg-[#e15200]/10 ring-2 ring-[#e15200]/25'
                          : 'border-border/70 bg-muted/20 hover:border-foreground/30'
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/banknote/${denom}.png`}
                        alt={`${denom} ر.س`}
                        className='aspect-[2.22/1] w-full rounded-lg object-cover'
                      />
                      {selected && (
                        <span className='absolute top-1.5 left-1.5 flex size-5 items-center justify-center rounded-full bg-[#e15200] text-white shadow-xs'>
                          <Check className='size-3' />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              <div className='flex flex-col gap-1.5'>
                <label className='text-xs font-bold text-foreground'>عنوان الكرت</label>
                <Input
                  type='text'
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder='مكافأة خاصة'
                  className='h-11 rounded-xl text-base md:text-sm'
                />
              </div>
              <div className='flex flex-col gap-1.5'>
                <label className='text-xs font-bold text-foreground'>ملاحظة / سبب (اختياري)</label>
                <Input
                  type='text'
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder='مثال: تميّز في الأداء هذا الأسبوع'
                  className='h-11 rounded-xl text-base md:text-sm'
                />
              </div>
            </div>

            {/* Multi-Select Employees */}
            <div className='flex flex-col gap-2'>
              <div className='flex items-center justify-between'>
                <label className='text-xs font-bold text-foreground'>
                  اختر الموظفين ({selectedEmpIds.length} محدد)
                </label>
                {selectedEmpIds.length > 0 && (
                  <button
                    type='button'
                    onClick={() => setSelectedEmpIds([])}
                    className='cursor-pointer text-xs font-bold text-destructive'
                  >
                    مسح التحديد
                  </button>
                )}
              </div>

              <div className='relative'>
                <Search className='pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3' />
                <Input
                  type='text'
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  placeholder='ابحث بالاسم أو رقم المفتاح...'
                  className='h-11 rounded-xl ps-9 text-base md:text-sm'
                />
              </div>

              <div className='flex max-h-[30dvh] flex-col gap-1.5 overflow-y-auto overscroll-contain rounded-xl border border-border p-2'>
                {filteredEmployees.map((emp: Employee) => {
                  const selected = selectedEmpIds.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type='button'
                      onClick={() => toggleEmployee(emp.id)}
                      className={cn(
                        'flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start transition-colors',
                        selected
                          ? 'border-[#e15200] bg-[#e15200]/10'
                          : 'border-transparent hover:bg-muted/60'
                      )}
                    >
                      <div className='flex min-w-0 items-center gap-2.5'>
                        <Avatar className='size-8 shrink-0'>
                          {emp.personal_image ? (
                            <AvatarImage src={emp.personal_image} alt={emp.name} />
                          ) : null}
                          <AvatarFallback className='text-xs font-bold'>
                            {emp.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className='min-w-0'>
                          <p className='truncate text-xs font-bold text-foreground'>{emp.name}</p>
                          {emp.key_number && (
                            <p className='font-mono text-[10px] text-muted-foreground'>
                              مفتاح {emp.key_number}
                            </p>
                          )}
                        </div>
                      </div>
                      <div
                        className={cn(
                          'flex size-5 shrink-0 items-center justify-center rounded-md border',
                          selected
                            ? 'border-[#e15200] bg-[#e15200] text-white'
                            : 'border-border bg-background'
                        )}
                      >
                        {selected && <Check className='size-3.5' />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className='rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300'>
              ملاحظة: هذه المكافأة مستقلة تماماً ولا تُضاف أو تُخصم من تفاصيل الراتب.
            </div>

            <div className='flex items-center justify-end gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setCreateOpen(false)}
                className='h-11 rounded-xl px-5 font-bold'
              >
                إلغاء
              </Button>
              <LoadingButton
                type='submit'
                loading={createMutation.isPending}
                loadingLabel='جاري الإصدار...'
                className='h-11 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-5 font-extrabold text-white'
              >
                إصدار الكرت ({selectedEmpIds.length})
              </LoadingButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Supervisor Confirm Payout Dialog */}
      <Dialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
      >
        <DialogContent dir={dir} showCloseButton={false} className='p-5 sm:max-w-md'>
          <DialogHeader>
            <DialogTitle className='text-base font-extrabold'>
              تأكيد صرف المكافأة للموظف
            </DialogTitle>
          </DialogHeader>

          {confirmTarget && (
            <div className='flex flex-col gap-4'>
              <div className='flex flex-col items-center gap-2.5 rounded-2xl border border-border bg-muted/40 p-4 text-center'>
                <p className='text-sm font-bold text-foreground'>{confirmTarget.employee_name}</p>
                {getBanknoteSrc(confirmTarget.amount) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getBanknoteSrc(confirmTarget.amount)!}
                    alt={`${confirmTarget.amount} ر.س`}
                    className='h-24 w-[214px] rounded-xl border border-border/60 object-cover shadow-xs'
                  />
                ) : (
                  <p className='mt-1 font-mono text-2xl font-black text-[#e15200] dark:text-[#ff8d4c]'>
                    {Number(confirmTarget.amount).toLocaleString('en-US')} ر.س
                  </p>
                )}
                {confirmTarget.note && (
                  <p className='mt-1 text-xs text-muted-foreground'>{confirmTarget.note}</p>
                )}
              </div>

              <p className='text-xs leading-relaxed text-muted-foreground'>
                بتأكيدك لصرف هذه المكافأة، سيتم تسجيل الصرف باسمك وستختفي بطاقة المكافأة فوراً من
                حساب الموظف في التطبيق (ولا تؤثر على تفاصيل الراتب).
              </p>

              <div className='flex items-center justify-end gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setConfirmTarget(null)}
                  className='h-11 rounded-xl px-4 font-bold'
                >
                  إلغاء
                </Button>
                <LoadingButton
                  type='button'
                  loading={confirmPayoutMutation.isPending}
                  loadingLabel='جاري التأكيد...'
                  onClick={() => confirmPayoutMutation.mutate(confirmTarget.id)}
                  className='h-11 rounded-xl bg-emerald-600 px-5 font-extrabold text-white hover:bg-emerald-700'
                >
                  تأكيد الصرف وإخفاء الكرت
                </LoadingButton>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
