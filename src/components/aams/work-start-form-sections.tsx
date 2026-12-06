'use client';

import type { FormEvent } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Icons } from '@/components/icons';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import type { Employee } from '@/types/aams';

interface WorkStartSearchCardProps {
  searchTerm: string;
  searching: boolean;
  onSearchTermChange: (value: string) => void;
  onSearchSubmit: (e: FormEvent) => void;
  onOpenScanner: () => void;
  t: (key: string) => string;
}

export function WorkStartSearchCard({
  searchTerm,
  searching,
  onSearchTermChange,
  onSearchSubmit,
  onOpenScanner,
  t
}: WorkStartSearchCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className='flex items-center gap-2.5 text-base font-semibold'>
          <div className='bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg'>
            <Icons.qrCode className='size-4' />
          </div>
          {t('مسح / اختيار المندوب')}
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
              autoFocus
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
            <span className='hidden sm:inline'>{t('مسح كاميرا')}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function WorkStartEmployeeSummaryCard({ employee }: { employee: Employee }) {
  const empImageSrc = employee.personal_image || '';
  return (
    <Card className='rounded-[20px] border-border/80'>
      <CardContent className='flex items-center justify-between gap-3 p-4'>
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
                {employee.national_id}
              </span>
              {employee.phone && <span className='font-mono'>{employee.phone}</span>}
            </div>
          </div>
        </div>
        <Badge className='shrink-0 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'>
          متاح — بدء شفت جديد
        </Badge>
      </CardContent>
    </Card>
  );
}

interface WorkStartOdometerCardProps {
  startKm: string;
  onStartKmChange: (value: string) => void;
  lastEndKm: number | null;
  notes: string;
  onNotesChange: (value: string) => void;
  isSubmitting: boolean;
  needsOilChange: boolean;
  t: (key: string) => string;
}

export function WorkStartOdometerCard({
  startKm,
  onStartKmChange,
  lastEndKm,
  notes,
  onNotesChange,
  isSubmitting,
  needsOilChange,
  t
}: WorkStartOdometerCardProps) {
  return (
    <Card className='rounded-[20px] border-border/80'>
      <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
          {/* Start KM */}
          <div className='flex flex-col gap-2'>
            <label className='text-sm font-bold text-foreground'>
              قراءة عداد البداية <span className='text-destructive'>*</span>
            </label>
            <div className='relative'>
              <Input
                type='text'
                inputMode='decimal'
                placeholder='أدخل قراءة العداد...'
                value={startKm}
                onChange={(e) => {
                  const v = toEnglishDigits(e.target.value).replace(/[^0-9.]/g, '');
                  if ((v.match(/\./g) || []).length <= 1) onStartKmChange(v);
                }}
                required
                className='h-12 rounded-xl bg-muted pe-14 ps-4 font-mono text-base font-bold md:text-lg'
              />
              <span className='absolute top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground end-3'>
                كم
              </span>
            </div>
            <div className='flex items-center justify-between gap-2 rounded-lg border bg-muted/50 px-3 py-1.5 text-xs'>
              <span className='flex items-center gap-1.5 text-muted-foreground'>
                <Icons.gauge className='size-3.5' />
                آخر عداد:
                <span className='font-mono font-bold text-foreground'>
                  {lastEndKm && lastEndKm > 0 ? lastEndKm.toLocaleString('en-US') : '—'}
                </span>
              </span>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={() => lastEndKm && lastEndKm > 0 && onStartKmChange(String(lastEndKm))}
                disabled={!lastEndKm || lastEndKm <= 0}
                className='h-7 rounded-md px-2 text-[11px] font-bold'
              >
                تعبئة تلقائية
              </Button>
            </div>
          </div>

          {/* Notes */}
          <div className='flex flex-col gap-2 md:col-span-2'>
            <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
              <Icons.fileText className='size-4 text-muted-foreground' />
              ملاحظات الشفت (اختياري)
            </label>
            <textarea
              placeholder='أي ملاحظات إضافية...'
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              rows={3}
              className='min-h-[96px] w-full flex-1 resize-none rounded-xl border border-input bg-muted px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring md:text-sm'
            />
          </div>
        </div>

        <LoadingButton
          type='submit'
          loading={isSubmitting}
          loadingLabel={t('جاري بدء الشفت...')}
          disabled={needsOilChange}
          size='lg'
          className='h-12 w-full rounded-xl bg-emerald-600 text-base font-extrabold text-white hover:bg-emerald-700'
        >
          <Icons.play className='size-5' />
          {t('تأكيد وبدء الشفت')}
        </LoadingButton>
      </CardContent>
    </Card>
  );
}
