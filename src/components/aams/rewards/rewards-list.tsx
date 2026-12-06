'use client';

import React from 'react';
import { Check, CheckCircle2, Gift, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { cn } from '@/lib/utils';
import type { ScratchReward } from '@/lib/aams/rewards-api';
import { getBanknoteSrc, REWARD_STATUS_META } from './reward-meta';

interface RewardsListProps {
  isLoading: boolean;
  rewards: ScratchReward[];
  onConfirmPayout: (reward: ScratchReward) => void;
  onDelete: (id: string) => void;
}

export function RewardsList({ isLoading, rewards, onConfirmPayout, onDelete }: RewardsListProps) {
  if (isLoading) {
    return (
      <Card className='flex-1 rounded-2xl'>
        <CardContent className='py-12 text-center text-sm text-muted-foreground'>
          جاري تحميل المكافآت...
        </CardContent>
      </Card>
    );
  }

  if (rewards.length === 0) {
    return (
      <Card className='flex-1 rounded-2xl border-dashed'>
        <CardContent className='flex flex-col items-center justify-center gap-2 py-12 text-center'>
          <Gift className='size-8 text-muted-foreground/60' />
          <p className='text-sm font-bold text-muted-foreground'>
            لا توجد مكافآت خربشة مطابقة حالياً
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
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
            {rewards.map((item) => {
              const meta = REWARD_STATUS_META[item.status] || REWARD_STATUS_META.PENDING;
              const banknoteSrc = getBanknoteSrc(item.amount);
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
                    {banknoteSrc ? (
                      <div className='inline-flex items-center gap-2'>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={banknoteSrc}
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
                    <Badge
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                        meta.badgeClass
                      )}
                    >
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
                            onClick={() => onConfirmPayout(item)}
                            className='min-h-9 gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700'
                          >
                            <CheckCircle2 className='size-3.5' />
                            <span>تأكيد الصرف</span>
                          </Button>
                          <Button
                            type='button'
                            size='icon'
                            variant='ghost'
                            onClick={() => onDelete(item.id)}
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

      <div className='flex flex-col gap-2.5 md:hidden'>
        {rewards.map((item) => {
          const meta = REWARD_STATUS_META[item.status] || REWARD_STATUS_META.PENDING;
          const banknoteSrc = getBanknoteSrc(item.amount);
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
                  {banknoteSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={banknoteSrc}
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
                  <Badge
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                      meta.badgeClass
                    )}
                  >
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
                      onClick={() => onConfirmPayout(item)}
                      className='h-11 flex-1 gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700'
                    >
                      <CheckCircle2 className='size-4' />
                      <span>تأكيد صرف المكافأة</span>
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      onClick={() => onDelete(item.id)}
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
  );
}
