'use client';

import type { FormEvent } from 'react';
import { ArrowLeftRight, Square } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Icons } from '@/components/icons';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/aams';

interface WorkEndSearchCardProps {
  searchTerm: string;
  searching: boolean;
  onSearchTermChange: (value: string) => void;
  onSearchSubmit: (e: FormEvent) => void;
  onOpenScanner: () => void;
  t: (key: string) => string;
}

export function WorkEndSearchCard({
  searchTerm,
  searching,
  onSearchTermChange,
  onSearchSubmit,
  onOpenScanner,
  t
}: WorkEndSearchCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2.5 text-base font-bold'>
          <div className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/25 dark:text-[#f5f5f5]'>
            <Icons.qrCode className='size-4' />
          </div>
          {t('مسح / اختيار الموظف')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className='flex flex-col items-stretch gap-3 sm:flex-row sm:items-center'>
          <form onSubmit={onSearchSubmit} className='relative flex-1'>
            <Icons.search className='text-muted-foreground pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 start-3' />
            <Input
              type='text'
              placeholder={t('ابحث بالاسم، رقم الهوية، أو امسح الباركود...')}
              value={searchTerm}
              onChange={(e) => onSearchTermChange(e.target.value)}
              className='h-11 ps-9 pe-24 text-base md:text-sm'
            />
            <Button
              type='submit'
              disabled={searching || !searchTerm.trim()}
              size='sm'
              className='absolute end-2 top-1/2 -translate-y-1/2'
            >
              {searching ? <Icons.spinner className='size-3.5 animate-spin' /> : t('Search')}
            </Button>
          </form>
          <Button type='button' onClick={onOpenScanner} variant='outline' className='h-11 gap-2'>
            <Icons.qrCode className='size-4' />
            <span>{t('مسح كاميرا')}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

interface WorkEndEmployeeHeaderProps {
  employee: Employee;
  activePlate: string;
  workingAction: 'end' | 'swap';
  onWorkingActionChange: (action: 'end' | 'swap') => void;
}

export function WorkEndEmployeeHeader({
  employee,
  activePlate,
  workingAction,
  onWorkingActionChange
}: WorkEndEmployeeHeaderProps) {
  const empImageSrc = employee.personal_image || '';
  return (
    <>
      <Card className='rounded-[20px] border-border/80'>
        <CardContent className='flex flex-wrap items-center justify-between gap-4 p-4'>
          <div className='flex min-w-0 flex-1 items-center gap-3 sm:gap-4'>
            <Avatar className='size-12 shrink-0 rounded-xl border sm:size-14'>
              {empImageSrc ? (
                <AvatarImage src={empImageSrc} alt={employee.name} className='rounded-xl' />
              ) : null}
              <AvatarFallback className='rounded-xl'>
                <Icons.user className='text-muted-foreground size-6' />
              </AvatarFallback>
            </Avatar>
            <div className='min-w-0'>
              <h3 className='truncate text-base font-extrabold text-foreground sm:text-lg'>
                {employee.name}
              </h3>
              <div className='mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground'>
                <span className='flex items-center gap-1 font-mono'>
                  <Icons.key className='size-3' />
                  {employee.national_id || '—'}
                </span>
                <Badge className='rounded-full bg-[#e15200]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'>
                  يعمل الآن
                </Badge>
              </div>
            </div>
          </div>

          {activePlate && <SaudiPlate plate={activePlate} size='sm' />}
        </CardContent>
      </Card>

      <div className='grid grid-cols-2 gap-2.5'>
        <button
          type='button'
          onClick={() => onWorkingActionChange('end')}
          className={cn(
            'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all active:scale-[0.99]',
            workingAction === 'end'
              ? 'border-destructive bg-destructive/10 text-destructive'
              : 'border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground'
          )}
        >
          <Square className='size-4 fill-current' />
          <span>إنهاء الشفت</span>
        </button>
        <button
          type='button'
          onClick={() => onWorkingActionChange('swap')}
          className={cn(
            'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all active:scale-[0.99]',
            workingAction === 'swap'
              ? 'border-[#e15200] bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'
              : 'border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground'
          )}
        >
          <ArrowLeftRight className='size-4' />
          <span>تغيير الدباب</span>
        </button>
      </div>
    </>
  );
}

interface WorkEndLateNightDialogProps {
  open: boolean;
  yesterdayDate: string;
  onClose: () => void;
  onRecordYesterday: () => void;
  onRecordToday: () => void;
}

export function WorkEndLateNightDialog({
  open,
  yesterdayDate,
  onClose,
  onRecordYesterday,
  onRecordToday
}: WorkEndLateNightDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <AlertDialogContent dir='rtl'>
        <AlertDialogHeader>
          <AlertDialogTitle>هل نسيت فتح الوردية أمس؟</AlertDialogTitle>
          <AlertDialogDescription>
            تم فتح وإغلاق هذه الوردية خلال أقل من 30 دقيقة بعد منتصف الليل. هل تريد تسجيل هذه الطلبات
            في يوم أمس ({yesterdayDate})؟
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className='gap-2 sm:justify-start'>
          <AlertDialogAction onClick={onRecordYesterday}>
            نعم، سجلها في يوم {yesterdayDate}
          </AlertDialogAction>
          <AlertDialogCancel onClick={onRecordToday}>لا، سجلها في اليوم الحالي</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
