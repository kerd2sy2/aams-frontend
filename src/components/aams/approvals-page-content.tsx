'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authApi, investigationApi } from '@/lib/aams/services';
import { getAdminUser, setAdminUser } from '@/lib/aams/auth';
import { hasPermission } from '@/lib/aams/permissions';
import type { Admin } from '@/types/aams';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  ApprovalItemCard,
  defaultDisbursementDateTime
} from '@/components/aams/approval-item-card';

const FILTERS = [
  { key: 'all', label: 'الكل' },
  { key: 'pending', label: 'قيد الانتظار' },
  { key: 'approved', label: 'موافق عليه' },
  { key: 'rejected', label: 'مرفوض' }
] as const;

export function ApprovalsPageContent() {
  const [currentAdmin, setCurrentAdmin] = useState<Admin | null>(() => getAdminUser());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const cached = getAdminUser();
    setCurrentAdmin(cached);

    authApi
      .me()
      .then((me) => {
        if (me) {
          setAdminUser(me);
          setCurrentAdmin(me);
        }
      })
      .catch(() => {});
  }, []);

  const roleUpper = (currentAdmin?.role || '').toUpperCase();
  const roleObjUpper = (currentAdmin?.role_obj?.name || '').toUpperCase();
  const hasAccess =
    roleUpper === 'ADMIN' ||
    roleUpper === 'SUPER_ADMIN' ||
    roleUpper === 'GENERAL_MANAGER' ||
    roleObjUpper === 'ADMIN' ||
    roleObjUpper === 'SUPER_ADMIN' ||
    roleObjUpper === 'GENERAL_MANAGER' ||
    (currentAdmin?.permissions || []).includes('*') ||
    hasPermission('investigations.approve', currentAdmin);

  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const { data: investigations, isLoading } = useQuery({
    queryKey: ['investigations'],
    queryFn: () => investigationApi.getAll(),
    enabled: mounted && hasAccess
  });

  const [editingAmountId, setEditingAmountId] = useState<string | null>(null);
  const [editingAmountVal, setEditingAmountVal] = useState<string>('');
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [changingDecisionId, setChangingDecisionId] = useState<string | null>(null);
  const [disbursementAt, setDisbursementAt] = useState<string>('');

  const updateAmountMutation = useMutation({
    mutationFn: ({
      id,
      employee_id,
      amount
    }: {
      id: string;
      employee_id: string;
      amount: number;
    }) => investigationApi.update(id, { employee_id, amount }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investigations'] });
      setEditingAmountId(null);
      setEditingAmountVal('');
      toast.success('تم تعديل مبلغ السلفة بنجاح');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'فشل في تعديل المبلغ');
    }
  });

  const approvalMutation = useMutation({
    mutationFn: ({
      id,
      action,
      disbursement_at
    }: {
      id: string;
      action: 'approve' | 'reject';
      disbursement_at?: string;
    }) =>
      action === 'approve'
        ? investigationApi.approve(id, disbursement_at)
        : investigationApi.reject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investigations'] });
      queryClient.invalidateQueries({ queryKey: ['pending-approvals-count'] });
      setApprovingId(null);
      setDisbursementAt('');
      toast.success('تم تحديث حالة الطلب وإرسال الإشعارات');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'فشل في تحديث حالة الطلب');
    }
  });

  const approvals = useMemo(() => {
    const list = (investigations || []).filter(
      (inv) => inv.type === 'advance' || inv.type === 'internet_advance'
    );
    const order: Record<string, number> = { pending: 0, approved: 1, disbursed: 2, rejected: 3 };
    return list.slice().sort((a, b) => {
      const oa = order[(a.status || 'pending').toLowerCase()] ?? 0;
      const ob = order[(b.status || 'pending').toLowerCase()] ?? 0;
      if (oa !== ob) return oa - ob;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [investigations]);

  const filtered = useMemo(() => {
    if (filter === 'all') return approvals;
    if (filter === 'approved') {
      return approvals.filter((inv) => {
        const st = (inv.status || 'pending').toLowerCase();
        return st === 'approved' || st === 'disbursed';
      });
    }
    return approvals.filter((inv) => (inv.status || 'pending').toLowerCase() === filter);
  }, [approvals, filter]);

  const pendingCount = approvals.filter((inv) => (inv.status || 'pending') === 'pending').length;

  if (!mounted) {
    return (
      <PageContainer pageTitle='الطلبات' pageDescription='محاضر الموظفين'>
        <div className='flex min-h-[300px] items-center justify-center'>
          <Icons.spinner className='text-primary size-8 animate-spin' />
        </div>
      </PageContainer>
    );
  }

  if (!hasAccess) {
    return (
      <PageContainer pageTitle='الطلبات' pageDescription='محاضر الموظفين'>
        <Card className='py-16 text-center'>
          <CardContent className='flex flex-col items-center'>
            <div className='bg-rose-100 text-rose-500 mb-6 flex size-20 items-center justify-center rounded-2xl dark:bg-rose-950/40'>
              <Icons.shieldAlert className='size-10' />
            </div>
            <h3 className='text-xl font-bold'>غير مصرح</h3>
            <p className='text-muted-foreground mt-2 text-sm'>
              هذه الصفحة متاحة للمدير أو لمن يمتلك صلاحية اعتماد الموافقات
            </p>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer pageTitle='الطلبات' pageDescription='محاضر الموظفين'>
      <div className='flex flex-col gap-4'>
        {/* Pending count */}
        <div className='grid grid-cols-2 gap-4'>
          <Card className='border-amber-200 bg-amber-50/50'>
            <CardContent className='flex items-center gap-4 py-4'>
              <div className='bg-amber-100 text-amber-600 flex size-12 items-center justify-center rounded-xl'>
                <Icons.clipboardCheck className='size-6' />
              </div>
              <div>
                <p className='text-3xl font-black text-amber-700'>{pendingCount}</p>
                <p className='text-muted-foreground text-xs'>طلبات قيد الانتظار</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className='flex items-center gap-4 py-4'>
              <div className='bg-blue-100 text-blue-600 flex size-12 items-center justify-center rounded-xl'>
                <Icons.dollarSign className='size-6' />
              </div>
              <div>
                <p className='text-3xl font-black'>{approvals.length}</p>
                <p className='text-muted-foreground text-xs'>إجمالي طلبات السلف</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className='flex flex-wrap items-center gap-2'>
          {FILTERS.map((f) => (
            <Button
              key={f.key}
              variant={filter === f.key ? 'default' : 'outline'}
              size='sm'
              onClick={() => setFilter(f.key)}
              className='rounded-full'
            >
              {f.label}
            </Button>
          ))}
        </div>

        {isLoading ? (
          <Card>
            <CardContent className='text-muted-foreground py-12 text-center'>
              <Icons.spinner className='mx-auto mb-2 size-6 animate-spin' />
              جارٍ التحميل...
            </CardContent>
          </Card>
        ) : filtered.length === 0 ? (
          <Card className='py-16 text-center'>
            <CardContent className='flex flex-col items-center'>
              <div className='bg-muted/50 mb-6 flex size-20 items-center justify-center rounded-2xl shadow-inner'>
                <Icons.inbox className='size-10' />
              </div>
              <h3 className='text-xl font-bold'>لا توجد طلبات</h3>
              <p className='text-muted-foreground mt-2 text-sm'>لا توجد طلبات سلف في هذا التصنيف</p>
            </CardContent>
          </Card>
        ) : (
          <div className='space-y-4'>
            {filtered.map((inv) => (
              <ApprovalItemCard
                key={inv.id}
                inv={inv}
                editingAmountId={editingAmountId}
                editingAmountVal={editingAmountVal}
                approvingId={approvingId}
                changingDecisionId={changingDecisionId}
                disbursementAt={disbursementAt}
                isUpdatingAmount={updateAmountMutation.isPending}
                isApprovalPending={approvalMutation.isPending}
                onStartEditAmount={(id, amount) => {
                  setEditingAmountId(id);
                  setEditingAmountVal(amount);
                }}
                onChangeEditAmount={setEditingAmountVal}
                onCancelEditAmount={() => {
                  setEditingAmountId(null);
                  setEditingAmountVal('');
                }}
                onSaveAmount={(payload) => updateAmountMutation.mutate(payload)}
                onStartApprove={(id) => {
                  setApprovingId(id);
                  setDisbursementAt(defaultDisbursementDateTime());
                }}
                onCancelApprove={() => {
                  setApprovingId(null);
                  setChangingDecisionId(null);
                }}
                onChangeDisbursementAt={setDisbursementAt}
                onApprove={(id, at) => {
                  setChangingDecisionId(null);
                  approvalMutation.mutate({ id, action: 'approve', disbursement_at: at });
                }}
                onReject={(id) => approvalMutation.mutate({ id, action: 'reject' })}
                onChangeDecision={setChangingDecisionId}
              />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
