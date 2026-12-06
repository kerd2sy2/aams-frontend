'use client';

import { Image as ImageIcon, Loader2 } from 'lucide-react';
import type { InvestigationResponse } from '@/types/aams';
import { Icons } from '@/components/icons';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import type { InvestigationState } from './use-investigation-state';

export function LiveEditPanel({
  state,
  t
}: {
  state: InvestigationState;
  t: InvestigationResponse;
}) {
  const isInv = t.type === 'investigation';
  const isReport = t.type === 'supervisor_report';
  const isAdvance = t.type === 'advance' || t.type === 'internet_advance';
  const isInternetAdvance = t.type === 'internet_advance';
  const isAbsence = t.type === 'absence';
  const isCustody = t.type === 'custody';

  return (
    <div className='no-print lg:col-span-4 space-y-4 lg:sticky lg:top-6'>
      <Card className='border-blue-200/80 bg-white dark:bg-slate-900 shadow-sm'>
        <CardHeader className='pb-3'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <div className='size-8 rounded-lg bg-blue-100 dark:bg-blue-950/40 text-blue-700 flex items-center justify-center'>
                <Icons.edit className='size-4' />
              </div>
              <div>
                <CardTitle className='text-sm font-black text-slate-900 dark:text-white'>
                  تعديل التقرير
                </CardTitle>
                <CardDescription className='text-[11px] text-muted-foreground'>
                  يظهر التعديل لحظياً في المعاينة
                </CardDescription>
              </div>
            </div>
            <Badge
              variant='outline'
              className='text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200'
            >
              مباشر ⚡
            </Badge>
          </div>
        </CardHeader>
        <CardContent className='space-y-4 text-xs' dir='rtl'>
          <div className='space-y-3 border-b border-slate-200 dark:border-slate-800 pb-3'>
            <div className='space-y-1'>
              <Label className='text-xs font-bold text-slate-800 dark:text-slate-200'>
                اسم الموظف:
              </Label>
              <Input
                value={state.employeeName}
                onChange={(e) => state.setEmployeeName(e.target.value)}
                placeholder='أدخل اسم الموظف'
                className='text-xs sm:text-sm font-bold bg-slate-50 dark:bg-slate-950 border-slate-300'
              />
            </div>
            <div className='space-y-1'>
              <Label className='text-xs font-bold text-slate-800 dark:text-slate-200'>
                رقم الهوية:
              </Label>
              <Input
                value={state.nationalId}
                onChange={(e) => state.setNationalId(e.target.value)}
                placeholder='أدخل رقم الهوية'
                className='text-xs sm:text-sm font-mono font-bold bg-slate-50 dark:bg-slate-950 border-slate-300'
              />
            </div>
          </div>

          {(isReport || isAbsence) && (
            <div className='space-y-2'>
              <Label className='text-xs font-bold text-slate-800 dark:text-slate-200'>
                {isAbsence ? 'تفاصيل وإثبات الغياب:' : 'نص تقرير المشرف:'}
              </Label>
              <Textarea
                value={state.reportText}
                onChange={(e) => state.setReportText(e.target.value)}
                rows={10}
                className='text-xs sm:text-sm leading-relaxed min-h-[200px] resize-y bg-slate-50 dark:bg-slate-950 border-slate-300'
                placeholder='اكتب تفاصيل التقرير هنا...'
              />
            </div>
          )}

          {isAbsence && (
            <div className='grid grid-cols-2 gap-2 pt-1'>
              <div className='space-y-1'>
                <Label className='text-[11px] font-bold text-slate-700'>من تاريخ:</Label>
                <Input
                  type='date'
                  value={state.startDate}
                  onChange={(e) => state.setStartDate(e.target.value)}
                  className='text-xs'
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-[11px] font-bold text-slate-700'>إلى تاريخ:</Label>
                <Input
                  type='date'
                  value={state.endDate}
                  onChange={(e) => state.setEndDate(e.target.value)}
                  className='text-xs'
                />
              </div>
            </div>
          )}

          {(isAdvance || isInternetAdvance) && (
            <div className='space-y-3'>
              <div className='space-y-1'>
                <Label className='text-xs font-bold text-slate-800'>مبلغ السلفة (ريال):</Label>
                <Input
                  type='number'
                  value={state.amount}
                  onChange={(e) => state.setAmount(e.target.value)}
                  className='font-mono font-bold text-sm'
                  placeholder='المبلغ المطلوب'
                />
              </div>
              <div className='space-y-1'>
                <Label className='text-xs font-bold text-slate-800'>ملاحظات / سبب السلفة:</Label>
                <Textarea
                  value={state.notes}
                  onChange={(e) => state.setNotes(e.target.value)}
                  rows={4}
                  className='text-xs'
                  placeholder='اكتب سبب السلفة...'
                />
              </div>
            </div>
          )}

          {isInv && (
            <div className='space-y-3'>
              <div className='flex items-center justify-between'>
                <Label className='text-xs font-bold text-slate-800'>أسئلة وأجوبة التحقيق:</Label>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={state.addQA}
                  className='text-xs text-blue-600 h-7 px-2'
                >
                  <Icons.plus className='size-3.5 mr-1' /> إضافة سؤال
                </Button>
              </div>
              <div className='space-y-2 max-h-[280px] overflow-y-auto pr-1'>
                {state.questions.map((q, i) => (
                  <div
                    key={i}
                    className='p-2.5 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 space-y-1.5'
                  >
                    <div className='flex items-center justify-between'>
                      <span className='text-[11px] font-bold text-slate-600'>سؤال #{i + 1}</span>
                      {state.questions.length > 1 && (
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          onClick={() => state.removeQA(i)}
                          className='h-5 w-5 p-0 text-red-500'
                        >
                          <Icons.trash className='size-3' />
                        </Button>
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
                      className='text-xs bg-white dark:bg-slate-900'
                    />
                  </div>
                ))}
              </div>

              <div className='pt-2 border-t'>
                <Label className='text-xs font-bold text-slate-800 block mb-2'>إقرار الإدانة:</Label>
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

          {isCustody && (
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <Label className='text-xs font-bold text-slate-800'>العهد المستلمة:</Label>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={state.addItem}
                  className='text-xs text-blue-600 h-7 px-2'
                >
                  <Icons.plus className='size-3.5 mr-1' /> إضافة بند
                </Button>
              </div>
              <div className='space-y-1.5 max-h-[250px] overflow-y-auto pr-1'>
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
                        className='h-8 w-8 p-0 text-red-500 shrink-0'
                      >
                        <Icons.trash className='size-3.5' />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className='space-y-2 pt-3 border-t border-slate-200'>
            <div className='flex items-center justify-between'>
              <Label className='text-xs font-bold text-slate-800 flex items-center gap-1.5'>
                <ImageIcon className='size-3.5 text-blue-600' />
                مرفقات الصور ({state.images.length})
              </Label>
              <label className='cursor-pointer inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded-lg transition-colors shadow-2xs'>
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

            {state.images.length > 0 ? (
              <div className='grid grid-cols-3 gap-2 mt-2'>
                {state.images.map((img, idx) => (
                  <div
                    key={idx}
                    className='relative group aspect-square rounded-lg border border-slate-200 overflow-hidden bg-slate-100 shadow-2xs'
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={`مرفق ${idx + 1}`}
                      className='w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity'
                      onClick={() => state.setViewingImage(img)}
                    />
                    <button
                      type='button'
                      onClick={() => state.removeImage(idx)}
                      className='absolute top-1 right-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full p-1 shadow-md transition-transform hover:scale-110'
                      title='حذف الصورة'
                    >
                      <Icons.trash className='size-3' />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className='text-[11px] text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg p-2.5 text-center'>
                لا توجد صور مرفقة حالياً. اضغط &quot;إرفاق صور&quot; لإضافة مستندات أو صور للتقرير.
              </p>
            )}
          </div>

          <Button
            type='button'
            onClick={state.handleSubmit}
            disabled={state.saving}
            className='w-full font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md gap-2 mt-4'
          >
            {state.saving ? (
              <Loader2 className='size-4 animate-spin' />
            ) : (
              <Icons.save className='size-4' />
            )}
            حفظ التعديل
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
