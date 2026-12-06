'use client';

import { Users, User, CreditCard, Calendar } from 'lucide-react';
import type { InvestigationResponse } from '@/types/aams';
import { cn } from '@/lib/utils';
import {
  TEMPLATE_LABELS,
  formatDate,
  formatReportDate,
  parseDocEmployees,
  renderBoldText,
  getDocumentUrl
} from './investigation-helpers';
import {
  DocHeader,
  DocSignatures,
  DocPhotoAttachments,
  DocFooter,
  AdvanceTemplate,
  InternetAdvanceTemplate
} from './doc-parts';
import type { InvestigationState } from './use-investigation-state';

export function DocumentPreviewSheet({
  state,
  t,
  brandLogo
}: {
  state: InvestigationState;
  t: InvestigationResponse;
  brandLogo: string;
}) {
  const isInv = t.type === 'investigation';
  const isReport = t.type === 'supervisor_report';
  const isAdvance = t.type === 'advance' || t.type === 'internet_advance';
  const isAdvanceOnly = t.type === 'advance';
  const isInternetAdvance = t.type === 'internet_advance';
  const isAbsence = t.type === 'absence';
  const isCustody = t.type === 'custody';

  const docEmps = parseDocEmployees(t);
  const currentEmpName =
    state.employeeName || state.selectedEmployee?.name || t.employee_name || '—';
  const currentNatId =
    state.nationalId || state.selectedEmployee?.national_id || t.national_id || '—';

  const advStatus = (t.status || 'pending').toLowerCase();
  const advLabel =
    advStatus === 'disbursed'
      ? 'تم الصرف'
      : advStatus === 'approved'
        ? 'موافق عليه'
        : advStatus === 'rejected'
          ? 'مرفوض'
          : 'قيد الانتظار';
  const advByName =
    advStatus === 'disbursed'
      ? (t as any).disbursed_by_name || t.approved_by_name
      : advStatus === 'approved'
        ? t.approved_by_name
        : advStatus === 'rejected'
          ? t.rejected_by_name
          : '';
  const advByUsername =
    advStatus === 'disbursed' || advStatus === 'approved'
      ? t.approved_by_username
      : advStatus === 'rejected'
        ? t.rejected_by_username
        : '';

  return (
    <div className='lg:col-span-8 w-full overflow-x-auto'>
      <div
        id='printable-doc'
        className='relative bg-white text-slate-950 shadow-xl overflow-hidden rounded-xl border border-slate-200 min-h-[250mm] max-w-[210mm] mx-auto flex flex-col justify-between'
        dir='rtl'
      >
        <div
          className='absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden select-none'
          aria-hidden='true'
        >
          <div className='flex flex-col items-center justify-center opacity-[0.08]'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brandLogo} alt='' className='w-32 h-32 object-contain' />
            <span className='text-6xl sm:text-7xl font-black tracking-[0.16em] text-slate-950 font-sans leading-none mt-3 pl-[0.16em] block'>
              AAMS
            </span>
            <span className='text-2xl sm:text-3xl font-black tracking-[0.38em] text-slate-700 font-sans leading-none mt-2 pl-[0.38em] uppercase block'>
              LOGISTICS
            </span>
          </div>
        </div>

        <div className='relative z-10 flex-1 flex flex-col justify-between'>
          <div className='flex-1 flex flex-col justify-start'>
            <DocHeader
              brandLogo={brandLogo}
              qrUrl={getDocumentUrl(t.type, t.id)}
              docType={t.type}
            />

            <div className='text-center my-3'>
              <h1
                className={cn(
                  'text-xl sm:text-2xl font-black tracking-wide text-slate-950 inline-block border-b-2 border-[#f97316] pb-1',
                  isReport ? 'px-10' : 'px-8'
                )}
              >
                {isReport ? 'تقرير مشرف' : TEMPLATE_LABELS[t.type] || 'محضر'}
              </h1>
            </div>

            {isReport ? (
              <div className='px-10 my-4 text-right' dir='rtl'>
                {docEmps.length > 1 ? (
                  <div className='border-y border-slate-200/80 py-3 space-y-3'>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2'>
                        <div className='size-8 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                          <Users className='size-4' />
                        </div>
                        <span className='font-black text-slate-950 text-base'>
                          الموظفون المشمولون بالتقرير ({docEmps.length})
                        </span>
                      </div>
                      <div className='flex items-center gap-2'>
                        <div className='size-7 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                          <Calendar className='size-3.5' />
                        </div>
                        <span className='font-bold font-mono text-slate-900 text-sm sm:text-base'>
                          {formatReportDate(t.created_at)}
                        </span>
                      </div>
                    </div>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1'>
                      {docEmps.map((emp, idx) => (
                        <div
                          key={idx}
                          className='flex items-center justify-between py-1.5 px-3 rounded-lg border border-slate-200/60 text-xs sm:text-sm font-bold'
                        >
                          <div className='flex items-center gap-2'>
                            <User className='size-3.5 text-[#f97316]' />
                            <span className='text-slate-950'>{emp.name}</span>
                          </div>
                          <div className='flex items-center gap-1.5 font-mono text-slate-600'>
                            <CreditCard className='size-3 text-slate-400' />
                            <span>{emp.national_id}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className='flex flex-wrap items-center justify-between border-y border-slate-200/80 py-3 gap-4'>
                    <div className='flex items-center gap-2.5'>
                      <div className='size-8 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                        <User className='size-4' />
                      </div>
                      <span className='font-black text-slate-950 text-base'>{currentEmpName}</span>
                    </div>
                    <div className='flex items-center gap-2.5'>
                      <div className='size-8 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                        <CreditCard className='size-4' />
                      </div>
                      <span className='font-bold font-mono text-slate-900 text-base tracking-wider'>
                        {currentNatId}
                      </span>
                    </div>
                    <div className='flex items-center gap-2.5'>
                      <div className='size-8 rounded-full bg-orange-500/10 text-[#f97316] flex items-center justify-center shrink-0'>
                        <Calendar className='size-4' />
                      </div>
                      <span className='font-bold font-mono text-slate-900 text-base'>
                        {formatReportDate(t.created_at)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : docEmps.length > 1 ? (
              <div className='px-8 py-3 sm:px-12'>
                <div className='flex items-center justify-between mb-2'>
                  <div className='flex items-center gap-2'>
                    <span className='inline-block size-2.5 rounded-full bg-[#f97316]'></span>
                    <h3 className='text-xs sm:text-sm font-black text-slate-950'>
                      الموظفون المشمولون بالتقرير المجمع ({docEmps.length} موظفين):
                    </h3>
                  </div>
                  <span className='text-xs font-bold text-slate-500 font-mono'>
                    تاريخ الإنشاء: {formatDate(t.created_at)}
                  </span>
                </div>
                <div className='overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 shadow-2xs'>
                  <table className='w-full text-xs text-right border-collapse' dir='rtl'>
                    <thead>
                      <tr className='bg-slate-100/90 border-b border-slate-200 text-slate-700 font-black'>
                        <th className='p-2.5 w-12 text-center'>#</th>
                        <th className='p-2.5'>اسم الموظف / المندوب</th>
                        <th className='p-2.5 font-mono'>رقم الهوية الوطنية / الإقامة</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-slate-200/70'>
                      {docEmps.map((emp, idx) => (
                        <tr key={idx} className='hover:bg-slate-100/50 transition-colors'>
                          <td className='p-2.5 text-center font-bold text-slate-500 font-mono'>
                            {idx + 1}
                          </td>
                          <td className='p-2.5 font-black text-slate-900'>{emp.name}</td>
                          <td className='p-2.5 font-mono font-bold text-slate-700'>
                            {emp.national_id}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className='px-8 py-3 sm:px-12'>
                <div className='flex items-center justify-between gap-6' dir='rtl'>
                  <div className='space-y-1.5 text-sm'>
                    <div className='flex items-center gap-2'>
                      <span className='text-xs text-slate-500 font-medium min-w-[75px]'>
                        اسم الموظف:
                      </span>
                      <span className='font-bold text-slate-950'>{currentEmpName}</span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <span className='text-xs text-slate-500 font-medium min-w-[75px]'>
                        رقم الهوية:
                      </span>
                      <span className='font-mono font-bold text-slate-950 tracking-wider'>
                        {currentNatId}
                      </span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <span className='text-xs text-slate-500 font-medium min-w-[75px]'>
                        تاريخ الإنشاء:
                      </span>
                      <span className='font-mono font-bold text-slate-900'>
                        {formatDate(t.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isAdvance && (state.amount || t.amount != null) && (
              <div className='px-8 sm:px-12'>
                <div className='mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-sm'>
                  <span className='text-xs text-slate-500'>مبلغ السلفة المطلوب:</span>
                  <strong className='font-black text-slate-950 font-mono'>
                    {(state.amount ? parseFloat(state.amount) : t.amount || 0).toLocaleString()}{' '}
                    ريال
                  </strong>
                </div>
              </div>
            )}

            {isAbsence && (
              <div className='px-8 sm:px-12'>
                <div className='mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-xs'>
                  <span className='text-slate-500'>فترة الغياب المسجلة:</span>
                  <span className='font-bold font-mono text-slate-900'>
                    من {state.startDate || formatDate(t.start_date)} إلى{' '}
                    {state.endDate || formatDate(t.end_date)}
                  </span>
                </div>
              </div>
            )}

            {isAdvance && (
              <div className='px-8 py-2.5 sm:px-12'>
                <h3 className='mb-2 flex items-center gap-2 text-xs font-black text-slate-900'>
                  <span className='inline-block h-3.5 w-1 rounded-full bg-blue-600'></span>
                  حالة السلفة
                </h3>
                <div className='rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs space-y-1'>
                  <p className='font-bold text-slate-900'>
                    الحالة:{' '}
                    <span
                      className={
                        advStatus === 'disbursed'
                          ? 'text-sky-700 font-black'
                          : advStatus === 'approved'
                            ? 'text-emerald-700 font-black'
                            : advStatus === 'rejected'
                              ? 'text-rose-700 font-black'
                              : 'text-amber-700 font-black'
                      }
                    >
                      {advLabel}
                    </span>
                  </p>
                  {advByName && (
                    <p className='text-slate-600'>
                      بواسطة: {advByName}
                      {advByUsername ? ` (@${advByUsername})` : ''}
                    </p>
                  )}
                </div>
              </div>
            )}

            {isInv && (state.questions.some((q) => q.trim()) || t.questions.length > 0) && (
              <div className='px-8 py-2.5 sm:px-12'>
                <h3 className='mb-2 flex items-center gap-2 text-xs font-black text-slate-900'>
                  <span className='inline-block h-3.5 w-1 rounded-full bg-blue-600'></span>
                  أسئلة وأجوبة التحقيق
                </h3>
                <div className='overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40'>
                  {(state.questions.some((q) => q.trim()) ? state.questions : t.questions).map(
                    (q, i) => (
                      <div key={i} className={i > 0 ? 'border-t border-slate-200' : ''}>
                        <div className='flex'>
                          <div className='flex w-9 shrink-0 items-center justify-center border-l border-slate-200 bg-slate-100 text-xs font-bold text-slate-600 font-mono'>
                            {i + 1}
                          </div>
                          <div className='flex-1 p-3'>
                            <p className='mb-1 text-xs font-bold text-slate-900'>س: {q}</p>
                            <p className='border-r-2 border-blue-500 pr-2.5 text-xs text-slate-700 leading-relaxed'>
                              ج:{' '}
                              {(state.answers[i] !== undefined ? state.answers[i] : t.answers[i]) ||
                                '—'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {isInv && (
              <div className='px-8 py-2.5 sm:px-12'>
                <h3 className='mb-2 flex items-center gap-2 text-xs font-black text-slate-900'>
                  <span className='inline-block h-3.5 w-1 rounded-full bg-blue-600'></span>
                  نتيجة التحقيق
                </h3>
                <div className='rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-center'>
                  <p className='mb-0.5 text-xs text-slate-500 font-medium'>
                    إقرار الإدانة من الموظف:
                  </p>
                  <p className='text-lg font-black text-slate-950'>
                    {(state.isGuilty !== null ? state.isGuilty : t.is_guilty)
                      ? 'نعم - إقرار بالإدانة'
                      : 'لا - إنكار الإدانة'}
                  </p>
                </div>
              </div>
            )}

            {isReport && (state.reportText || t.report_text) ? (
              <div className='px-10 my-6 text-right' dir='rtl'>
                <h2 className='text-base sm:text-lg font-black text-slate-950 mb-3'>
                  موضوع ونص التقرير :
                </h2>
                <div className='whitespace-pre-wrap font-medium leading-[2.2] text-slate-950 text-base sm:text-lg text-right'>
                  {renderBoldText(state.reportText || t.report_text)}
                </div>
              </div>
            ) : isAbsence && (state.reportText || t.report_text) ? (
              <div className='px-8 py-3 sm:px-12'>
                <div className='text-sm sm:text-base font-bold text-slate-950 mb-2'>
                  تفاصيل وإثبات الغياب:
                </div>
                <div className='whitespace-pre-wrap font-normal leading-relaxed text-slate-900 text-sm sm:text-base'>
                  {renderBoldText(state.reportText || t.report_text)}
                </div>
              </div>
            ) : null}

            {isAdvanceOnly && (state.amount || t.amount != null) && (
              <AdvanceTemplate
                amount={state.amount ? parseFloat(state.amount) : t.amount || 0}
                employeeName={currentEmpName}
              />
            )}
            {isInternetAdvance && (state.amount || t.amount != null) && (
              <InternetAdvanceTemplate
                amount={state.amount ? parseFloat(state.amount) : t.amount || 0}
                deductionMonth={state.deductionMonth || t.deduction_month}
                employeeName={currentEmpName}
              />
            )}
            {isInternetAdvance && (state.notes || t.notes) && (
              <div className='px-10 py-3 sm:px-14'>
                <h3 className='mb-3 flex items-center gap-2 text-sm font-black text-blue-900'>
                  <span className='inline-block h-4 w-1 rounded-full bg-blue-600'></span>سبب السلفة
                </h3>
                <div className='rounded-sm border border-blue-200 bg-blue-50/30 p-4 text-sm text-gray-800'>
                  {state.notes || t.notes}
                </div>
              </div>
            )}
            {isCustody && (state.items.some((i) => i.trim()) || t.items.length > 0) && (
              <div className='px-10 py-3 sm:px-14'>
                <h3 className='mb-3 flex items-center gap-2 text-sm font-black text-blue-900'>
                  <span className='inline-block h-4 w-1 rounded-full bg-blue-600'></span>
                  العهد المستلمة
                </h3>
                <div className='overflow-hidden rounded-sm border border-blue-200'>
                  {(state.items.some((i) => i.trim())
                    ? state.items.filter((i) => i.trim())
                    : t.items
                  ).map((item, i) => (
                    <div
                      key={i}
                      className={cn(
                        'p-3 text-sm text-gray-800',
                        i > 0 && 'border-t border-blue-100',
                        i % 2 === 0 && 'bg-blue-50/20'
                      )}
                    >
                      <span className='ml-2 font-bold text-blue-400'>{i + 1}.</span>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className='mt-auto'>
            <DocPhotoAttachments
              images={state.images.length > 0 ? state.images : t.images}
              docId={t.id}
              docType={t.type}
              onViewImage={state.setViewingImage}
            />
            {t.type !== 'advance' && (
              <DocSignatures empName={currentEmpName} supName={t.supervisor_name} type={t.type} />
            )}
            <DocFooter />
          </div>
        </div>
      </div>
    </div>
  );
}
