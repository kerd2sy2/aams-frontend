'use client';

import type React from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { CustodyReceiptImage } from '@/components/aams/custody-receipt-gallery';
import { cn } from '@/lib/utils';
import type { CustodyDay } from '@/types/aams';
import { Camera, Loader2, X } from 'lucide-react';
import { CATEGORIES, money, type CategoryKey } from './custody-constants';

interface CustodyDialogsProps {
  todayStr: string;
  activeDay: CustodyDay | null;
  carriedBalance: number;
  amountRef: React.RefObject<HTMLInputElement | null>;
  receiptInputRef: React.RefObject<HTMLInputElement | null>;
  expenseSheetOpen: boolean;
  onExpenseSheetOpenChange: (open: boolean) => void;
  activeCategory: CategoryKey;
  onActiveCategoryChange: (cat: CategoryKey) => void;
  expAmount: string;
  onExpAmountChange: (v: string) => void;
  expDetail: string;
  onExpDetailChange: (v: string) => void;
  expImageUrl: string;
  onExpImageUrlChange: (v: string) => void;
  uploadingReceipt: boolean;
  onReceiptFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isAddingExpense: boolean;
  onSubmitExpense: (day: CustodyDay) => void;
  openDaySheetOpen: boolean;
  onOpenDaySheetOpenChange: (open: boolean) => void;
  openAmount: string;
  onOpenAmountChange: (v: string) => void;
  isOpeningDay: boolean;
  onSubmitOpenDay: (amount: number) => void;
  extraSheetOpen: boolean;
  onExtraSheetOpenChange: (open: boolean) => void;
  extraAmount: string;
  onExtraAmountChange: (v: string) => void;
  isAddingExtra: boolean;
  onSubmitExtra: (amount: number) => void;
}

