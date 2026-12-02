'use client';

import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Bike, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { LoadingButton } from '@/components/ui/loading-button';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import { workApi } from '@/lib/aams/services';
import type { Employee, Vehicle, WorkSession } from '@/types/aams';

interface WorkSwapVehicleCardProps {
  employee: Employee;
  activeSession: WorkSession;
  vehicles: Vehicle[];
  onSwapped: () => void;
}

export function WorkSwapVehicleCard({
  employee,
  activeSession,
  vehicles,
  onSwapped
}: WorkSwapVehicleCardProps) {
  const oldPlate = (
    activeSession.motorcycle_number ||
    employee.motorcycle_number ||
    ''
  ).trim();
  const oldStartKm = Number(activeSession.start_km || 0);

  const [oldEndKm, setOldEndKm] = useState('');
  const [newPlate, setNewPlate] = useState('');
  const [newVehicleType, setNewVehicleType] = useState('motorcycle');
  const [newStartKm, setNewStartKm] = useState('');
  const [lastKnownNewKm, setLastKnownNewKm] = useState<number | null>(null);
  const [loadingNewKm, setLoadingNewKm] = useState(false);
  const [reason, setReason] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [plateSearch, setPlateSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredVehicles = useMemo(() => {
    const rawQ = toEnglishDigits(plateSearch).trim().toLowerCase();
    const digitsQ = rawQ.replace(/\D/g, '');
    const compactQ = rawQ.replace(/\s+/g, '');
    const normOld = toEnglishDigits(oldPlate).replace(/\s+/g, '').toLowerCase();

    return vehicles
      .filter((v) => {
        const p = (v.plate_number || '').trim();
        if (!p) return false;
        const k = toEnglishDigits(p).replace(/\s+/g, '').toLowerCase();
        if (normOld && k === normOld) return false;
        if (!rawQ) return true;
        const plateEn = toEnglishDigits(p).toLowerCase();
        const plateDigits = plateEn.replace(/\D/g, '');
        const keyStr = toEnglishDigits(String(v.key_number || '')).toLowerCase();
        return (
          plateEn.includes(rawQ) ||
          k.includes(compactQ) ||
          (digitsQ.length > 0 && plateDigits.includes(digitsQ)) ||
          (keyStr && keyStr.includes(rawQ))
        );
      })
      .slice(0, 25);
  }, [vehicles, plateSearch, oldPlate]);

  const handleSelectNewBike = async (v: Vehicle) => {
    const clean = v.plate_number.trim();
    setNewPlate(clean);
    setNewVehicleType(v.vehicle_type || v.type || 'motorcycle');
    setPickerOpen(false);
    setPlateSearch('');
    setLoadingNewKm(true);
    try {
      const last = await workApi.getLastKM(undefined, clean);
      const apiKm = Math.max(last?.last_end_km || 0, last?.last_start_km || 0);
      const bestKm = apiKm > 0 ? apiKm : Number(v.current_km || 0);
      setLastKnownNewKm(bestKm > 0 ? bestKm : null);
      setNewStartKm(bestKm > 0 ? String(bestKm) : '');
    } catch {
      const fallback = Number(v.current_km || 0);
      setLastKnownNewKm(fallback > 0 ? fallback : null);
      setNewStartKm(fallback > 0 ? String(fallback) : '');
    } finally {
      setLoadingNewKm(false);
    }
  };

  const handleConfirmSwap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const oldVal = Number(toEnglishDigits(oldEndKm));
    const newVal = Number(toEnglishDigits(newStartKm));

    if (!oldEndKm.trim() || isNaN(oldVal) || oldVal <= 0) {
      toast.error('أدخل عداد الإرجاع للدباب الحالي');
      return;
    }
    if (oldVal < oldStartKm) {
      toast.error(`عداد الإرجاع (${oldVal}) أقل من عداد البداية (${oldStartKm})`);
      return;
    }
    if (!newPlate.trim()) {
      toast.error('يرجى اختيار الدباب الجديد أولاً');
      return;
    }
    if (!newStartKm.trim() || isNaN(newVal) || newVal < 0) {
      toast.error('يرجى إدخال عداد البداية للدباب الجديد');
      return;
    }

    try {
      setSubmitting(true);
      await workApi.swapVehicle({
        employee_id: employee.id,
        old_end_km: oldVal,
        new_motorcycle_number: newPlate.trim(),
        new_vehicle_type: newVehicleType,
        new_start_km: newVal,
        reason: reason.trim() || 'تبديل دباب بواسطة المشرف من إدارة الشفت'
      });
      toast.success(
        `تم إغلاق الدباب (${oldPlate || 'الحالي'}) على ${oldVal} كم وتحويل ${employee.name} إلى (${newPlate.trim()}) مع استمرار الشفت.`
      );
      onSwapped();
    } catch (err: unknown) {
      const eObj = err as { response?: { data?: { error?: string; message?: string } }; message?: string };
      toast.error(
        eObj.response?.data?.error ||
          eObj.response?.data?.message ||
          eObj.message ||
          'تعذر تنفيذ تغيير الدباب'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleConfirmSwap} className='flex flex-col gap-4'>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        {/* Step 1: Close Current Bike */}
        <Card className='rounded-[20px] border-border/80'>
          <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
            <div className='flex items-center gap-2.5'>
              <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive'>
                <Bike className='size-4.5' />
              </div>
              <div>
                <h4 className='text-sm font-extrabold text-foreground'>1. إغلاق الدباب الحالي</h4>
                <p className='text-xs text-muted-foreground'>
                  عداد البداية المسجّل:{' '}
                  <span className='font-mono font-bold text-foreground'>
                    {oldStartKm.toLocaleString('en-US')} كم
                  </span>
                </p>
              </div>
            </div>

            {oldPlate && (
              <div className='flex justify-center rounded-2xl border border-border/70 bg-muted/30 py-3'>
                <SaudiPlate plate={oldPlate} size='md' />
              </div>
            )}

            <div className='flex flex-col gap-1.5'>
              <label className='text-sm font-semibold text-foreground'>
                عداد الإرجاع للدباب الحالي <span className='text-destructive'>*</span>
              </label>
              <div className='relative'>
                <Input
                  type='text'
                  inputMode='decimal'
                  placeholder={`أكبر من أو يساوي ${oldStartKm}`}
                  value={oldEndKm}
                  onChange={(e) => {
                    const v = toEnglishDigits(e.target.value).replace(/[^0-9.]/g, '');
                    if ((v.match(/\./g) || []).length <= 1) setOldEndKm(v);
                  }}
                  required
                  className='h-12 rounded-xl bg-muted pe-14 ps-4 font-mono text-base font-bold md:text-lg'
                />
                <span className='absolute top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground end-3'>
                  كم
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step 2: Pick New Bike */}
        <Card className='rounded-[20px] border-border/80'>
          <CardContent className='flex flex-col gap-4 p-4 sm:p-5'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e15200]/10 text-[#e15200] dark:text-[#ff8d4c]'>
                  <ArrowLeftRight className='size-4.5' />
                </div>
                <div>
                  <h4 className='text-sm font-extrabold text-foreground'>
                    2. اختيار الدباب الجديد وعداده
                  </h4>
                  <p className='text-xs text-muted-foreground'>
                    يستمر وقت الشفت تلقائياً على الدباب الجديد
                  </p>
                </div>
              </div>
            </div>

            <button
              type='button'
              onClick={() => setPickerOpen((p) => !p)}
              className='flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-input bg-muted/50 px-3.5 py-2.5 text-sm font-bold transition-colors hover:bg-muted'
            >
              <span className={newPlate ? 'text-foreground' : 'text-muted-foreground'}>
                {newPlate || 'اضغط لاختيار الدباب الجديد...'}
              </span>
              {pickerOpen ? (
                <ChevronUp className='size-4 text-muted-foreground' />
              ) : (
                <ChevronDown className='size-4 text-muted-foreground' />
              )}
            </button>

            {newPlate && !pickerOpen && (
              <div className='flex justify-center rounded-2xl border border-border/70 bg-muted/30 py-3'>
                <SaudiPlate plate={newPlate} size='md' />
              </div>
            )}

            {pickerOpen && (
              <div className='flex flex-col gap-2 rounded-2xl border border-border bg-muted/35 p-3'>
                <div className='relative'>
                  <Search className='pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3' />
                  <Input
                    type='text'
                    value={plateSearch}
                    onChange={(e) => setPlateSearch(e.target.value)}
                    placeholder='ابحث برقم اللوحة أو رقم المفتاح...'
                    className='h-11 rounded-xl bg-background ps-9 text-base md:text-sm'
                    autoFocus
                  />
                </div>
                <div className='flex max-h-[220px] flex-col gap-2 overflow-y-auto overscroll-contain'>
                  {filteredVehicles.length === 0 ? (
                    <p className='py-4 text-center text-xs text-muted-foreground'>
                      لا توجد دبابات مطابقة
                    </p>
                  ) : (
                    filteredVehicles.map((v) => (
                      <button
                        key={v.id}
                        type='button'
                        onClick={() => void handleSelectNewBike(v)}
                        className={cn(
                          'flex min-h-[72px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border/80 bg-background p-2 text-start transition-colors hover:border-[#e15200]/40 hover:bg-muted/40'
                        )}
                      >
                        <SaudiPlate plate={v.plate_number} size='xs' />
                        <div className='flex flex-col items-end gap-1'>
                          {v.key_number && (
                            <Badge variant='secondary' className='font-mono text-[11px]'>
                              مفتاح {v.key_number}
                            </Badge>
                          )}
                          <span className='font-mono text-xs font-bold text-foreground'>
                            {v.current_km > 0 ? `${v.current_km.toLocaleString('en-US')} كم` : '—'}
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {Boolean(newPlate) && (
              <div className='flex flex-col gap-1.5'>
                <div className='flex items-center justify-between gap-2'>
                  <label className='text-sm font-semibold text-foreground'>
                    عداد بداية الدباب الجديد <span className='text-destructive'>*</span>
                  </label>
                  {loadingNewKm ? (
                    <Icons.spinner className='size-3.5 animate-spin text-[#e15200]' />
                  ) : lastKnownNewKm !== null ? (
                    <span className='font-mono text-xs font-bold text-[#e15200] dark:text-[#ff8d4c]'>
                      آخر عداد: {lastKnownNewKm.toLocaleString('en-US')}
                    </span>
                  ) : null}
                </div>
                <div className='relative'>
                  <Input
                    type='text'
                    inputMode='decimal'
                    placeholder='أدخل عداد الدباب الجديد...'
                    value={newStartKm}
                    onChange={(e) => {
                      const v = toEnglishDigits(e.target.value).replace(/[^0-9.]/g, '');
                      if ((v.match(/\./g) || []).length <= 1) setNewStartKm(v);
                    }}
                    required
                    className='h-12 rounded-xl bg-muted pe-14 ps-4 font-mono text-base font-bold md:text-lg'
                  />
                  <span className='absolute top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground end-3'>
                    كم
                  </span>
                </div>
              </div>
            )}

            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-semibold text-muted-foreground'>
                سبب التبديل (اختياري)
              </label>
              <Input
                type='text'
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder='مثال: عطل مفاجئ / تغيير زيت...'
                className='h-11 rounded-xl bg-muted text-base md:text-sm'
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <LoadingButton
        type='submit'
        loading={submitting}
        loadingLabel='جاري تبديل الدباب...'
        size='lg'
        className='h-12 w-full rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] text-base font-extrabold text-white hover:opacity-95'
      >
        <ArrowLeftRight className='size-5' />
        <span>تأكيد تغيير الدباب للمندوب</span>
      </LoadingButton>
    </form>
  );
}
