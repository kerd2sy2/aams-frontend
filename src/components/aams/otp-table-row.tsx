'use client';

import React from 'react';
import type { OTPRequest } from '@/types/aams';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TableCell, TableRow } from '@/components/ui/table';
import { IconCheck, IconX, IconCopy, IconDeviceMobile, IconUser } from '@tabler/icons-react';

function formatTimeAgo(dateStr: string, isRTL: boolean) {
  try {
    const d = new Date(dateStr);
    const diffMs = Date.now() - d.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return isRTL ? 'الآن' : 'Just now';
    if (mins === 1) return isRTL ? 'منذ دقيقة' : '1 min ago';
    if (mins < 60) return isRTL ? `منذ ${mins} دقيقة` : `${mins} mins ago`;
    const hours = Math.floor(mins / 60);
    return isRTL ? `منذ ${hours} ساعة` : `${hours} hrs ago`;
  } catch {
    return dateStr;
  }
}

function getTimeRemaining(expiresAtStr: string, isRTL: boolean) {
  try {
    const exp = new Date(expiresAtStr).getTime();
    const diff = exp - Date.now();
    if (diff <= 0) return { text: isRTL ? 'منتهي الصلاحية' : 'Expired', isExpired: true };
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return {
      text: isRTL
        ? `متبقي ${mins}:${String(secs).padStart(2, '0')}`
        : `${mins}:${String(secs).padStart(2, '0')} left`,
      isExpired: false
    };
  } catch {
    return { text: '', isExpired: false };
  }
}

export interface OtpTableRowProps {
  otp: OTPRequest;
  isRTL: boolean;
  copiedId: string | null;
  onCopyOtp: (otp: OTPRequest) => void;
  onCancelOtp: (otp: OTPRequest) => void;
}

export function OtpTableRow({ otp, isRTL, copiedId, onCopyOtp, onCancelOtp }: OtpTableRowProps) {
  const remaining = getTimeRemaining(otp.expires_at, isRTL);
  const statusUpper = (otp.status || '').toUpperCase();
  const isPending = (statusUpper === 'PENDING' || statusUpper === '') && !remaining.isExpired;

  return (
    <TableRow className={isPending ? 'bg-orange-500/5 dark:bg-orange-950/10' : ''}>
      {/* Delegate Name & Photo */}
      <TableCell>
        <div className='flex items-center gap-3'>
          <div className='flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold overflow-hidden border'>
            {otp.employee?.personal_image ? (
              <img
                src={otp.employee.personal_image}
                alt={otp.employee_name}
                className='size-full object-cover'
              />
            ) : (
              <IconUser className='size-5' />
            )}
          </div>
          <div className='min-w-0'>
            <div className='font-bold truncate'>{otp.employee_name}</div>
            <div className='text-xs text-muted-foreground'>
              {otp.employee?.motorcycle_number
                ? `${isRTL ? 'دباب' : 'Bike'} #${otp.employee.motorcycle_number}`
                : otp.employee?.branch?.name || (isRTL ? 'مندوب ميداني' : 'Field Delegate')}
            </div>
          </div>
        </div>
      </TableCell>

      {/* National ID */}
      <TableCell>
        <div className='font-mono font-semibold text-sm'>💳 {otp.national_id}</div>
      </TableCell>

      {/* Big 4-Digit OTP Code */}
      <TableCell className='text-center'>
        <div className='inline-flex items-center gap-2'>
          <div
            className={`px-4 py-1.5 rounded-xl font-mono text-xl font-black tracking-widest border shadow-sm ${
              isPending
                ? 'bg-gradient-to-r from-orange-500/20 to-amber-500/20 text-orange-600 dark:text-orange-400 border-orange-500/40 ring-2 ring-orange-500/20'
                : statusUpper === 'VERIFIED'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                  : 'bg-muted text-muted-foreground border-border opacity-60'
            }`}
          >
            {otp.otp_code}
          </div>
          <Button
            variant='ghost'
            size='icon'
            className='size-8 rounded-lg text-muted-foreground hover:text-foreground'
            onClick={() => onCopyOtp(otp)}
            title={isRTL ? 'نسخ الرمز' : 'Copy code'}
          >
            {copiedId === otp.id ? (
              <IconCheck className='size-4 text-emerald-500' />
            ) : (
              <IconCopy className='size-4' />
            )}
          </Button>
        </div>
      </TableCell>

      {/* Status */}
      <TableCell>
        {statusUpper === 'VERIFIED' ? (
          <Badge className='bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'>
            <IconCheck className='size-3 mr-1' />
            {isRTL ? 'تم التوثيق' : 'Verified'}
          </Badge>
        ) : statusUpper === 'CANCELLED' || statusUpper === 'REJECTED' ? (
          <Badge variant='outline' className='text-muted-foreground'>
            <IconX className='size-3 mr-1' />
            {isRTL ? 'ملغي' : 'Cancelled'}
          </Badge>
        ) : isPending ? (
          <Badge className='bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30 hover:bg-orange-500/20 animate-pulse'>
            <span className='size-1.5 rounded-full bg-orange-500 mr-1.5 inline-block' />
            {isRTL ? 'نشط (بانتظار المندوب)' : 'Pending Entry'}
          </Badge>
        ) : (
          <Badge variant='outline' className='text-destructive/80 border-destructive/30'>
            <IconX className='size-3 mr-1' />
            {isRTL ? 'منتهي الصلاحية' : 'Expired'}
          </Badge>
        )}
      </TableCell>

      {/* Device Info */}
      <TableCell>
        <div className='flex items-start gap-1.5 text-xs text-muted-foreground'>
          <IconDeviceMobile className='size-4 shrink-0 text-foreground/70 mt-0.5' />
          <div className='flex flex-col min-w-0'>
            <span
              className='font-medium text-foreground truncate max-w-[200px]'
              title={otp.device_info}
            >
              {otp.device_info || (isRTL ? 'هاتف المندوب' : 'Delegate Phone')}
            </span>
            {otp.device_uuid && (
              <span
                className='text-[10px] text-muted-foreground/80 font-mono truncate max-w-[200px]'
                title={otp.device_uuid}
              >
                {isRTL ? 'معرّف:' : 'ID:'} {otp.device_uuid.replace(/^dev_/, '')}
              </span>
            )}
          </div>
        </div>
      </TableCell>

      {/* Timing */}
      <TableCell>
        <div className='text-xs space-y-0.5'>
          <div className='text-foreground font-medium'>{formatTimeAgo(otp.created_at, isRTL)}</div>
          {isPending && (
            <div className='text-orange-600 dark:text-orange-400 font-semibold'>
              ⏳ {remaining.text}
            </div>
          )}
          {otp.verified_at && (
            <div className='text-emerald-600 dark:text-emerald-400'>
              ✓ {formatTimeAgo(otp.verified_at, isRTL)}
            </div>
          )}
        </div>
      </TableCell>

      {/* Actions */}
      <TableCell className='text-center'>
        <div className='flex items-center justify-center gap-1.5'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => onCopyOtp(otp)}
            className='h-8 text-xs'
          >
            <IconCopy className={`size-3.5 ${isRTL ? 'ml-1' : 'mr-1'}`} />
            {isRTL ? 'نسخ الرمز' : 'Copy'}
          </Button>
          {isPending && (
            <Button
              variant='ghost'
              size='sm'
              onClick={() => onCancelOtp(otp)}
              className='h-8 text-xs text-destructive hover:bg-destructive/10'
            >
              <IconX className={`size-3.5 ${isRTL ? 'ml-1' : 'mr-1'}`} />
              {isRTL ? 'إلغاء' : 'Cancel'}
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
