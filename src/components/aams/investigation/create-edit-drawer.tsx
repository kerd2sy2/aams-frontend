'use client';

import { Image as ImageIcon } from 'lucide-react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter
} from '@/components/ui/sheet';
import { DrawerEmployeeSelector } from './drawer-employee-selector';
import type { InvestigationState } from './use-investigation-state';

export function CreateEditDrawer({
  state,
  dir
}: {
  state: InvestigationState;
  dir: 'rtl' | 'ltr';
}) {
  return (
    <Sheet open={state.isDrawerOpen} onOpenChange={state.setIsDrawerOpen}>
      <SheetContent className='w-full sm:max-w-xl md:max-w-2xl flex flex-col p-0 overflow-hidden'>
        <SheetHeader className='p-5 pb-4 border-b bg-muted/30'>
          <div className='flex items-center gap-3'>
            <div className='size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0'>
              <Icons.fileText className='size-5' />
            </div>
            <div className='text-start min-w-0 flex-1'>
              <SheetTitle className='text-base font-bold truncate'>
                {state.editingId ? `تعديل ${state.typeLabel}` : `إضافة ${state.typeLabel} جديد`}
              </SheetTitle>
              <SheetDescription className='text-xs truncate'>
                {state.editingId
                  ? 'تعديل وحفظ بيانات التقرير مباشرة في السجل'
                  : 'املأ الحقول التالية لإنشاء التقرير وحفظه'}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className='flex-1 overflow-y-auto p-5 space-y-5' dir={dir}>
          <DrawerEmployeeSelector state={state} />

          {(state.selectedType === 'supervisor_report' || state.selectedType === 'absence') && (
            <div className='space-y-2'>
              <Label className='text-xs font-bold text-foreground'>
                {state.selectedType === 'absence' ? 'تفاصيل وإثبات الغياب:' : 'نص تقرير المشرف:'}
              </Label>
              <Textarea
                value={state.reportText}
                onChange={(e) => state.setReportText(e.target.value)}
                rows={6}
                placeholder={
                  state.selectedType === 'absence'
                    ? 'اكتب تفاصيل وإثبات الغياب...'
                    : 'اكتب نص التقرير والملاحظات هنا...'
                }
                className='text-xs leading-relaxed'
              />
            </div>
          )}

          {state.selectedType === 'absence' && (
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1'>
                <Label className='text-xs font-bold text-foreground'>من تاريخ:</Label>
                <Input
                  type='date'
                  value={state.startDate}
                  onChange={(e) => state.setStartDate(e.target.value)}
                  className='text-xs'
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-xs font-bold text-foreground'>إلى تاريخ:</Label>
                <Input
                  type='date'
                  value={state.endDate}
                  onChange={(e) => state.setEndDate(e.target.value)}
                  className='text-xs'
                />
              </div>
            </div>
          )}

          {(state.selectedType === 'advance' || state.selectedType === 'internet_advance') && (
            <div className='space-y-3'>
              <div className='space-y-1'>
                <Label className='text-xs font-bold text-foreground'>مبلغ السلفة (ريال):</Label>
                <Input
                  type='number'
                  value={state.amount}
                  onChange={(e) => state.setAmount(e.target.value)}
                  placeholder='مثال: 500'
                  className='text-xs font-mono font-bold'
                />
              </div>
              {state.selectedType === 'internet_advance' && (
                <div className='space-y-1'>
                  <Label className='text-xs font-bold text-foreground'>
                    شهر الاستقطاع (YYYY-MM):
                  </Label>
                  <Input
                    type='month'
                    value={state.deductionMonth}
                    onChange={(e) => state.setDeductionMonth(e.target.value)}
                    className='text-xs'
                  />
                </div>
              )}
              <div className='space-y-1'>
                <Label className='text-xs font-bold text-foreground'>سبب السلفة / ملاحظات:</Label>
                <Textarea
                  value={state.notes}
                  onChange={(e) => state.setNotes(e.target.value)}
                  rows={3}
                  placeholder='اكتب سبب السلفة...'
                  className='text-xs'
                />
              </div>
            </div>
          )}

          {state.selectedType === 'investigation' && (
            <div className='space-y-3'>
              <div className='flex items-center justify-between'>
                <Label className='text-xs font-bold text-foreground'>أسئلة وأجوبة التحقيق:</Label>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={state.addQA}
                  className='text-xs h-7 gap-1'
                >
                  <Icons.plus className='size-3' /> إضافة سؤال
                </Button>
              </div>
              <div className='space-y-2 max-h-56 overflow-y-auto pe-1'>
                {state.questions.map((q, i) => (
                  <div key={i} className='p-2.5 rounded-lg border bg-muted/20 space-y-1.5'>
                    <div className='flex items-center justify-between'>
                      <span className='text-[11px] font-bold text-muted-foreground'>
                        سؤال #{i + 1}
                      </span>
                      {state.questions.length > 1 && (
                        <button
                          type='button'
                          onClick={() => state.removeQA(i)}
                          className='text-destructive text-xs hover:underline cursor-pointer'
                        >
                          حذف
                        </button>
                      )}
                    </div>
                    <Input
                      value={q}
                      onChange={(e) => state.updateQ(i, e.target.value)}
                      placeholder='نص السؤال...'
                      className='text-xs'
                    />
                    <Input
                      value={state.answers[i] || ''}
                      onChange={(e) => state.updateA(i, e.target.value)}
                      placeholder='إجابة الموظف...'
                      className='text-xs bg-background'
                    />
                  </div>
                ))}
              </div>

              <div className='pt-2 border-t'>
                <Label className='text-xs font-bold text-foreground block mb-2'>
                  إقرار الإدانة:
                </Label>
                <div className='grid grid-cols-2 gap-2'>
                  <Button
                    type='button'
                    variant={state.isGuilty === true ? 'default' : 'outline'}
                    onClick={() => state.setIsGuilty(true)}
                    className='h-8 text-xs font-bold'
                  >
                    مدان
                  </Button>
                  <Button
                    type='button'
                    variant={state.isGuilty === false ? 'default' : 'outline'}
                    onClick={() => state.setIsGuilty(false)}
                    className='h-8 text-xs font-bold'
                  >
                    غير مدان
                  </Button>
                </div>
              </div>
            </div>
          )}

          {state.selectedType === 'custody' && (
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label className='text-xs font-bold text-foreground'>العهد المستلمة:</Label>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={state.addItem}
                  className='text-xs h-7 gap-1'
                >
                  <Icons.plus className='size-3' /> إضافة بند
                </Button>
              </div>
              <div className='space-y-1.5 max-h-56 overflow-y-auto pe-1'>
                {state.items.map((item, i) => (
                  <div key={i} className='flex items-center gap-1.5'>
                    <Input
                      value={item}
                      onChange={(e) => state.updateItem(i, e.target.value)}
                      placeholder={`العهدة #${i + 1}`}
                      className='text-xs'
                    />
                    {state.items.length > 1 && (
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        onClick={() => state.removeItem(i)}
                        className='h-8 w-8 p-0 text-destructive shrink-0'
                      >
                        <Icons.trash className='size-3.5' />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className='space-y-2 pt-2 border-t'>
            <div className='flex items-center justify-between'>
              <Label className='text-xs font-bold text-foreground flex items-center gap-1.5'>
                <ImageIcon className='size-3.5 text-primary' />
                مرفقات الصور ({state.images.length})
              </Label>
              <label className='cursor-pointer inline-flex items-center gap-1 text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-1 rounded-lg transition-colors'>
                <Icons.plus className='size-3.5' />
                إرفاق صور
                <input
                  type='file'
                  accept='image/*'
                  multiple
                  className='hidden'
                  onChange={state.handleImageUpload}
                />
              </label>
            </div>

            {state.images.length > 0 && (
              <div className='grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1'>
                {state.images.map((img, i) => (
                  <div
                    key={i}
                    className='relative group aspect-square rounded-lg overflow-hidden border'
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt={`مرفق ${i + 1}`} className='size-full object-cover' />
                    <button
                      type='button'
                      onClick={() => state.removeImage(i)}
                      className='absolute top-1 right-1 size-5 bg-rose-600 text-white rounded-full flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity'
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {state.selectedType !== 'advance' &&
            state.selectedType !== 'internet_advance' &&
            state.selectedType !== 'supervisor_report' && (
              <div className='space-y-1 pt-2 border-t'>
                <Label className='text-xs font-bold text-foreground'>ملاحظات إضافية:</Label>
                <Textarea
                  value={state.notes}
                  onChange={(e) => state.setNotes(e.target.value)}
                  rows={2}
                  placeholder='أي ملاحظات إضافية...'
                  className='text-xs'
                />
              </div>
            )}
        </div>

        <SheetFooter className='gap-2 sm:gap-0 pt-6 mt-auto flex flex-col'>
          <Button
            type='button'
            variant='outline'
            onClick={() => state.setIsDrawerOpen(false)}
            disabled={state.saving}
            className='w-full cursor-pointer'
          >
            إلغاء
          </Button>
          <Button
            type='button'
            onClick={state.handleSubmit}
            disabled={!state.canSave || state.saving}
            className='w-full bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 font-bold cursor-pointer'
          >
            {state.saving
              ? 'جاري الحفظ...'
              : state.editingId
                ? 'تعديل التقرير'
                : state.isBulkMode && state.selectedEmployees.length > 1
                  ? `حفظ ${state.typeLabel} (${state.selectedEmployees.length} موظفين)`
                  : `حفظ ${state.typeLabel}`}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
