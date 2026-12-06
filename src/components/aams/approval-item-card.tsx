'use client';

import { toast } from 'sonner';
import type { investigationApi } from '@/lib/aams/services';
import { Icons } from '@/components/icons';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { formatRiyadh } from '@/lib/aams/riyadh-time';

export type ApprovalInvestigationItem = Awaited<ReturnType<typeof investigationApi.getAll>>[number];

export const TYPE_LABEL: Record<string, string> = {
  advance: 'سلفة',
  internet_advance: 'سلفة انترنت'
};

export function statusInfo(status?: string) {
  const s = (status || 'pending').toLowerCase();
  if (s === 'disbursed')
    return { label: 'تم الصرف', color: 'bg-sky-100 text-sky-700 border-sky-300' };
  if (s === 'approved')
    return { label: 'موافق عليه', color: 'bg-emerald-100 text-emerald-700 border-emerald-300' };
  if (s === 'rejected')
    return { label: 'مرفوض', color: 'bg-rose-100 text-rose-700 border-rose-300' };
  return { label: 'قيد الانتظار', color: 'bg-amber-100 text-amber-700 border-amber-300' };
}

export function defaultDisbursementDateTime() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export interface ApprovalItemCardProps {
  inv: ApprovalInvestigationItem;
  editingAmountId: string | null;
  editingAmountVal: string;
  approvingId: string | null;
  changingDecisionId: string | null;
  disbursementAt: string;
  isUpdatingAmount: boolean;
  isApprovalPending: boolean;
  onStartEditAmount: (id: string, amount: string) => void;
  onChangeEditAmount: (val: string) => void;
  onCancelEditAmount: () => void;
  onSaveAmount: (payload: { id: string; employee_id: string; amount: number }) => void;
  onStartApprove: (id: string) => void;
  onCancelApprove: () => void;
  onChangeDisbursementAt: (val: string) => void;
  onApprove: (id: string, disbursementAt: string) => void;
  onReject: (id: string) => void;
  onChangeDecision: (id: string | null) => void;
}

export function ApprovalItemCard({
  inv,
  editingAmountId,
  editingAmountVal,
  approvingId,
  changingDecisionId,
  disbursementAt,
  isUpdatingAmount,
  isApprovalPending,
  onStartEditAmount,
  onChangeEditAmount,
  onCancelEditAmount,
  onSaveAmount,
  onStartApprove,
  onCancelApprove,
  onChangeDisbursementAt,
  onApprove,
  onReject,
  onChangeDecision
}: ApprovalItemCardProps) {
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

  const st = (inv.status || 'pending').toLowerCase();
  const isApprovedOrDisbursed = st === 'approved' || st === 'disbursed';
  const isRejected = st === 'rejected';
  const isDecided = isApprovedOrDisbursed || isRejected;

  return (
    <Card className='overflow-hidden'>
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
              <p className='text-muted-foreground text-xs'>رقم الهوية: {inv.national_id}</p>
              <p className='text-muted-foreground text-xs'>المشرف: {inv.supervisor_name}</p>
              <p className='text-muted-foreground font-mono text-xs'>
                {formatRiyadh(new Date(inv.created_at), 'yyyy/MM/dd hh:mm a')}
              </p>
            </div>
          </div>
          <div className='flex flex-wrap items-center gap-3'>
            <Badge variant='outline'>{TYPE_LABEL[inv.type]}</Badge>
            {inv.amount != null && (
              <span className='text-xs font-bold'>{inv.amount.toLocaleString()} ريال</span>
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
                onChange={(e) => onChangeEditAmount(e.target.value)}
                className='h-8 w-28 text-xs font-mono'
                placeholder='المبلغ'
              />
              <Button
                size='sm'
                variant='default'
                disabled={isUpdatingAmount}
                onClick={() => {
                  const parsed = parseFloat(editingAmountVal);
                  if (!parsed || parsed <= 0) {
                    toast.error('أدخل مبلغاً صحيحاً');
                    return;
                  }
                  onSaveAmount({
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
                onClick={onCancelEditAmount}
                className='h-8 text-xs'
              >
                إلغاء
              </Button>
            </div>
          ) : (
            <Button
              size='sm'
              variant='outline'
              onClick={() => onStartEditAmount(inv.id, String(inv.amount ?? ''))}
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
                onChange={(e) => onChangeDisbursementAt(e.target.value)}
                className='h-8 w-48 text-xs font-mono'
              />
              <Button
                size='sm'
                variant='default'
                disabled={isApprovalPending}
                onClick={() => onApprove(inv.id, disbursementAt)}
                className='h-8 bg-emerald-600 text-xs text-white hover:bg-emerald-700'
              >
                تأكيد الموافقة وإرسال الإشعار
              </Button>
              <Button size='sm' variant='ghost' onClick={onCancelApprove} className='h-8 text-xs'>
                إلغاء
              </Button>
            </div>
          ) : !isDecided ? (
            <>
              <Button
                size='sm'
                variant='outline'
                disabled={isApprovalPending}
                onClick={() => onStartApprove(inv.id)}
                className='gap-1 text-emerald-600 hover:bg-emerald-50'
              >
                <Icons.circleCheck className='size-4' /> موافقة
              </Button>
              <Button
                size='sm'
                variant='outline'
                disabled={isApprovalPending}
                onClick={() => onReject(inv.id)}
                className='gap-1 text-rose-600 hover:bg-rose-50'
              >
                <Icons.circleX className='size-4' /> رفض
              </Button>
            </>
          ) : changingDecisionId === inv.id ? (
            <div className='flex flex-wrap items-center gap-1.5'>
              {isApprovedOrDisbursed ? (
                <Button
                  size='sm'
                  variant='outline'
                  disabled={isApprovalPending}
                  onClick={() => {
                    onChangeDecision(null);
                    onReject(inv.id);
                  }}
                  className='gap-1 text-rose-600 hover:bg-rose-50'
                >
                  <Icons.circleX className='size-4' /> تغيير إلى رفض
                </Button>
              ) : (
                <Button
                  size='sm'
                  variant='outline'
                  disabled={isApprovalPending}
                  onClick={() => onStartApprove(inv.id)}
                  className='gap-1 text-emerald-600 hover:bg-emerald-50'
                >
                  <Icons.circleCheck className='size-4' /> تغيير إلى موافقة
                </Button>
              )}
              <Button
                size='sm'
                variant='ghost'
                onClick={() => onChangeDecision(null)}
                className='h-8 text-xs'
              >
                إلغاء
              </Button>
            </div>
          ) : (
            <Button
              size='sm'
              variant='outline'
              disabled={isApprovalPending}
              onClick={() => onChangeDecision(inv.id)}
              className='gap-1 text-amber-600 hover:bg-amber-50'
            >
              <Icons.edit className='size-3.5' /> تعديل القرار
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
