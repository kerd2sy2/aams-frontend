'use client';

import { Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { QRCodeImage } from '@/components/aams/employee-codes';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDeductionMonth, getDocumentUrl } from './investigation-helpers';

export function DocHeader({
  brandLogo,
  qrUrl,
  docType
}: {
  brandLogo: string;
  qrUrl?: string;
  docType?: string;
}) {
  const isSupervisorReport = docType === 'supervisor_report';
  if (isSupervisorReport) {
    return (
      <>
        <div className='flex h-3 w-full shrink-0 gap-1.5' dir='ltr'>
          <div className='h-full w-[18%] bg-[#e25b29]'></div>
          <div className='h-full w-[82%] bg-[#1a1a1a]'></div>
        </div>
        <div className='flex items-center justify-between px-8 pt-4 pb-2' dir='rtl'>
          <div className='flex items-center gap-3 shrink-0' dir='ltr'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={brandLogo}
              alt='AAMS LOGISTICS'
              className='h-14 w-auto object-contain shrink-0'
            />
            <div className='flex flex-col items-stretch justify-center select-none text-center min-w-[80px]'>
              <span className='text-[22px] font-black tracking-[0.16em] text-slate-950 font-sans leading-none pl-[0.16em] block'>
                AAMS
              </span>
              <span className='text-[8px] font-black tracking-[0.38em] text-slate-700 font-sans leading-none mt-1 pl-[0.38em] uppercase block'>
                LOGISTICS
              </span>
            </div>
          </div>

          {qrUrl && (
            <a
              href={qrUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='flex flex-col items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105'
              title='انقر للانتقال إلى الوثيقة'
            >
              <QRCodeImage value={qrUrl} size={68} />
            </a>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <div className='flex h-2.5 w-full shrink-0' dir='rtl'>
        <div className='h-full w-1/4 bg-[#f97316]'></div>
        <div className='h-full w-3/4 bg-slate-950'></div>
      </div>
      <div className='px-6 pb-2 pt-3 sm:px-10' dir='rtl'>
        <div className='flex items-center justify-between gap-4 pb-1'>
          <div className='flex items-center gap-3 shrink-0' dir='ltr'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={brandLogo}
              alt='AAMS LOGISTICS'
              className='h-12 w-auto object-contain shrink-0'
            />
            <div className='flex flex-col items-stretch justify-center select-none text-center min-w-[76px]'>
              <span className='text-[20px] font-black tracking-[0.16em] text-slate-950 font-sans leading-none pl-[0.16em] block'>
                AAMS
              </span>
              <span className='text-[7.5px] font-black tracking-[0.37em] text-slate-700 font-sans leading-none mt-1 pl-[0.37em] uppercase block'>
                LOGISTICS
              </span>
            </div>
          </div>

          {qrUrl && (
            <a
              href={qrUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='flex flex-col items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105'
              title='انقر للانتقال إلى الوثيقة'
            >
              <QRCodeImage value={qrUrl} size={68} />
            </a>
          )}
        </div>
      </div>
    </>
  );
}

export function DocSignatures({
  empName,
  supName,
  type
}: {
  empName: string;
  supName: string;
  type: string;
}) {
  const supervisorOnly = type === 'supervisor_report';
  const internetAdvance = type === 'internet_advance';

  if (supervisorOnly) {
    return (
      <div className='px-10 pt-10 pb-6' dir='rtl'>
        <div className='flex items-start justify-between gap-12'>
          <div className='space-y-4 text-right'>
            <div className='flex items-center gap-2'>
              <span className='text-base font-black text-slate-950'>المشرف :</span>
              <span className='text-base font-bold text-slate-900'>{supName || '—'}</span>
            </div>
            <div className='space-y-1'>
              <span className='text-base font-black text-slate-950 block'>التوقيع :</span>
              <div className='min-h-[40px]'></div>
            </div>
          </div>

          <div className='min-w-[240px] max-w-[45%] flex-1 space-y-3 text-right'>
            <span className='text-base font-black text-slate-950 block'>إجراء الإدارة /</span>
            <div className='min-h-[60px]'></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='pt-2 pb-2 px-8 sm:px-14' dir='rtl'>
      <div className='grid grid-cols-2 gap-12 max-w-lg mx-auto pt-3 pb-2 px-4'>
        <div className='space-y-1.5'>
          <span className='text-[10.5px] font-bold text-slate-400 block'>
            {internetAdvance ? 'بصمة الموظف' : 'توقيع الموظف'}
          </span>
          <p className='text-sm font-black text-slate-900'>{empName || '—'}</p>
          <div className='w-44 border-b-2 border-slate-300 pb-3'></div>
        </div>
        <div className='space-y-1.5 text-left' dir='ltr'>
          <span className='text-[10.5px] font-bold text-slate-400 block text-right'>
            توقيع المشرف المسؤول
          </span>
          <p className='text-sm font-black text-slate-900 text-right'>{supName || '—'}</p>
          <div className='w-44 border-b-2 border-slate-300 pb-3 ml-auto'></div>
        </div>
      </div>
    </div>
  );
}

export function DocPhotoAttachments({
  images,
  docId,
  docType,
  onViewImage
}: {
  images?: string[];
  docId?: string;
  docType?: string;
  onViewImage: (img: string) => void;
}) {
  if (!images || images.length === 0) return null;

  const qrUrl = getDocumentUrl(docType || 'supervisor_report', docId || '', true);

  return (
    <div className='px-8 py-2.5 sm:px-12'>
      <div
        className='flex items-center justify-between p-3 bg-slate-50/80 border border-slate-200 rounded-xl shadow-2xs cursor-pointer transition-colors hover:bg-slate-100/70'
        dir='rtl'
        onClick={() => onViewImage(images[0])}
      >
        <div className='flex items-center gap-3.5'>
          <div className='shrink-0' title='امسح الرمز أو انقر لعرض الصور'>
            <QRCodeImage value={qrUrl} size={78} />
          </div>
          <div className='space-y-1 text-right'>
            <div className='flex items-center gap-2'>
              <span className='text-xs font-black text-slate-900'>
                مرفقات مصورة ({images.length} صور)
              </span>
              <span className='text-[9.5px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full'>
                QR المرفقات
              </span>
            </div>
            <p className='text-[10.5px] text-slate-600 font-medium leading-tight'>
              امسح الرمز عبر كاميرا الهاتف لعرض الصور والمرفقات بدقة فائقة 📱
            </p>
            <span className='text-[10px] text-blue-600 font-bold hover:underline no-print inline-block'>
              (انقر هنا أو على الرمز لفتح الصور بالحجم الكامل)
            </span>
          </div>
        </div>

        <div
          className='flex items-center gap-1.5 overflow-hidden'
          onClick={(e) => e.stopPropagation()}
        >
          {images.slice(0, 3).map((img, idx) => (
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
          {images.length > 3 && (
            <span
              className='text-[10px] font-black text-slate-600 bg-slate-200 rounded-lg px-2 py-2 cursor-pointer hover:bg-slate-300'
              onClick={() => onViewImage(images[3])}
            >
              +{images.length - 3}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function PhotoLightboxDialog({
  viewingImage,
  onClose,
  onSelectImage,
  currentImages
}: {
  viewingImage: string | null;
  onClose: () => void;
  onSelectImage: (img: string) => void;
  currentImages: string[];
}) {
  return (
    <Dialog open={!!viewingImage} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className='max-w-4xl max-h-[90vh] p-4 flex flex-col items-center justify-center bg-slate-950/95 text-white border-slate-800'
        dir='rtl'
      >
        <DialogHeader className='w-full flex flex-row items-center justify-between pb-2 border-b border-slate-800'>
          <DialogTitle className='text-sm font-bold text-white flex items-center gap-2'>
            <ImageIcon className='size-4 text-blue-400' />
            معاينة المرفق بدقة فائقة
          </DialogTitle>
        </DialogHeader>
        {viewingImage && (
          <div className='relative max-h-[65vh] w-full flex items-center justify-center overflow-auto my-3'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={viewingImage}
              alt='مرفق بدقة عالية'
              className='max-h-[65vh] max-w-full object-contain rounded-lg shadow-2xl'
            />
          </div>
        )}
        {currentImages.length > 1 && (
          <div className='flex items-center gap-2 mt-1 pt-2 border-t border-slate-800/80 overflow-x-auto max-w-full pb-1'>
            {currentImages.map((img, i) => (
              <button
                key={i}
                type='button'
                onClick={() => onSelectImage(img)}
                className={cn(
                  'size-14 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer',
                  viewingImage === img
                    ? 'border-blue-500 scale-105 shadow-md'
                    : 'border-transparent opacity-50 hover:opacity-100'
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt={`مصغرة ${i + 1}`} className='w-full h-full object-cover' />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function DocFooter() {
  return (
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
  );
}

export function AdvanceTemplate({
  amount,
  employeeName
}: {
  amount: number;
  employeeName: string;
}) {
  return (
    <div className='space-y-4 px-10 py-5 text-sm leading-loose text-gray-800 sm:px-14'>
      <p>السلام عليكم ورحمة الله وبركاته،</p>
      <p>
        أتقدم إلى سعادتكم بهذا الطلب، راجيًا من الله عز وجل ثم منكم التكرم بالموافقة على منحي سلفة
        مالية قدرها{' '}
        <strong className='text-base font-black'>({amount.toLocaleString()} ريال)</strong>، وذلك
        نظرًا لظروفي الحالية وحاجتي إلى هذه السلفة خلال الفترة الحالية.
      </p>
      <p>
        وأتعهد بأن يتم استقطاع قيمة السلفة من راتبي الشهري وفقًا للنظام المتبع لديكم، وأكون شاكرًا
        ومقدرًا لكم حسن تعاونكم وتفهمكم لظروفي.
      </p>
      <p>
        كما أتقدم لكم بخالص الشكر والتقدير على ما تقدمونه دائمًا من دعم واهتمام بالموظفين، سائلاً الله
        أن يوفقكم ويبارك لكم في جهودكم.
      </p>
      <p>وتفضلوا بقبول فائق الاحترام والتقدير.</p>
      <div className='mt-8 space-y-6 pt-4'>
        <div className='flex items-center gap-4 border-b-2 border-blue-200 pb-3'>
          <span className='w-20 font-bold text-blue-800'>الاسم :</span>
          <span className='text-base font-bold text-gray-900'>{employeeName}</span>
        </div>
        <div className='flex items-center gap-4 border-b-2 border-blue-200 pb-3'>
          <span className='w-20 font-bold text-blue-800'>التوقيع :</span>
          <span className='flex-1'></span>
        </div>
        <div className='flex items-center gap-4 border-b-2 border-blue-200 pb-3'>
          <span className='w-20 font-bold text-blue-800'>البصمة :</span>
          <span className='flex-1'></span>
        </div>
      </div>
    </div>
  );
}

export function InternetAdvanceTemplate({
  amount,
  deductionMonth,
  employeeName
}: {
  amount: number;
  deductionMonth?: string;
  employeeName: string;
}) {
  return (
    <div className='space-y-4 px-10 py-5 text-sm leading-loose text-gray-800 sm:px-14'>
      <p>
        أقر أنا <strong className='font-black'>{employeeName}</strong> باستلامي مبلغًا وقدره{' '}
        <strong className='text-base font-black'>({amount.toLocaleString()} ريال سعودي)</strong>،
        وذلك بغرض تغطية تكاليف اشتراك خدمة الإنترنت.
      </p>
      <p>
        أوافق على استرداد قيمة السلفة للشركة وفق الخيار المحدد أدناه، حيث يتم خصم المبلغ على دفعة
        واحدة من راتب شهر{' '}
        <strong className='text-base font-black'>({formatDeductionMonth(deductionMonth)})</strong>.
      </p>
      <p>
        وفي حال لم تكن باقة الإنترنت مسجلة للموظف ضمن الراتب الذي تم تسليمه، فلا يتم استقطاع المبلغ من
        الراتب.
      </p>
    </div>
  );
}
