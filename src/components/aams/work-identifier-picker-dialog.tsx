'use client';

import React from 'react';
import { Check, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import {
  PLATFORM_LOGOS,
  getPlatformColor,
  getPlatformLabelAr,
  type DeliveryPlatformKey,
  type NormalizedIdentifier,
  type SelectedPlatformItem
} from '@/lib/aams/work-identifier-utils';

interface WorkIdentifierPickerDialogProps {
  idPickerApp: DeliveryPlatformKey | null;
  onClose: () => void;
  idSearch: string;
  onIdSearchChange: (value: string) => void;
  manualCode: string;
  onManualCodeChange: (value: string) => void;
  pickerFilteredIds: NormalizedIdentifier[];
  selectedApps: SelectedPlatformItem[];
  onSelectIdentifierCode: (key: DeliveryPlatformKey, code: string) => void;
  dir: 'rtl' | 'ltr';
}

export function WorkIdentifierPickerDialog({
  idPickerApp,
  onClose,
  idSearch,
  onIdSearchChange,
  manualCode,
  onManualCodeChange,
  pickerFilteredIds,
  selectedApps,
  onSelectIdentifierCode,
  dir
}: WorkIdentifierPickerDialogProps) {
  return (
    <Dialog
      open={Boolean(idPickerApp)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        dir={dir}
        showCloseButton={false}
        className='flex max-h-[88dvh] flex-col gap-3 p-4 sm:max-w-lg sm:p-5'
      >
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2.5 text-base font-extrabold'>
            {idPickerApp && (
              <img
                src={PLATFORM_LOGOS[idPickerApp]}
                alt={getPlatformLabelAr(idPickerApp)}
                className='size-7 rounded-lg border border-border bg-white object-contain p-0.5'
              />
            )}
            <span>اختيار معرّف {idPickerApp ? getPlatformLabelAr(idPickerApp) : ''}</span>
          </DialogTitle>
        </DialogHeader>

        {/* Search */}
        <div className='relative'>
          <Search className='pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3' />
          <Input
            type='text'
            value={idSearch}
            onChange={(e) => onIdSearchChange(e.target.value)}
            placeholder='ابحث باسم الحساب أو رقم المعرّف...'
            className='h-11 rounded-xl ps-9 text-base md:text-sm'
            autoFocus
          />
        </div>

        {/* Identifiers List */}
        <div className='flex max-h-[46dvh] flex-col gap-2 overflow-y-auto overscroll-contain pe-0.5'>
          {pickerFilteredIds.length === 0 ? (
            <div className='py-8 text-center text-xs font-semibold text-muted-foreground'>
              لا توجد معرّفات مطابقة للبحث
            </div>
          ) : (
            pickerFilteredIds.map((item) => {
              const currentCode = selectedApps.find((a) => a.appKey === idPickerApp)?.code || '';
              const isSelected = Boolean(currentCode && item.code === currentCode);

              return (
                <button
                  key={item.id}
                  type='button'
                  disabled={item.isBlocked}
                  onClick={() => {
                    if (!idPickerApp) return;
                    onSelectIdentifierCode(idPickerApp, item.code || item.driverName);
                    onClose();
                  }}
                  className={cn(
                    'flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-start transition-all',
                    item.isBlocked
                      ? 'cursor-not-allowed border-destructive/20 bg-destructive/5 opacity-60'
                      : isSelected
                        ? 'cursor-pointer border-[#e15200] bg-[#e15200]/10 ring-1 ring-[#e15200]/30'
                        : 'cursor-pointer border-border/80 bg-card hover:border-[#e15200]/40 hover:bg-muted/50 active:scale-[0.99]'
                  )}
                >
                  <div className='relative shrink-0'>
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.driverName || item.code}
                        className='size-11 rounded-full border border-border object-cover'
                      />
                    ) : (
                      <div className='flex size-11 items-center justify-center rounded-full border border-border bg-muted'>
                        <img
                          src={PLATFORM_LOGOS[item.appKey]}
                          alt={item.appNameAr}
                          className='size-6 rounded-md object-contain'
                        />
                      </div>
                    )}
                    {item.imageUrl && (
                      <img
                        src={PLATFORM_LOGOS[item.appKey]}
                        alt={item.appNameAr}
                        className='absolute -bottom-0.5 -end-0.5 size-4.5 rounded-sm border border-background bg-white object-contain p-0.5'
                      />
                    )}
                  </div>

                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center gap-1.5'>
                      <p className='truncate text-sm font-bold text-foreground'>
                        {item.driverName || item.code}
                      </p>
                      {item.accountStatus === 'PRIMARY' && (
                        <Badge className='bg-emerald-500/15 px-1.5 py-0 text-[10px] font-bold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'>
                          رئيسي
                        </Badge>
                      )}
                      {item.isBlocked && (
                        <Badge variant='destructive' className='px-1.5 py-0 text-[10px] font-bold'>
                          موقوف
                        </Badge>
                      )}
                    </div>
                    <div className='mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
                      <span
                        className='font-semibold'
                        style={{ color: getPlatformColor(item.appKey) }}
                      >
                        {item.appNameAr}
                      </span>
                      {item.code && (
                        <>
                          <span>·</span>
                          <span className='font-mono font-bold'>{item.code}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <div className='flex size-7 shrink-0 items-center justify-center rounded-full bg-[#e15200] text-white'>
                      <Check className='size-4' />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Manual Identifier Entry Fallback */}
        <div className='flex flex-col gap-2 border-t border-border pt-3'>
          <label className='text-xs font-bold text-muted-foreground'>
            أو أدخل رقم المعرّف يدوياً:
          </label>
          <div className='flex items-center gap-2'>
            <Input
              type='text'
              value={manualCode}
              onChange={(e) => onManualCodeChange(toEnglishDigits(e.target.value))}
              placeholder='مثال: 123456'
              className='h-11 flex-1 rounded-xl font-mono text-base md:text-sm'
            />
            <Button
              type='button'
              onClick={() => {
                if (idPickerApp && manualCode.trim()) {
                  onSelectIdentifierCode(idPickerApp, manualCode.trim());
                  onClose();
                }
              }}
              disabled={!manualCode.trim()}
              className='h-11 rounded-xl px-4 font-bold'
            >
              اعتماد
            </Button>
          </div>
        </div>

        <div className='flex justify-end'>
          <Button
            type='button'
            variant='outline'
            onClick={onClose}
            className='h-10 rounded-xl px-5 font-bold'
          >
            إلغاء
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
