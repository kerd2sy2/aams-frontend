'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { Vehicle, InventoryItem } from '@/types/aams';

export function getOilInterval(vehicleType?: string | null): number {
  return ['car', 'سيارة'].includes(
    String(vehicleType || '')
      .trim()
      .toLowerCase()
  )
    ? 10000
    : 1000;
}

interface OilVehicleCardProps {
  selectedVehicle: Vehicle;
  customKM: string;
  onCustomKMChange: (value: string) => void;
  selectedItemId: string;
  onSelectedItemIdChange: (value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  oilItems?: InventoryItem[];
  loadingOilItems: boolean;
  effectiveCurrentKM: number;
  distanceSinceOil: number;
  oilInterval: number;
  isOilNeeded: boolean;
  isOilApproaching: boolean;
  progressPercentage: number;
  isDispensing: boolean;
  onDispense: () => void;
  onClearSelection: () => void;
}

export function OilVehicleCard({
  selectedVehicle,
  customKM,
  onCustomKMChange,
  selectedItemId,
  onSelectedItemIdChange,
  notes,
  onNotesChange,
  oilItems,
  loadingOilItems,
  effectiveCurrentKM,
  distanceSinceOil,
  oilInterval,
  isOilNeeded,
  isOilApproaching,
  progressPercentage,
  isDispensing,
  onDispense,
  onClearSelection
}: OilVehicleCardProps) {
  return (
    <Card className='border-border/80 shadow-md'>
      <CardContent className='space-y-6 p-5 sm:p-6'>
        {/* Vehicle Header Card */}
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div className='flex items-center gap-4'>
            <div className='bg-primary/10 text-primary flex size-16 shrink-0 items-center justify-center rounded-2xl'>
              <Icons.bike className='size-8' />
            </div>
            <div>
              <div className='flex flex-wrap items-center gap-2.5'>
                <h2 className='font-mono text-2xl font-black tracking-wider'>
                  {selectedVehicle.plate_number}
                </h2>
                <Badge variant='secondary' className='text-xs font-semibold'>
                  {selectedVehicle.brand || 'دباب'} {selectedVehicle.model_year || ''}
                </Badge>
                <Badge
                  variant={
                    selectedVehicle.status === 'AVAILABLE'
                      ? 'default'
                      : selectedVehicle.status === 'MAINTENANCE'
                        ? 'destructive'
                        : 'outline'
                  }
                  className='text-xs'
                >
                  {selectedVehicle.status === 'AVAILABLE'
                    ? 'متاح'
                    : selectedVehicle.status === 'MAINTENANCE'
                      ? 'في الصيانة'
                      : 'قيد الاستخدام'}
                </Badge>
              </div>
              <div className='text-muted-foreground mt-1.5 flex flex-wrap items-center gap-3 text-xs'>
                {selectedVehicle.key_number && (
                  <span className='flex items-center gap-1 font-mono font-medium'>
                    <Icons.key className='size-3.5 text-amber-500' />
                    رقم المفتاح: {selectedVehicle.key_number}
                  </span>
                )}
                {selectedVehicle.branch?.name && (
                  <span className='flex items-center gap-1'>
                    الفرع: {selectedVehicle.branch.name}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={onClearSelection}
            aria-label='إلغاء التحديد'
            className='text-muted-foreground hover:text-destructive shrink-0'
          >
            <Icons.close className='size-5' />
          </Button>
        </div>

        {/* Oil Overdue Banner */}
        {isOilNeeded && (
          <div className='bg-destructive/10 border-destructive/30 text-destructive flex items-center gap-3.5 rounded-2xl border-2 p-4'>
            <Icons.warning className='size-6 shrink-0' />
            <div className='min-w-0'>
              <p className='text-sm font-black'>
                تنبيه: الدباب تجاوز موعد غيار الزيت ({oilInterval.toLocaleString('en-US')} كم)!
              </p>
              <p className='mt-0.5 text-xs opacity-90'>
                المسافة المقطوعة منذ آخر غيار زيت:{' '}
                <span className='font-mono font-bold'>
                  {distanceSinceOil.toLocaleString('en-US')} كم
                </span>
              </p>
            </div>
          </div>
        )}

        {/* 3-Column Stats Grid */}
        <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-3'>
          {/* Total / Current Distance */}
          <div className='bg-muted/40 border-border/70 space-y-1.5 rounded-2xl border p-4 text-center'>
            <Icons.gauge className='mx-auto size-5 text-blue-600 dark:text-blue-400' />
            <p className='text-muted-foreground text-xs font-medium'>العداد الحالي للدباب</p>
            <p className='font-mono text-xl font-black text-blue-700 dark:text-blue-300'>
              {effectiveCurrentKM.toLocaleString('en-US')}
            </p>
            <p className='text-muted-foreground text-[11px]'>كيلومتر</p>
          </div>

          {/* Distance Since Last Oil */}
          <div
            className={cn(
              'space-y-1.5 rounded-2xl border p-4 text-center',
              isOilNeeded
                ? 'bg-destructive/10 border-destructive/30'
                : isOilApproaching
                  ? 'border-amber-500/30 bg-amber-500/10'
                  : 'border-emerald-500/30 bg-emerald-500/10'
            )}
          >
            <Icons.droplet
              className={cn(
                'mx-auto size-5',
                isOilNeeded
                  ? 'text-destructive'
                  : isOilApproaching
                    ? 'text-amber-500'
                    : 'text-emerald-500'
              )}
            />
            <p className='text-muted-foreground text-xs font-medium'>المسافة منذ آخر غيار زيت</p>
            <p
              className={cn(
                'font-mono text-xl font-black',
                isOilNeeded
                  ? 'text-destructive'
                  : isOilApproaching
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
              )}
            >
              {distanceSinceOil.toLocaleString('en-US')}
            </p>
            <p className='text-muted-foreground text-[11px]'>
              من أصل {oilInterval.toLocaleString('en-US')} كم
            </p>
          </div>

          {/* Oil Status Badge */}
          <div
            className={cn(
              'flex flex-col items-center justify-center space-y-2 rounded-2xl border p-4 text-center',
              isOilNeeded
                ? 'bg-destructive/10 border-destructive/30'
                : isOilApproaching
                  ? 'border-amber-500/30 bg-amber-500/10'
                  : 'border-emerald-500/30 bg-emerald-500/10'
            )}
          >
            {isOilNeeded ? (
              <Icons.warning className='text-destructive size-6' />
            ) : isOilApproaching ? (
              <Icons.warning className='size-6 text-amber-500' />
            ) : (
              <Icons.circleCheck className='size-6 text-emerald-500' />
            )}
            <p className='text-muted-foreground text-xs font-medium'>حالة الزيت</p>
            <Badge
              variant={isOilNeeded ? 'destructive' : 'secondary'}
              className='text-xs font-bold'
            >
              {isOilNeeded
                ? 'يحتاج تغيير فوري'
                : isOilApproaching
                  ? 'يقترب من الموعد'
                  : 'حالة الزيت جيدة'}
            </Badge>
          </div>
        </div>

        {/* Progress Bar for Oil Life */}
        <div className='space-y-1.5'>
          <div className='text-muted-foreground flex justify-between text-xs'>
            <span>استهلاك الزيت: {progressPercentage}%</span>
            <span>الحد الأقصى: {oilInterval.toLocaleString('en-US')} كم</span>
          </div>
          <div className='bg-muted h-3 w-full overflow-hidden rounded-full'>
            <div
              className={cn(
                'h-full transition-all duration-300',
                isOilNeeded
                  ? 'bg-destructive'
                  : isOilApproaching
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
              )}
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        <Separator />

        {/* Dispense Details Form */}
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
          {/* Current KM Input */}
          <div className='space-y-2'>
            <Label htmlFor='current-km' className='text-xs font-semibold'>
              قراءة العداد الحالية (كم)
            </Label>
            <Input
              id='current-km'
              type='number'
              min='0'
              step='1'
              value={customKM}
              onChange={(e) => onCustomKMChange(e.target.value)}
              placeholder='أدخل قراءة العداد الحالية...'
              className='h-11 font-mono text-base font-semibold'
            />
            <p className='text-muted-foreground text-[11px]'>
              قراءة العداد المسجلة: {(selectedVehicle.current_km || 0).toLocaleString('en-US')} كم
            </p>
          </div>

          {/* Available Oil Item in Inventory */}
          <div className='space-y-2'>
            <Label htmlFor='oil-item' className='text-xs font-semibold'>
              صنف الزيت المصروف من المخزن
            </Label>
            {loadingOilItems ? (
              <div className='bg-muted/40 h-11 animate-pulse rounded-lg border' />
            ) : oilItems && oilItems.length > 0 ? (
              <select
                id='oil-item'
                value={selectedItemId}
                onChange={(e) => onSelectedItemIdChange(e.target.value)}
                className='bg-background border-input ring-offset-background placeholder:text-muted-foreground focus:ring-ring flex h-11 w-full rounded-md border px-3 py-2 text-sm focus:ring-2 focus:ring-offset-2 focus:outline-none'
              >
                <option value=''>صرف تلقائي من زيت المخزن المتاح</option>
                {oilItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} {item.quantity !== undefined ? `(المتاح: ${item.quantity})` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <div className='bg-muted/40 text-muted-foreground flex h-11 items-center rounded-md border px-3 text-xs'>
                صرف تلقائي من رصيد الزيت المتوفر
              </div>
            )}
            <p className='text-muted-foreground text-[11px]'>
              سيتم خصم 1 علبة/جركن زيت من رصيد المخزن تلقائياً
            </p>
          </div>

          {/* Notes Input */}
          <div className='space-y-2 md:col-span-2'>
            <Label htmlFor='notes' className='text-xs font-semibold'>
              ملاحظات الصرف (اختياري)
            </Label>
            <Input
              id='notes'
              type='text'
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder='مثال: غيار زيت دوري / تبديل فلتر...'
              className='h-11 text-sm'
            />
          </div>
        </div>

        {/* Submit Button */}
        <Button
          type='button'
          size='lg'
          disabled={isDispensing}
          onClick={onDispense}
          className='h-14 w-full gap-2.5 text-base font-bold shadow-md'
        >
          {isDispensing ? (
            <>
              <Icons.spinner className='size-5 animate-spin' />
              <span>جاري تسجيل وصرف الزيت وخصمه من المخزن...</span>
            </>
          ) : (
            <>
              <Icons.droplet className='size-5' />
              <span>تأكيد صرف وتغيير الزيت للدباب</span>
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
