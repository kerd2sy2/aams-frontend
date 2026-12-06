'use client';

import type { InvestigationResponse } from '@/types/aams';
import { cn } from '@/lib/utils';
import { formatDate, renderBoldText } from './public-doc-utils';

interface PublicDocBodyProps {
  doc: InvestigationResponse;
  isInv: boolean;
  isReport: boolean;
  isAdvance: boolean;
  isAbsence: boolean;
  isCustody: boolean;
  isGroupReport: boolean;
}

export function PublicDocBody({
  doc: t,
  isInv,
  isReport,
  isAdvance,
  isAbsence,
  isCustody,
  isGroupReport
}: PublicDocBodyProps) {
  return (
    <>
      {/* Advance Amount */}
      {isAdvance && t.amount != null && (
        <div className='px-8 sm:px-12'>
          <div className='mt-1 p-3 bg-green-50/70 border border-green-200/80 rounded-xl flex items-center justify-between text-sm'>
            <span className='text-xs text-green-800 font-bold'>مبلغ السلفة المطلوب:</span>
            <strong className='font-black text-green-950 font-mono text-base'>
              {t.amount.toLocaleString()} ريال
            </strong>
          </div>
        </div>
      )}

      {/* Absence Dates */}
      {isAbsence && (
        <div className='px-8 sm:px-12'>
          <div className='mt-1 p-3 bg-rose-50/70 border border-rose-200/80 rounded-xl flex items-center justify-between text-xs'>
            <span className='text-rose-800 font-bold'>فترة الغياب المسجلة:</span>
            <span className='font-bold font-mono text-rose-950'>
              من {formatDate(t.start_date)} إلى {formatDate(t.end_date)}
            </span>
          </div>
        </div>
      )}

      {/* Investigation Q&A */}
      {isInv && t.questions && t.questions.length > 0 && (
        <div className='px-8 py-2.5 sm:px-12'>
          <h3 className='mb-2 flex items-center gap-2 text-xs font-black text-slate-900'>
            <span className='inline-block h-3.5 w-1 rounded-full bg-blue-600'></span>
            أسئلة وأجوبة التحقيق
          </h3>
          <div className='overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40'>
            {t.questions.map((q, i) => (
              <div key={i} className={i > 0 ? 'border-t border-slate-200' : ''}>
                <div className='flex'>
                  <div className='flex w-9 shrink-0 items-center justify-center border-l border-slate-200 bg-slate-100 text-xs font-bold text-slate-600 font-mono'>
                    {i + 1}
                  </div>
                  <div className='flex-1 p-3'>
                    <p className='mb-1 text-xs font-bold text-slate-900'>س: {q}</p>
                    <p className='border-r-2 border-blue-500 pr-2.5 text-xs text-slate-700 leading-relaxed'>
                      ج: {t.answers?.[i] || '—'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Investigation Result */}
      {isInv && (
        <div className='px-8 py-2.5 sm:px-12'>
          <h3 className='mb-2 flex items-center gap-2 text-xs font-black text-slate-900'>
            <span className='inline-block h-3.5 w-1 rounded-full bg-blue-600'></span>
            نتيجة التحقيق
          </h3>
          <div className='rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-center'>
            <p className='mb-0.5 text-xs text-slate-500 font-medium'>إقرار الإدانة من الموظف:</p>
            <p className='text-lg font-black text-slate-950'>
              {t.is_guilty ? 'نعم - إقرار بالإدانة' : 'لا - إنكار الإدانة'}
            </p>
          </div>
        </div>
      )}

      {/* Report Text (Supervisor Report / Absence) */}
      {isReport && t.report_text ? (
        <div className='px-10 my-6 text-right' dir='rtl'>
          <h2 className='text-base sm:text-lg font-black text-slate-950 mb-3'>
            موضوع ونص التقرير :
          </h2>
          <div className='whitespace-pre-wrap font-medium leading-[2.2] text-slate-950 text-base sm:text-lg text-right'>
            {renderBoldText(t.report_text)}
          </div>
        </div>
      ) : isAbsence && t.report_text ? (
        <div className='px-8 py-3 sm:px-12'>
          <div className='text-sm sm:text-base font-bold text-slate-950 mb-2'>
            تفاصيل وإثبات الغياب:
          </div>
          <div className='whitespace-pre-wrap font-normal leading-relaxed text-slate-900 text-sm sm:text-base'>
            {renderBoldText(t.report_text)}
          </div>
        </div>
      ) : null}

      {/* Custody Items */}
      {isCustody && t.items && t.items.length > 0 && (
        <div className='px-8 py-3 sm:px-12'>
          <h3 className='mb-2 flex items-center gap-2 text-xs font-black text-slate-900'>
            <span className='inline-block h-3.5 w-1 rounded-full bg-blue-600'></span>
            العهد المستلمة
          </h3>
          <div className='overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40'>
            {t.items.map((item, i) => (
              <div
                key={i}
                className={cn('p-2.5 text-xs text-slate-800', i > 0 && 'border-t border-slate-200')}
              >
                <span className='ml-2 font-bold text-blue-600 font-mono'>{i + 1}.</span>
                {item}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notes if any */}
      {t.notes && !isGroupReport && !isReport && (
        <div className='px-8 py-2 sm:px-12'>
          <div className='text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200'>
            <strong className='font-bold text-slate-800 block mb-1'>ملاحظات إضافية:</strong>
            {t.notes}
          </div>
        </div>
      )}
    </>
  );
}
