'use client';

import type { InvestigationResponse } from '@/types/aams';
import { QRCodeImage } from '@/components/aams/employee-codes';

interface PublicDocFooterProps {
  doc: InvestigationResponse;
  isReport: boolean;
  isInternetAdvance: boolean;
  photoUrl: string;
  onViewImage: (img: string | null) => void;
}

export function PublicDocFooter({
  doc: t,
  isReport,
  isInternetAdvance,
  photoUrl,
  onViewImage
}: PublicDocFooterProps) {
  return (
    <div className='mt-auto'>
      {/* Photo Attachments with QR and Live Gallery */}
      {t.images && t.images.length > 0 && !isReport && (
        <div className='px-8 py-2.5 sm:px-12'>
          <div
            className='flex items-center justify-between p-3 bg-slate-50/90 border border-slate-200 rounded-xl shadow-2xs cursor-pointer transition-colors hover:bg-slate-100/80'
            onClick={() => onViewImage(t.images?.[0] || null)}
          >
            <div className='flex items-center gap-3.5'>
              <div className='shrink-0' title='امسح الرمز أو انقر لعرض الصور'>
                <QRCodeImage value={photoUrl} size={78} />
              </div>
              <div className='space-y-1 text-right'>
                <div className='flex items-center gap-2'>
                  <span className='text-xs font-black text-slate-900'>
                    مرفقات مصورة ({t.images.length} صور)
                  </span>
                  <span className='text-[9.5px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full'>
                    QR المرفقات
                  </span>
                </div>
                <p className='text-[10.5px] text-slate-600 font-medium leading-tight'>
                  امسح الرمز أو انقر هنا لفتح الصور والمرفقات عالية الدقة مباشرة 📱
                </p>
              </div>
            </div>

            {/* Thumbnail Previews */}
            <div
              className='flex items-center gap-1.5 overflow-hidden'
              onClick={(e) => e.stopPropagation()}
            >
              {t.images.slice(0, 3).map((img, idx) => (
                <div
                  key={idx}
                  className='size-12 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 shrink-0 cursor-pointer shadow-2xs hover:opacity-80 transition-opacity'
                  onClick={() => onViewImage(img)}
                  title='انقر لتكبير الصورة'
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt={`مرفق ${idx + 1}`} className='w-full h-full object-cover' />
                </div>
              ))}
              {t.images.length > 3 && (
                <span
                  className='text-[10px] font-black text-slate-600 bg-slate-200 rounded-lg px-2 py-2 cursor-pointer hover:bg-slate-300'
                  onClick={() => onViewImage(t.images?.[3] || null)}
                >
                  +{t.images.length - 3}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Signatures */}
      {isReport ? (
        <div className='px-10 pt-10 pb-6' dir='rtl'>
          <div className='flex items-start justify-between gap-12'>
            {/* Right Side (اليمين): المشرف */}
            <div className='space-y-4 text-right'>
              <div className='flex items-center gap-2'>
                <span className='text-base font-black text-slate-950'>المشرف :</span>
                <span className='text-base font-bold text-slate-900'>
                  {t.supervisor_name || (t as any).supervisor?.name || (t as any).admin_name || '—'}
                </span>
              </div>
              <div className='space-y-1'>
                <span className='text-base font-black text-slate-950 block'>التوقيع :</span>
                <div className='min-h-[40px]'></div>
              </div>
            </div>

            {/* Left Side (الشمال): إجراء الإدارة */}
            <div className='min-w-[240px] max-w-[45%] flex-1 space-y-3 text-right'>
              <span className='text-base font-black text-slate-950 block'>إجراء الإدارة /</span>
              <div className='min-h-[60px]'></div>
            </div>
          </div>
        </div>
      ) : t.type !== 'advance' ? (
        <div className='pt-2 pb-2 px-8 sm:px-14'>
          <div className='grid grid-cols-2 gap-12 max-w-lg mx-auto pt-2 pb-2 px-4'>
            <div className='space-y-1'>
              <span className='text-[10px] font-bold text-slate-400 block'>
                {isInternetAdvance ? 'بصمة الموظف' : 'توقيع الموظف'}
              </span>
              <p className='text-sm font-black text-slate-900'>{t.employee_name || '—'}</p>
              <div className='w-40 border-b-2 border-slate-300 pb-3'></div>
            </div>
            <div className='space-y-1 text-left' dir='ltr'>
              <span className='text-[10px] font-bold text-slate-400 block text-right'>
                توقيع المشرف المسؤول
              </span>
              <p className='text-sm font-black text-slate-900 text-right'>
                {t.supervisor_name || '—'}
              </p>
              <div className='w-40 border-b-2 border-slate-300 pb-3 ml-auto'></div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Official Footer */}
      <div
        className='mt-auto border-t border-slate-400 px-2 py-2 text-center overflow-hidden'
        dir='rtl'
      >
        <p className='text-[8px] sm:text-[9.5px] md:text-[10px] font-bold text-slate-800 leading-none flex items-center justify-center gap-1.5 whitespace-nowrap overflow-hidden'>
          <span>شركة ابرار عبدالرحمن محمد الشمراني</span>
          <span>–</span>
          <span>المملكة العربية السعودية – جدة – الطائف</span>
          <span>–</span>
          <span>س .ت: ٧٠٤٩٢١٤٥٩١</span>
          <span>–</span>
          <span>
            الهاتف :{' '}
            <a
              href='tel:0531112225'
              className='text-slate-950 hover:text-blue-700 font-black hover:underline transition-colors'
              dir='ltr'
              title='اتصال عبر الهاتف'
            >
              0531112225
            </a>
          </span>
          <span>–</span>
          <span>
            الإيميل :{' '}
            <a
              href='mailto:Abrar@aams-logistic.com'
              className='text-blue-700 hover:text-blue-900 font-black hover:underline transition-colors'
              title='إرسال بريد إلكتروني'
            >
              Abrar@aams-logistic.com
            </a>
          </span>
        </p>
      </div>
    </div>
  );
}
