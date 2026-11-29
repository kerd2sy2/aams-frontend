'use client';

import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { investigationApi } from '@/lib/aams/services';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { formatRiyadh } from '@/lib/aams/riyadh-time';

export default function AdvancesDisbursementPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'approved' | 'disbursed' | 'all'>('approved');

  const { data: investigations, isLoading } = useQuery({
    queryKey: ['investigations'],
    queryFn: () => investigationApi.getAll()
  });

  const disburseMutation = useMutation({
    mutationFn: (id: string) => investigationApi.disburse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investigations'] });
      toast.success('تم تأكيد صرف السلفة وإرسال إشعار للمندوب وخصمها من الراتب المتوقع');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'فشل في تأكيد صرف السلفة');
    }
  });

  const advances = useMemo(() => {
    return (investigations || [])
      .filter(
        (inv: any) =>
          (inv.type === 'advance' || inv.type === 'internet_advance') &&
          (inv.status === 'approved' || inv.status === 'disbursed')
      )
      .sort((a: any, b: any) => {
        if (a.status !== b.status) return a.status === 'approved' ? -1 : 1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [investigations]);

  const filtered = useMemo(() => {
    if (filter === 'all') return advances;
    return advances.filter((inv: any) => inv.status === filter);
  }, [advances, filter]);

  const awaitingCount = advances.filter((inv: any) => inv.status === 'approved').length;
  const disbursedCount = advances.filter((inv: any) => inv.status === 'disbursed').length;

  return (
    <PageContainer
      pageTitle='صرف السلف'
      pageDescription='تسليم السلف المعتمدة من الإدارة للمناديب وتأكيد الصرف الفعلي'
    >
      <div className='flex flex-col gap-4' dir='rtl'>
        <div className='grid grid-cols-2 gap-4'>
          <Card className='border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20'>
            <CardContent className='flex items-center gap-4 py-4'>
              <div className='flex size-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600'>
                <Icons.dollarSign className='size-6' />
              </div>
              <div>
                <p className='text-3xl font-black text-amber-700 dark:text-amber-400'>
                  {awaitingCount}
                </p>
                <p className='text-muted-foreground text-xs'>سلف بانتظار الصرف</p>
              </div>
            </CardContent>
          </Card>
          <Card className='border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20'>
            <CardContent className='flex items-center gap-4 py-4'>
              <div className='flex size-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600'>
                <Icons.circleCheck className='size-6' />
              </div>
              <div>
                <p className='text-3xl font-black text-emerald-700 dark:text-emerald-400'>
                  {disbursedCount}
                </p>
                <p className='text-muted-foreground text-xs'>سلف تم صرفها</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          {[
            { key: 'approved', label: `بانتظار الصرف (${awaitingCount})` },
            { key: 'disbursed', label: `تم الصرف (${disbursedCount})` },
            { key: 'all', label: `الكل (${advances.length})` }
          ].map((tab) => (
            <Button
              key={tab.key}
              variant={filter === tab.key ? 'default' : 'outline'}
              size='sm'
              onClick={() => setFilter(tab.key as any)}
              className='rounded-full'
            >
              {tab.label}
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
          <Card className='py-14 text-center'>
            <CardContent className='flex flex-col items-center'>
              <div className='bg-muted/50 mb-4 flex size-16 items-center justify-center rounded-2xl'>
                <Icons.inbox className='size-8' />
              </div>
              <h3 className='text-lg font-bold'>لا توجد سلف في هذا التصنيف</h3>
            </CardContent>
          </Card>
        ) : (
          <div className='space-y-3'>
            {filtered.map((inv: any) => {
              const isDisbursed = inv.status === 'disbursed';
              return (
                <Card key={inv.id}>
                  <CardContent className='py-4'>
                    <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
                      <div className='space-y-1'>
                        <div className='flex items-center gap-2'>
                          <p className='text-sm font-bold'>{inv.employee_name}</p>
                          <Badge variant='outline'>
                            {inv.type === 'internet_advance' ? 'سلفة إنترنت' : 'سلفة مالية'}
                          </Badge>
                        </div>
                        <p className='text-muted-foreground text-xs'>
                          الهوية: {inv.national_id || '—'} • موافقة الإدارة:{' '}
                          {inv.approved_by_name || '—'}
                        </p>
                        {inv.disbursement_at && (
                          <p className='text-xs font-semibold text-blue-600 dark:text-blue-400'>
                            موعد الصرف المحدد: {String(inv.disbursement_at).replace('T', ' ')}
                          </p>
                        )}
                        {inv.notes && (
                          <p className='text-muted-foreground text-xs'>ملاحظات: {inv.notes}</p>
                        )}
                      </div>

                      <div className='flex flex-wrap items-center gap-3'>
                        <span className='rounded-lg bg-emerald-50 px-3 py-1 text-sm font-black text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'>
                          {Number(inv.amount || 0).toLocaleString()} ريال
                        </span>
                        <Badge
                          variant='outline'
                          className={cn(
                            'border',
                            isDisbursed
                              ? 'border-emerald-300 bg-emerald-100 text-emerald-700'
                              : 'border-blue-300 bg-blue-100 text-blue-700'
                          )}
                        >
                          {isDisbursed ? 'تم الصرف' : 'بانتظار الصرف'}
                        </Badge>
                        {isDisbursed ? (
                          <span className='text-muted-foreground text-xs'>
                            تم الصرف بواسطة: {inv.disbursed_by_name || 'المشرف'}
                            {inv.disbursed_at
                              ? ` (${formatRiyadh(new Date(inv.disbursed_at), 'yyyy/MM/dd hh:mm a')})`
                              : ''}
                          </span>
                        ) : (
                          <Button
                            size='sm'
                            disabled={disburseMutation.isPending}
                            onClick={() => disburseMutation.mutate(inv.id)}
                            className='gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700'
                          >
                            <Icons.circleCheck className='size-4' /> تم الصرف
                          </Button>
                        )}
                      </div>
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
