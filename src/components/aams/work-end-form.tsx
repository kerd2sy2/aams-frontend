'use client';

import type { FormEvent } from 'react';
import { ar } from 'date-fns/locale';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import {
  PLATFORM_LOGOS,
  getPlatformColor,
  type DeliveryPlatformKey
} from '@/lib/aams/work-identifier-utils';
import type { Employee, WorkSession } from '@/types/aams';

export interface ActiveIdentifierCardItem {
  appKey: DeliveryPlatformKey;
  code: string;
  driverName: string;
  imageUrl: string;
  appNameAr: string;
}

interface WorkEndFormProps {
  selectedEmployee: Employee;
  activeSession: WorkSession;
  activeIdentifierCards: ActiveIdentifierCardItem[];
  startKmNum: number;
  durationString: string;
  endKm: string;
  onEndKmChange: (value: string) => void;
  ordersCount: string;
  onOrdersCountChange: (value: string) => void;
  fuelCost: string;
  onFuelCostChange: (value: string) => void;
  calculatedDistance: number;
  notes: string;
  onNotesChange: (value: string) => void;
  isSubmitting: boolean;
  onSubmit: (e: FormEvent) => void;
  t: (key: string) => string;
}

export function WorkEndForm({
  selectedEmployee,
  activeSession,
  activeIdentifierCards,
  startKmNum,
  durationString,
  endKm,
  onEndKmChange,
  ordersCount,
  onOrdersCountChange,
  fuelCost,
  onFuelCostChange,
  calculatedDistance,
  notes,
  onNotesChange,
  isSubmitting,
  onSubmit,
  t
}: WorkEndFormProps) {
  return (
    <form onSubmit={onSubmit} className='flex flex-col gap-4'>
      {/* Active Identifier(s) with Photo + Account Name + App Name */}
      {activeIdentifierCards.length > 0 && (
        <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3'>
          {activeIdentifierCards.map((card) => (
            <div
              key={`${card.appKey}-${card.code}`}
              className='flex items-center gap-3 rounded-2xl border border-border/80 bg-card p-3'
            >
              <div className='relative shrink-0'>
                {card.imageUrl ? (
                  <img
                    src={card.imageUrl}
                    alt={card.driverName}
                    className='size-11 rounded-full border border-border object-cover'
                  />
                ) : (
                  <div className='flex size-11 items-center justify-center rounded-full border border-border bg-muted'>
                    <img
                      src={PLATFORM_LOGOS[card.appKey]}
                      alt={card.appNameAr}
                      className='size-6 rounded-md object-contain'
                    />
                  </div>
                )}
                {card.imageUrl && (
                  <img
                    src={PLATFORM_LOGOS[card.appKey]}
                    alt={card.appNameAr}
                    className='absolute -bottom-0.5 -end-0.5 size-4.5 rounded-sm border border-background bg-white object-contain p-0.5'
                  />
                )}
              </div>
              <div className='min-w-0 flex-1'>
                <p className='truncate text-sm font-extrabold text-foreground'>{card.driverName}</p>
                <div className='mt-0.5 flex items-center gap-1.5 text-xs'>
                  <span className='font-bold' style={{ color: getPlatformColor(card.appKey) }}>
                    {card.appNameAr}
                  </span>
                  <span className='text-muted-foreground'>·</span>
                  <span className='font-mono font-semibold text-muted-foreground'>{card.code}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Card className='rounded-[20px] border-border/80'>
        <CardContent className='flex flex-col gap-5 p-4 sm:p-5'>
          {/* Info Cards */}
          <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
            <div className='flex flex-col items-center gap-1 rounded-xl border bg-muted/50 p-3 text-center'>
              <Icons.key className='size-4 text-muted-foreground' />
              <span className='text-[10px] font-medium text-muted-foreground'>
                {t('رقم المفتاح')}
              </span>
              <span className='font-mono text-base font-bold text-foreground'>
                {selectedEmployee.key_number || '—'}
              </span>
            </div>

            <div className='flex flex-col items-center gap-1 rounded-xl border bg-muted/50 p-3 text-center'>
              <Icons.clock className='size-4 text-muted-foreground' />
              <span className='text-[10px] font-medium text-muted-foreground'>مدة العمل</span>
              <span className='font-mono text-sm font-bold text-foreground'>{durationString}</span>
            </div>

            <div className='flex flex-col items-center gap-1 rounded-xl border bg-muted/50 p-3 text-center'>
              <Icons.gauge className='size-4 text-muted-foreground' />
              <span className='text-[10px] font-medium text-muted-foreground'>عداد البداية</span>
              <span className='font-mono text-base font-bold text-foreground'>
                {startKmNum.toLocaleString('en-US')}
                <span className='ms-0.5 text-[10px] font-medium text-muted-foreground'>كم</span>
              </span>
            </div>

            <div className='flex flex-col items-center gap-1 rounded-xl border bg-muted/50 p-3 text-center'>
              <Icons.clock className='size-4 text-muted-foreground' />
              <span className='text-[10px] font-medium text-muted-foreground'>وقت البداية</span>
              <span className='font-mono text-xs font-bold text-foreground'>
                {activeSession.start_time
                  ? formatRiyadh(new Date(activeSession.start_time), 'hh:mm a', {
                      locale: ar
                    })
                  : '—'}
              </span>
            </div>
          </div>

          {/* End KM + Orders + Fuel + Distance Row */}
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
            <div className='flex flex-col gap-2'>
              <label className='text-sm font-bold text-foreground'>
                قراءة عداد النهاية <span className='text-destructive'>*</span>
              </label>
              <div className='relative'>
                <Input
                  type='text'
                  inputMode='decimal'
                  placeholder={`أكبر من ${activeSession.start_km ?? 0}`}
                  value={endKm}
                  onChange={(e) => {
                    const v = toEnglishDigits(e.target.value).replace(/[^0-9.]/g, '');
                    if ((v.match(/\./g) || []).length <= 1) onEndKmChange(v);
                  }}
                  required
                  className='h-12 rounded-xl bg-muted pe-14 ps-4 font-mono text-base font-bold md:text-lg'
                />
                <span className='absolute top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground end-3'>
                  كم
                </span>
              </div>
            </div>

            <div className='flex flex-col gap-2'>
              <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                <Icons.inventory className='size-4 text-muted-foreground' />
                عدد الطلبات
              </label>
              <Input
                type='text'
                inputMode='numeric'
                value={ordersCount}
                onChange={(e) => {
                  const v = toEnglishDigits(e.target.value).replace(/[^0-9]/g, '');
                  onOrdersCountChange(v);
                }}
                className='h-12 rounded-xl bg-muted font-mono text-base font-bold md:text-lg'
              />
            </div>

            <div className='flex flex-col gap-2'>
              <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                <Icons.fuel className='size-4 text-muted-foreground' />
                الوقود (ر.س)
              </label>
              <Input
                type='text'
                inputMode='decimal'
                value={fuelCost}
                onChange={(e) => {
                  const v = toEnglishDigits(e.target.value).replace(/[^0-9.]/g, '');
                  if ((v.match(/\./g) || []).length <= 1) onFuelCostChange(v);
                }}
                className='h-12 rounded-xl bg-muted font-mono text-base font-bold md:text-lg'
              />
            </div>

            <div className='flex flex-col gap-2'>
              <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
                <Icons.route className='size-4 text-muted-foreground' />
                المسافة المقطوعة
              </label>
              <div className='flex h-12 items-center rounded-xl border border-input bg-muted px-4'>
                <span className='font-mono text-lg font-bold text-foreground'>
                  {calculatedDistance.toFixed(2)}
                  <span className='ms-1 text-sm font-medium text-muted-foreground'>كم</span>
                </span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className='flex flex-col gap-2'>
            <label className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
              <Icons.fileText className='size-4 text-muted-foreground' />
              ملاحظات الشفت (اختياري)
            </label>
            <textarea
              placeholder='أي ملاحظات إضافية...'
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              rows={3}
              className='min-h-[80px] w-full resize-none rounded-xl border border-input bg-muted px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring md:text-sm'
            />
          </div>

          {/* Direct Supervisor Certification Notice */}
          <div className='flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300'>
            <Icons.check className='size-4 shrink-0 text-emerald-600 dark:text-emerald-400' />
            <span>
              {t(
                'مصادقة معتمدة فورياً: إنهاء الدوام من لوحة تحكم المشرف يُعتمد ويُصدّق مباشرة دون الحاجة لمراجعة لاحقة.'
              )}
            </span>
          </div>

          {/* Submit */}
          <LoadingButton
            type='submit'
            loading={isSubmitting}
            loadingLabel={t('جاري إنهاء ومصادقة الشفت...')}
            size='lg'
            className='h-12 w-full rounded-xl bg-destructive text-base font-extrabold text-white hover:bg-destructive/90'
          >
            <Icons.check className='size-5' />
            {t('تأكيد وإنهاء الشفت (مصادق فورياً)')}
          </LoadingButton>
        </CardContent>
      </Card>
    </form>
  );
}
