'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { ScratchReward } from '@/lib/aams/rewards-api';
import { getBanknoteSrc } from './reward-meta';

interface ConfirmPayoutDialogProps {
  target: ScratchReward | null;
  onClose: () => void;
  dir: 'rtl' | 'ltr';
  isPending: boolean;
  onConfirm: (id: string) => void;
}

export function ConfirmPayoutDialog({
  target,
  onClose,
  dir,
  isPending,
  onConfirm
}: ConfirmPayoutDialogProps) {
  const banknoteSrc = target ? getBanknoteSrc(target.amount) : null;

  return (
    <Dialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent dir={dir} showCloseButton={false} className='p-5 sm:max-w-md'>
        <DialogHeader>
          <DialogTitle className='text-base font-extrabold'>تأكيد صرف المكافأة للموظف</DialogTitle>
        </DialogHeader>

        {target && (
          <div className='flex flex-col gap-4'>
            <div className='flex flex-col items-center gap-2.5 rounded-2xl border border-border bg-muted/40 p-4 text-center'>
              <p className='text-sm font-bold text-foreground'>{target.employee_name}</p>
              {banknoteSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={banknoteSrc}
                  alt={`${target.amount} ر.س`}
                  className='h-24 w-[214px] rounded-xl border border-border/60 object-cover shadow-xs'
                />
              ) : (
                <p className='mt-1 font-mono text-2xl font-black text-[#e15200] dark:text-[#ff8d4c]'>
                  {Number(target.amount).toLocaleString('en-US')} ر.س
                </p>
              )}
              {target.note && <p className='mt-1 text-xs text-muted-foreground'>{target.note}</p>}
            </div>

            <p className='text-xs leading-relaxed text-muted-foreground'>
              بتأكيدك لصرف هذه المكافأة، سيتم تسجيل الصرف باسمك وستختفي بطاقة المكافأة فوراً من حساب
              الموظف في التطبيق (ولا تؤثر على تفاصيل الراتب).
            </p>

            <div className='flex items-center justify-end gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={onClose}
                className='h-11 rounded-xl px-4 font-bold'
              >
                إلغاء
              </Button>
              <LoadingButton
                type='button'
                loading={isPending}
                loadingLabel='جاري التأكيد...'
                onClick={() => onConfirm(target.id)}
                className='h-11 rounded-xl bg-emerald-600 px-5 font-extrabold text-white hover:bg-emerald-700'
              >
                تأكيد الصرف وإخفاء الكرت
              </LoadingButton>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
