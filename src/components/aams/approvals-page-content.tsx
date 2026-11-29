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
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { formatRiyadh } from '@/lib/aams/riyadh-time';

const TYPE_LABEL: Record<string, string> = { advance: 'سلفة', internet_advance: 'سلفة انترنت' };

function statusInfo(status?: string) {
  const s = (status || 'pending').toLowerCase();
  if (s === 'disbursed')
    return { label: 'تم الصرف', color: 'bg-sky-100 text-sky-700 border-sky-300' };
  if (s === 'approved')
    return { label: 'موافق عليه', color: 'bg-emerald-100 text-emerald-700 border-emerald-300' };
  if (s === 'rejected')
    return { label: 'مرفوض', color: 'bg-rose-100 text-rose-700 border-rose-300' };
  return { label: 'قيد الانتظار', color: 'bg-amber-100 text-amber-700 border-amber-300' };
}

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

  const defaultDisbursementDateTime = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };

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
            {filtered.map((inv) => {
              const s = statusInfo(inv.status);
              const who =
                s.label === 'تم الصرف'
                  ? (inv as any).disbursed_by_name || inv.approved_by_name
                  : s.label === 'موافق عليه'
                    ? inv.approved_by_name
                    : s.label === 'مرفوض'
                      ? inv.rejected_by_name
                      : '';
              const whoUsername =
                s.label === 'موافق عليه'
                  ? inv.approved_by_username
                  : s.label === 'مرفوض'
                    ? inv.rejected_by_username
                    : '';

              return (
                <Card key={inv.id} className='overflow-hidden'>
                  <CardContent className='py-4'>
                    <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
                      <div className='flex min-w-0 items-start gap-3'>
                        <div
                          className={cn(
                            'flex size-10 shrink-0 items-center justify-center rounded-xl',
                            inv.type === 'advance'
                              ? 'bg-green-100 text-green-600 dark:bg-green-950/40'
                              : 'bg-purple-100 text-purple-600 dark:bg-purple-950/40'
                          )}
                        >
                          {inv.type === 'advance' ? (
                            <Icons.dollarSign className='size-5' />
                          ) : (
                            <Icons.wifi className='size-5' />
                          )}
                        </div>
                        <div className='min-w-0'>
                          <p className='text-sm font-bold'>{inv.employee_name}</p>
                          <p className='text-muted-foreground text-xs'>
                            رقم الهوية: {inv.national_id}
                          </p>
                          <p className='text-muted-foreground text-xs'>
                            المشرف: {inv.supervisor_name}
                          </p>
                          <p className='text-muted-foreground font-mono text-xs'>
                            {formatRiyadh(new Date(inv.created_at), 'yyyy/MM/dd hh:mm a')}
                          </p>
                        </div>
                      </div>
                      <div className='flex flex-wrap items-center gap-3'>
                        <Badge variant='outline'>{TYPE_LABEL[inv.type]}</Badge>
                        {inv.amount != null && (
                          <span className='text-xs font-bold'>
                            {inv.amount.toLocaleString()} ريال
                          </span>
                        )}
                        <Badge variant='outline' className={cn('border', s.color)}>
                          {s.label}
                        </Badge>
                        {who && (
                          <span className='text-muted-foreground text-xs'>
                            بواسطة: {who}
                            {whoUsername ? ` (@${whoUsername})` : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    {Array.isArray(inv.images) && inv.images.length > 0 && (
                      <div className='mt-3 flex flex-wrap gap-2'>
                        {inv.images.map((imgUrl: string, idx: number) => (
                          <a
                            key={`${imgUrl}-${idx}`}
                            href={imgUrl}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='block overflow-hidden rounded-lg border bg-muted/30 hover:opacity-90'
                          >
                            <img
                              src={imgUrl}
                              alt={`إثبات السلفة ${idx + 1}`}
                              className='h-24 w-24 object-cover'
                            />
                          </a>
                        ))}
                      </div>
                    )}

                    <div className='mt-3 flex flex-wrap items-center gap-2'>
                      {editingAmountId === inv.id ? (
                        <div className='flex items-center gap-1.5'>
                          <Input
                            type='number'
                            min={1}
                            value={editingAmountVal}
                            onChange={(e) => setEditingAmountVal(e.target.value)}
                            className='h-8 w-28 text-xs font-mono'
                            placeholder='المبلغ'
                          />
                          <Button
                            size='sm'
                            variant='default'
                            disabled={updateAmountMutation.isPending}
                            onClick={() => {
                              const parsed = parseFloat(editingAmountVal);
                              if (!parsed || parsed <= 0) {
                                toast.error('أدخل مبلغاً صحيحاً');
                                return;
                              }
                              updateAmountMutation.mutate({
                                id: inv.id,
                                employee_id: inv.employee_id,
                                amount: parsed
                              });
                            }}
                            className='h-8 text-xs'
                          >
                            حفظ المبلغ
                          </Button>
                          <Button
                            size='sm'
                            variant='ghost'
                            onClick={() => {
                              setEditingAmountId(null);
                              setEditingAmountVal('');
                            }}
                            className='h-8 text-xs'
                          >
                            إلغاء
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size='sm'
                          variant='outline'
                          onClick={() => {
                            setEditingAmountId(inv.id);
                            setEditingAmountVal(String(inv.amount ?? ''));
                          }}
                          className='gap-1 text-blue-600 hover:bg-blue-50'
                        >
                          <Icons.edit className='size-3.5' /> تعديل / زيادة المبلغ
                        </Button>
                      )}
                      {approvingId === inv.id ? (
                        <div className='flex flex-wrap items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2 dark:border-emerald-900 dark:bg-emerald-950/30'>
                          <span className='text-xs font-semibold text-emerald-700 dark:text-emerald-300'>
                            تاريخ ووقت الصرف:
                          </span>
                          <Input
                            type='datetime-local'
                            value={disbursementAt}
                            onChange={(e) => setDisbursementAt(e.target.value)}
                            className='h-8 w-48 text-xs font-mono'
                          />
                          <Button
                            size='sm'
                            variant='default'
                            disabled={approvalMutation.isPending}
                            onClick={() => {
                              setChangingDecisionId(null);
                              approvalMutation.mutate({
                                id: inv.id,
                                action: 'approve',
                                disbursement_at: disbursementAt
                              });
                            }}
                            className='h-8 bg-emerald-600 text-xs text-white hover:bg-emerald-700'
                          >
                            تأكيد الموافقة وإرسال الإشعار
                          </Button>
                          <Button
                            size='sm'
                            variant='ghost'
                            onClick={() => {
                              setApprovingId(null);
                              setChangingDecisionId(null);
                            }}
                            className='h-8 text-xs'
                          >
                            إلغاء
                          </Button>
                        </div>
                      ) : (
                        (() => {
                          const st = (inv.status || 'pending').toLowerCase();
                          const isApprovedOrDisbursed = st === 'approved' || st === 'disbursed';
                          const isRejected = st === 'rejected';
                          const isDecided = isApprovedOrDisbursed || isRejected;

                          if (!isDecided) {
                            return (
                              <>
                                <Button
                                  size='sm'
                                  variant='outline'
                                  disabled={approvalMutation.isPending}
                                  onClick={() => {
                                    setApprovingId(inv.id);
                                    setDisbursementAt(defaultDisbursementDateTime());
                                  }}
                                  className='gap-1 text-emerald-600 hover:bg-emerald-50'
                                >
                                  <Icons.circleCheck className='size-4' /> موافقة
                                </Button>
                                <Button
                                  size='sm'
                                  variant='outline'
                                  disabled={approvalMutation.isPending}
                                  onClick={() =>
                                    approvalMutation.mutate({ id: inv.id, action: 'reject' })
                                  }
                                  className='gap-1 text-rose-600 hover:bg-rose-50'
                                >
                                  <Icons.circleX className='size-4' /> رفض
                                </Button>
                              </>
                            );
                          }

                          if (changingDecisionId === inv.id) {
                            return (
                              <div className='flex flex-wrap items-center gap-1.5'>
                                {isApprovedOrDisbursed ? (
                                  <Button
                                    size='sm'
                                    variant='outline'
                                    disabled={approvalMutation.isPending}
                                    onClick={() => {
                                      setChangingDecisionId(null);
                                      approvalMutation.mutate({ id: inv.id, action: 'reject' });
                                    }}
                                    className='gap-1 text-rose-600 hover:bg-rose-50'
                                  >
                                    <Icons.circleX className='size-4' /> تغيير إلى رفض
                                  </Button>
                                ) : (
                                  <Button
                                    size='sm'
                                    variant='outline'
                                    disabled={approvalMutation.isPending}
                                    onClick={() => {
                                      setApprovingId(inv.id);
                                      setDisbursementAt(defaultDisbursementDateTime());
                                    }}
                                    className='gap-1 text-emerald-600 hover:bg-emerald-50'
                                  >
                                    <Icons.circleCheck className='size-4' /> تغيير إلى موافقة
                                  </Button>
                                )}
                                <Button
                                  size='sm'
                                  variant='ghost'
                                  onClick={() => setChangingDecisionId(null)}
                                  className='h-8 text-xs'
                                >
                                  إلغاء
                                </Button>
                              </div>
                            );
                          }

                          return (
                            <Button
                              size='sm'
                              variant='outline'
                              disabled={approvalMutation.isPending}
                              onClick={() => setChangingDecisionId(inv.id)}
                              className='gap-1 text-amber-600 hover:bg-amber-50'
                            >
                              <Icons.edit className='size-3.5' /> تعديل القرار
                            </Button>
                          );
                        })()
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
