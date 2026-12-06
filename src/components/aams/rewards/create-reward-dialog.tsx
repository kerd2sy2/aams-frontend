'use client';

import React from 'react';
import { Check, Search, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toEnglishDigits } from '@/lib/aams/plate-utils';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/aams';
import { BANKNOTE_DENOMINATIONS } from './reward-meta';

interface CreateRewardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dir: 'rtl' | 'ltr';
  amount: string;
  onAmountChange: (val: string) => void;
  title: string;
  onTitleChange: (val: string) => void;
  note: string;
  onNoteChange: (val: string) => void;
  empSearch: string;
  onEmpSearchChange: (val: string) => void;
  filteredEmployees: Employee[];
  selectedEmpIds: string[];
  onToggleEmployee: (id: string) => void;
  onClearSelection: () => void;
  isPending: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function CreateRewardDialog({
  open,
  onOpenChange,
  dir,
  amount,
  onAmountChange,
  title,
  onTitleChange,
  note,
  onNoteChange,
  empSearch,
  onEmpSearchChange,
  filteredEmployees,
  selectedEmpIds,
  onToggleEmployee,
  onClearSelection,
  isPending,
  onSubmit
}: CreateRewardDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={dir}
        showCloseButton={false}
        className='flex max-h-[90dvh] flex-col gap-4 p-4 sm:max-w-lg sm:p-5'
      >
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-base font-extrabold'>
            <Sparkles className='size-5 text-[#e15200]' />
            <span>إصدار كرت مكافأة (خربشة) لموظفين محددين</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={onSubmit} className='flex flex-col gap-4'>
          <div className='flex flex-col gap-2'>
            <label className='text-xs font-bold text-foreground'>
              اختر فئة المكافأة <span className='text-destructive'>*</span>
            </label>
            <div className='grid grid-cols-3 gap-2'>
              {BANKNOTE_DENOMINATIONS.map((denom) => {
                const selected = Number(toEnglishDigits(amount)) === denom;
                return (
                  <button
                    key={denom}
                    type='button'
                    onClick={() => onAmountChange(String(denom))}
                    className={cn(
                      'relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 p-1.5 transition-all',
                      selected
                        ? 'border-[#e15200] bg-[#e15200]/10 ring-2 ring-[#e15200]/25'
                        : 'border-border/70 bg-muted/20 hover:border-foreground/30'
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/banknote/${denom}.png`}
                      alt={`${denom} ر.س`}
                      className='aspect-[2.22/1] w-full rounded-lg object-cover'
                    />
                    {selected && (
                      <span className='absolute top-1.5 left-1.5 flex size-5 items-center justify-center rounded-full bg-[#e15200] text-white shadow-xs'>
                        <Check className='size-3' />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>عنوان الكرت</label>
              <Input
                type='text'
                value={title}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder='مكافأة خاصة'
                className='h-11 rounded-xl text-base md:text-sm'
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <label className='text-xs font-bold text-foreground'>ملاحظة / سبب (اختياري)</label>
              <Input
                type='text'
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                placeholder='مثال: تميّز في الأداء هذا الأسبوع'
                className='h-11 rounded-xl text-base md:text-sm'
              />
            </div>
          </div>

          <div className='flex flex-col gap-2'>
            <div className='flex items-center justify-between'>
              <label className='text-xs font-bold text-foreground'>
                اختر الموظفين ({selectedEmpIds.length} محدد)
              </label>
              {selectedEmpIds.length > 0 && (
                <button
                  type='button'
                  onClick={onClearSelection}
                  className='cursor-pointer text-xs font-bold text-destructive'
                >
                  مسح التحديد
                </button>
              )}
            </div>

            <div className='relative'>
              <Search className='pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3' />
              <Input
                type='text'
                value={empSearch}
                onChange={(e) => onEmpSearchChange(e.target.value)}
                placeholder='ابحث بالاسم أو رقم المفتاح...'
                className='h-11 rounded-xl ps-9 text-base md:text-sm'
              />
            </div>

            <div className='flex max-h-[30dvh] flex-col gap-1.5 overflow-y-auto overscroll-contain rounded-xl border border-border p-2'>
              {filteredEmployees.map((emp: Employee) => {
                const selected = selectedEmpIds.includes(emp.id);
                return (
                  <button
                    key={emp.id}
                    type='button'
                    onClick={() => onToggleEmployee(emp.id)}
                    className={cn(
                      'flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start transition-colors',
                      selected
                        ? 'border-[#e15200] bg-[#e15200]/10'
                        : 'border-transparent hover:bg-muted/60'
                    )}
                  >
                    <div className='flex min-w-0 items-center gap-2.5'>
                      <Avatar className='size-8 shrink-0'>
                        {emp.personal_image ? (
                          <AvatarImage src={emp.personal_image} alt={emp.name} />
                        ) : null}
                        <AvatarFallback className='text-xs font-bold'>
                          {emp.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className='min-w-0'>
                        <p className='truncate text-xs font-bold text-foreground'>{emp.name}</p>
                        {emp.key_number && (
                          <p className='font-mono text-[10px] text-muted-foreground'>
                            مفتاح {emp.key_number}
                          </p>
                        )}
                      </div>
                    </div>
                    <div
                      className={cn(
                        'flex size-5 shrink-0 items-center justify-center rounded-md border',
                        selected
                          ? 'border-[#e15200] bg-[#e15200] text-white'
                          : 'border-border bg-background'
                      )}
                    >
                      {selected && <Check className='size-3.5' />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className='rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300'>
            ملاحظة: هذه المكافأة مستقلة تماماً ولا تُضاف أو تُخصم من تفاصيل الراتب.
          </div>

          <div className='flex items-center justify-end gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              className='h-11 rounded-xl px-5 font-bold'
            >
              إلغاء
            </Button>
            <LoadingButton
              type='submit'
              loading={isPending}
              loadingLabel='جاري الإصدار...'
              className='h-11 rounded-xl bg-gradient-to-l from-[#e15200] to-[#ff8d4c] px-5 font-extrabold text-white'
            >
              إصدار الكرت ({selectedEmpIds.length})
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