export function CustodyDialogs({
  todayStr,
  activeDay,
  carriedBalance,
  amountRef,
  receiptInputRef,
  expenseSheetOpen,
  onExpenseSheetOpenChange,
  activeCategory,
  onActiveCategoryChange,
  expAmount,
  onExpAmountChange,
  expDetail,
  onExpDetailChange,
  expImageUrl,
  onExpImageUrlChange,
  uploadingReceipt,
  onReceiptFileChange,
  isAddingExpense,
  onSubmitExpense,
  openDaySheetOpen,
  onOpenDaySheetOpenChange,
  openAmount,
  onOpenAmountChange,
  isOpeningDay,
  onSubmitOpenDay,
  extraSheetOpen,
  onExtraSheetOpenChange,
  extraAmount,
  onExtraAmountChange,
  isAddingExtra,
  onSubmitExtra
}: CustodyDialogsProps) {
  return (
    <>
      {/* Left-Sliding Sheet: Add Expense (with Receipt Photo Upload) */}
      <Sheet open={expenseSheetOpen} onOpenChange={onExpenseSheetOpenChange}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>إضافة مصروف جديد</SheetTitle>
            <SheetDescription>
              تسجيل مصروف على عهدة {activeDay?.date || todayStr} مع إمكانية إرفاق صورة الإيصال
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-5 overflow-y-auto py-5'>
            <div className='space-y-2'>
              <Label className='text-xs font-bold text-muted-foreground'>التصنيف</Label>
              <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const active = activeCategory === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type='button'
                      onClick={() => onActiveCategoryChange(cat.key)}
                      className={cn(
                        'flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors',
                        active
                          ? 'border-[#212121] bg-[#212121] text-white dark:border-[#f5f5f5] dark:bg-[#f5f5f5] dark:text-[#141416]'
                          : 'border-border bg-muted/30 text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Icon className='size-3.5' />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='exp-amount' className='text-xs font-bold text-muted-foreground'>
                المبلغ (ريال)
              </Label>
              <Input
                ref={amountRef}
                id='exp-amount'
                type='number'
                inputMode='decimal'
                min='0'
                placeholder='مثال: 50'
                value={expAmount}
                onChange={(e) => onExpAmountChange(e.target.value)}
                className='h-11 rounded-xl font-mono text-base font-extrabold md:text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='exp-detail' className='text-xs font-bold text-muted-foreground'>
                التفاصيل / المستلم
              </Label>
              <Input
                id='exp-detail'
                type='text'
                placeholder='اسم المندوب أو وصف المصروف'
                value={expDetail}
                onChange={(e) => onExpDetailChange(e.target.value)}
                className='h-11 rounded-xl text-base md:text-sm'
              />
            </div>

            <div className='space-y-2'>
              <Label className='text-xs font-bold text-muted-foreground'>
                صورة الإيصال (اختياري)
              </Label>
              <input
                ref={receiptInputRef}
                type='file'
                accept='image/*'
                className='hidden'
                onChange={onReceiptFileChange}
              />
              {expImageUrl ? (
                <div className='relative overflow-hidden rounded-2xl border border-border bg-muted/30 p-2'>
                  <CustodyReceiptImage
                    src={expImageUrl}
                    alt='صورة الإيصال'
                    className='h-40 w-full rounded-xl object-contain'
                  />
                  <button
                    type='button'
                    onClick={() => onExpImageUrlChange('')}
                    className='absolute top-3 left-3 flex size-8 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-700'
                  >
                    <X className='size-4' />
                  </button>
                </div>
              ) : (
                <button
                  type='button'
                  disabled={uploadingReceipt}
                  onClick={() => receiptInputRef.current?.click()}
                  className='flex h-24 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border bg-muted/20 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground'
                >
                  {uploadingReceipt ? (
                    <Loader2 className='size-5 animate-spin' />
                  ) : (
                    <Camera className='size-5' />
                  )}
                  <span>{uploadingReceipt ? 'جاري رفع الصورة...' : 'اضغط لرفع صورة الإيصال'}</span>
                </button>
              )}
            </div>
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1 rounded-full'
              onClick={() => onExpenseSheetOpenChange(false)}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              variant='brand'
              className='min-h-11 flex-1 rounded-full font-bold'
              disabled={isAddingExpense || !activeDay}
              onClick={() => {
                const v = Number(expAmount);
                if (!v || v <= 0) {
                  toast.error('يرجى إدخال مبلغ صحيح');
                  amountRef.current?.focus();
                  return;
                }
                if (activeDay) onSubmitExpense(activeDay);
              }}
            >
              {isAddingExpense ? 'جاري الحفظ...' : 'تسجيل المصروف'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Left-Sliding Sheet: Open Today's Custody */}
      <Sheet open={openDaySheetOpen} onOpenChange={onOpenDaySheetOpenChange}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>فتح عهدة اليوم</SheetTitle>
            <SheetDescription>
              {todayStr} — الباقي من أمس ({money(carriedBalance)} ر.س) يُرحَّل تلقائياً
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 py-5'>
            <div className='space-y-1.5'>
              <Label htmlFor='open-amount' className='text-xs font-bold text-muted-foreground'>
                مبلغ اليوم الجديد (ريال)
              </Label>
              <Input
                id='open-amount'
                type='number'
                inputMode='decimal'
                min='0'
                placeholder='مثال: 500'
                value={openAmount}
                onChange={(e) => onOpenAmountChange(e.target.value)}
                className='h-11 rounded-xl font-mono text-base font-extrabold md:text-sm'
              />
            </div>
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1 rounded-full'
              onClick={() => onOpenDaySheetOpenChange(false)}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              variant='brand'
              className='min-h-11 flex-1 rounded-full font-bold'
              disabled={isOpeningDay}
              onClick={() => {
                const v = Number(openAmount);
                if (openAmount.trim() === '' || isNaN(v) || v < 0) {
                  toast.error('يرجى إدخال مبلغ صحيح');
                  return;
                }
                onSubmitOpenDay(v);
              }}
            >
              {isOpeningDay ? 'جاري الفتح...' : 'فتح العهدة'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Left-Sliding Sheet: Add Extra Custody */}
      <Sheet open={extraSheetOpen} onOpenChange={onExtraSheetOpenChange}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>إضافة عهدة إضافية</SheetTitle>
            <SheetDescription>إضافة مبلغ إضافي على عهدة {activeDay?.date}</SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 py-5'>
            <div className='space-y-1.5'>
              <Label htmlFor='extra-amount' className='text-xs font-bold text-muted-foreground'>
                المبلغ الإضافي (ريال)
              </Label>
              <Input
                id='extra-amount'
                type='number'
                inputMode='decimal'
                min='1'
                placeholder='مثال: 300'
                value={extraAmount}
                onChange={(e) => onExtraAmountChange(e.target.value)}
                className='h-11 rounded-xl font-mono text-base font-extrabold md:text-sm'
              />
            </div>
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1 rounded-full'
              onClick={() => onExtraSheetOpenChange(false)}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              variant='brand'
              className='min-h-11 flex-1 rounded-full font-bold'
              disabled={isAddingExtra}
              onClick={() => {
                const v = Number(extraAmount);
                if (!v || v <= 0) {
                  toast.error('يرجى إدخال مبلغ صحيح');
                  return;
                }
                onSubmitExtra(v);
              }}
            >
              {isAddingExtra ? 'جاري الإضافة...' : 'إضافة المبلغ'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
