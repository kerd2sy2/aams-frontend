'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { investigationApi } from '@/lib/aams/services';
import { useBrandSettings } from '@/hooks/use-brand-settings';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Image as ImageIcon, Loader2, Printer } from 'lucide-react';
import { parseDocEmployees } from './public-doc/public-doc-utils';
import { PublicDocPrintStyles } from './public-doc/public-doc-print-styles';
import { PublicDocHeader, PublicDocWatermark } from './public-doc/public-doc-header';
import { PublicDocEmployeeSection } from './public-doc/public-doc-employee-section';
import { PublicDocBody } from './public-doc/public-doc-body';
import { PublicDocFooter } from './public-doc/public-doc-footer';
import { PublicDocLightbox } from './public-doc/public-doc-lightbox';

export { parseDocEmployees };

export function PublicDocView({ docId }: { docId: string; initialType?: string }) {
  const [viewingImage, setViewingImage] = useState<string | null>(null);
  const [currentOrigin, setCurrentOrigin] = useState('https://aams-logistics.kerd2sy.com');
  const { logoUrl: brandLogo } = useBrandSettings();

  const {
    data: doc,
    isLoading,
    isError
  } = useQuery({
    queryKey: ['public-doc', docId],
    queryFn: () => investigationApi.getPublicById(docId),
    retry: 1
  });

  useEffect(() => {
    const port = window.location.port ? `:${window.location.port}` : '';
    setCurrentOrigin(`${window.location.protocol}//${window.location.hostname}${port}`);
  }, []);

  // Set document title to [Employee Name] [Date] for default print/save PDF filename
  useEffect(() => {
    if (doc) {
      const empName = doc.employee_name?.trim() || 'وثيقة';
      const now = new Date();
      const day = now.getDate();
      const month = now.getMonth() + 1;
      const year = now.getFullYear();
      document.title = `${empName} ${day}-${month}-${year}`;

      // Notify parent iframe that document data is completely loaded and ready to print
      const timer = setTimeout(() => {
        try {
          window.parent?.postMessage({ type: 'DOC_READY_TO_PRINT', docId }, '*');
        } catch {
          // Cross-origin fallback
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [doc, docId]);

  // Auto-open photos if URL has ?photos=1
  useEffect(() => {
    if (typeof window !== 'undefined' && doc?.images && doc.images.length > 0) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('photos') === '1') {
        setViewingImage(doc.images[0]);
      }
    }
  }, [doc]);

  if (isLoading) {
    return (
      <div
        className='min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col items-center justify-center p-4 no-print'
        dir='rtl'
      >
        <div className='bg-white dark:bg-slate-900 rounded-2xl p-8 shadow-xl border border-slate-200 dark:border-slate-800 flex flex-col items-center gap-3'>
          <Loader2 className='size-8 animate-spin text-[#f97316]' />
          <p className='text-sm font-bold text-slate-700 dark:text-slate-300'>
            جارٍ استرجاع بيانات الوثيقة والتحقق منها...
          </p>
        </div>
      </div>
    );
  }

  if (isError || !doc) {
    return (
      <div
        className='min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col items-center justify-center p-4 no-print'
        dir='rtl'
      >
        <div className='bg-white dark:bg-slate-900 rounded-2xl p-8 max-w-md w-full shadow-xl border border-slate-200 dark:border-slate-800 text-center space-y-4'>
          <div className='size-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto'>
            <AlertTriangle className='size-8' />
          </div>
          <h2 className='text-lg font-black text-slate-900 dark:text-slate-100'>
            تعذر العثور على الوثيقة
          </h2>
          <p className='text-xs text-slate-500 leading-relaxed'>
            لم يتم العثور على تقرير أو محضر مطابق لهذا الرمز. يرجى التأكد من مسح الرمز الصحيح.
          </p>
        </div>
      </div>
    );
  }

  const t = doc;
  const isInv = t.type === 'investigation';
  const isReport = t.type === 'supervisor_report';
  const isAdvance = t.type === 'advance' || t.type === 'internet_advance';
  const isInternetAdvance = t.type === 'internet_advance';
  const isAbsence = t.type === 'absence';
  const isCustody = t.type === 'custody';

  const employees = parseDocEmployees(t);
  const isGroupReport = employees.length > 1;

  const docUrl = `${currentOrigin}/doc/${t.type}/${t.id}`;
  const photoUrl = `${currentOrigin}/doc/${t.type}/${t.id}?photos=1`;

  return (
    <div
      className='public-doc-wrapper min-h-screen bg-slate-100 text-slate-950 py-4 sm:py-8'
      dir='rtl'
    >
      <PublicDocPrintStyles />

      {/* Floating Action Bar for Mobile & Desktop */}
      <div className='max-w-[210mm] mx-auto px-4 mb-4 flex items-center justify-between no-print'>
        <Button
          size='sm'
          variant='default'
          onClick={() => window.print()}
          className='gap-1.5 text-xs font-bold bg-[#f97316] hover:bg-[#ea580c] text-white shadow-sm cursor-pointer'
        >
          <Printer className='size-3.5' />
          طباعة التقرير
        </Button>
        {t.images && t.images.length > 0 && (
          <Button
            size='sm'
            variant='outline'
            onClick={() => setViewingImage(t.images?.[0] || null)}
            className='gap-1.5 text-xs font-bold bg-white shadow-2xs cursor-pointer'
          >
            <ImageIcon className='size-3.5 text-blue-600' />
            عرض المرفقات ({t.images.length})
          </Button>
        )}
      </div>

      {/* Main Official Document Layout */}
      <div
        id='public-printable-doc'
        className='relative bg-white text-slate-950 shadow-2xl overflow-hidden rounded-2xl border border-slate-200/80 min-h-[250mm] max-w-[210mm] mx-auto flex flex-col justify-between'
      >
        <PublicDocWatermark brandLogo={brandLogo} />

        <div className='relative z-10 flex-1 flex flex-col justify-between'>
          <div className='flex-1 flex flex-col justify-start'>
            <PublicDocHeader
              brandLogo={brandLogo}
              isReport={isReport}
              docType={t.type}
              docUrl={docUrl}
            />

            <PublicDocEmployeeSection
              doc={t}
              employees={employees}
              isReport={isReport}
              isGroupReport={isGroupReport}
            />

            <PublicDocBody
              doc={t}
              isInv={isInv}
              isReport={isReport}
              isAdvance={isAdvance}
              isAbsence={isAbsence}
              isCustody={isCustody}
              isGroupReport={isGroupReport}
            />
          </div>

          <PublicDocFooter
            doc={t}
            isReport={isReport}
            isInternetAdvance={isInternetAdvance}
            photoUrl={photoUrl}
            onViewImage={setViewingImage}
          />
        </div>
      </div>

      <PublicDocLightbox
        viewingImage={viewingImage}
        images={t.images}
        onSelectImage={setViewingImage}
      />
    </div>
  );
}
