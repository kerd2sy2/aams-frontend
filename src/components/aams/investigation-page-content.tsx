'use client';

import { useRouter } from 'next/navigation';
import { Users } from 'lucide-react';
import { useBrandSettings } from '@/hooks/use-brand-settings';
import { Icons } from '@/components/icons';
import { useLocale } from '@/components/layout/locale-provider';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { formatRiyadh } from '@/lib/aams/riyadh-time';
import {
  TEMPLATE_LABELS,
  parseDocEmployees,
  ApprovalStatus,
  getDocumentUrl
} from './investigation/investigation-helpers';
import { PhotoLightboxDialog } from './investigation/doc-parts';
import { useInvestigationState } from './investigation/use-investigation-state';
import { LiveEditPanel } from './investigation/live-edit-panel';
import { DocumentPreviewSheet } from './investigation/document-preview-sheet';
import { PrintTargetView } from './investigation/print-target-view';
import { CreateEditDrawer } from './investigation/create-edit-drawer';

export { parseDocEmployees };

export interface InvestigationPageContentProps {
  investigationType: string;
  viewId?: string;
}

export function InvestigationPageContent({
  investigationType,
  viewId
}: InvestigationPageContentProps) {
  const router = useRouter();
  const { t, dir } = useLocale();
  const { logoUrl: brandLogo } = useBrandSettings();
  const state = useInvestigationState(investigationType, viewId);

  if (state.viewTarget) {
    const doc = state.viewTarget;
    return (
      <div className='report-page-wrapper min-h-screen bg-slate-100 py-6 dark:bg-slate-950'>
        <style jsx global>{`
          @media print {
            @page {
              size: A4 portrait;
              margin: 0mm;
            }
            header,
            aside,
            nav,
            [data-sidebar],
            .no-print {
              display: none !important;
              height: 0 !important;
              margin: 0 !important;
              padding: 0 !important;
            }
            html,
            body,
            main,
            #main-content,
            div[data-sidebar='inset'],
            .report-page-wrapper,
            .report-inner-wrapper {
              margin: 0 !important;
              padding: 0 !important;
              height: auto !important;
              min-height: 0 !important;
              max-height: 100% !important;
              background: white !important;
              color: black !important;
              overflow: hidden !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-doc {
              margin: 0 !important;
              padding: 6mm 10mm 4mm 10mm !important;
              background: white !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              width: 100% !important;
              max-width: 100% !important;
              height: 285mm !important;
              max-height: 285mm !important;
              min-height: 285mm !important;
              box-sizing: border-box !important;
              display: flex !important;
              flex-direction: column !important;
              justify-content: space-between !important;
              overflow: hidden !important;
              page-break-after: avoid !important;
              break-after: avoid !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
          }
        `}</style>
        <div className='report-inner-wrapper px-4 max-w-7xl mx-auto'>
          <div className='no-print mb-4 flex items-center justify-between'>
            <Button
              variant='outline'
              onClick={() => router.push(`/dashboard/investigation/${doc.type}`)}
              className='gap-2 font-bold'
            >
              <Icons.arrowLeft className='size-4' /> رجوع للسجل
            </Button>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                onClick={() =>
                  window.open(getDocumentUrl(doc.type, doc.id), '_blank', 'noopener,noreferrer')
                }
                className='gap-2 font-bold'
              >
                <Icons.externalLink className='size-4' /> عرض الوثيقة للعامة
              </Button>
              <Button
                onClick={() => state.handlePrint(doc)}
                className='gap-2 font-bold bg-primary text-primary-foreground shadow-md'
              >
                <Icons.printer className='size-4' /> طباعة
              </Button>
            </div>
          </div>

          <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
            <LiveEditPanel state={state} t={doc} />
            <DocumentPreviewSheet state={state} t={doc} brandLogo={brandLogo} />
          </div>
        </div>
        <PhotoLightboxDialog
          viewingImage={state.viewingImage}
          onClose={() => state.setViewingImage(null)}
          onSelectImage={state.setViewingImage}
          currentImages={state.images.length > 0 ? state.images : doc.images || []}
        />
      </div>
    );
  }

  if (state.printTarget) {
    return (
      <PrintTargetView
        t={state.printTarget}
        brandLogo={brandLogo}
        onViewImage={state.setViewingImage}
      />
    );
  }

  const rawList = state.investigations?.filter((inv) => inv.type === investigationType) || [];
  const filteredList = rawList.filter((inv) => {
    if (!state.listSearch.trim()) return true;
    const q = state.listSearch.trim().toLowerCase();
    const id = inv.id.toLowerCase();
    const shortId = inv.id.slice(0, 8).toLowerCase();
    const name = (inv.employee_name || '').toLowerCase();
    const natId = (inv.national_id || '').toLowerCase();
    const sup = (inv.supervisor_name || '').toLowerCase();
    const reportTxt = (inv.report_text || '').toLowerCase();
    const notesStr = (inv.notes || '').toLowerCase();
    const itemsStr = (inv.items || []).join(' ').toLowerCase();

    return (
      q.includes(id) ||
      id.includes(q) ||
      shortId.includes(q) ||
      name.includes(q) ||
      natId.includes(q) ||
      sup.includes(q) ||
      reportTxt.includes(q) ||
      notesStr.includes(q) ||
      itemsStr.includes(q)
    );
  });

  return (
    <PageContainer
      pageTitle={t(`سجل ${state.typeLabel}`)}
      pageDescription={t(state.typeLabel)}
      pageHeaderAction={
        <Button
          onClick={() => {
            state.resetForm();
            state.setIsDrawerOpen(true);
          }}
          className='gap-2 font-bold shadow-xs'
        >
          <Icons.plus className='size-4' /> {t('Create')} {t(state.typeLabel)}
        </Button>
      }
    >
      <div className='flex flex-col gap-4' dir={dir}>
        <div className='relative'>
          <Icons.search className='absolute right-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400' />
          <Input
            value={state.listSearch}
            onChange={(e) => {
              const val = e.target.value;
              state.setListSearch(val);
              if (
                (val.includes('/investigation/') || val.includes('/doc/')) &&
                rawList.length > 0
              ) {
                const match = rawList.find((item) => val.includes(item.id));
                if (match) {
                  router.push(`/dashboard/investigation/${match.type}/${match.id}`);
                }
              }
            }}
            placeholder={t(
              'ابحث باسم الموظف، رقم الهوية، رقم السند، أو امسح الباركود / الـ QR مباشرة...'
            )}
            className='pr-10 pl-4 py-2 bg-white dark:bg-slate-900 border-slate-200 rounded-xl shadow-2xs text-sm'
          />
          {state.listSearch && (
            <button
              onClick={() => state.setListSearch('')}
              className='absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full px-2 py-0.5'
            >
              {t('Clear')}
            </button>
          )}
        </div>

        {state.loadingList ? (
          <Card>
            <CardContent className='text-muted-foreground py-12 text-center'>
              <Icons.spinner className='mx-auto mb-2 size-6 animate-spin' />
              {t('Loading...')}
            </CardContent>
          </Card>
        ) : filteredList.length === 0 ? (
          <Card className='py-16 text-center'>
            <CardContent className='flex flex-col items-center'>
              <div className='bg-muted/50 mb-6 flex size-20 items-center justify-center rounded-2xl shadow-inner'>
                <Icons.fileSearch className='size-10' />
              </div>
              <h3 className='text-xl font-bold'>
                {state.listSearch
                  ? t('No results')
                  : t(`لا توجد ${state.typeLabel}`) || `${t('No data')} ${t(state.typeLabel)}`}
              </h3>
              <p className='text-muted-foreground mt-2 text-sm'>
                {state.listSearch ? t('No matching results') : `${t('No data')}`}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className='space-y-4'>
            {filteredList.map((inv) => {
              const emps = parseDocEmployees(inv);
              const isGroup = emps.length > 1;
              return (
                <Card
                  key={inv.id}
                  className='cursor-pointer overflow-hidden transition-shadow hover:shadow-md'
                  onClick={() => router.push(`/dashboard/investigation/${inv.type}/${inv.id}`)}
                >
                  <CardContent className='py-4'>
                    <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
                      <div className='flex min-w-0 items-start gap-3'>
                        <div
                          className={cn(
                            'flex size-10 shrink-0 items-center justify-center rounded-xl',
                            isGroup
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800'
                          )}
                        >
                          {isGroup ? (
                            <Users className='size-5' />
                          ) : (
                            <Icons.eye className='size-5' />
                          )}
                        </div>
                        <div className='min-w-0'>
                          {isGroup ? (
                            <>
                              <div className='flex items-center gap-2 mb-0.5'>
                                <p className='text-sm font-black text-slate-950 dark:text-slate-100'>
                                  تقرير مجمع ({emps.length} موظفين)
                                </p>
                                <span className='bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full'>
                                  تقرير مجمع
                                </span>
                              </div>
                              <p className='text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-lg'>
                                {emps.map((e) => e.name).join(' ، ')}
                              </p>
                              <p className='text-muted-foreground text-[11px] font-mono'>
                                الهويات:{' '}
                                {emps
                                  .map((e) => e.national_id)
                                  .filter(Boolean)
                                  .join(' - ')}
                              </p>
                            </>
                          ) : (
                            <>
                              <p className='text-sm font-bold'>
                                {inv.employee_name || (inv as any).employee?.name || '—'}
                              </p>
                              <p className='text-muted-foreground text-xs'>
                                رقم الهوية:{' '}
                                {inv.national_id || (inv as any).employee?.national_id || '—'}
                              </p>
                            </>
                          )}
                          <p className='text-muted-foreground text-xs'>
                            المشرف:{' '}
                            {inv.supervisor_name ||
                              (inv as any).supervisor?.name ||
                              (inv as any).admin_name ||
                              '—'}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center gap-3' onClick={(e) => e.stopPropagation()}>
                        <Badge variant='outline'>{TEMPLATE_LABELS[inv.type] || 'تقرير'}</Badge>
                        {inv.type === 'investigation' && (
                          <Badge variant='outline'>{inv.is_guilty ? 'مدان' : 'غير مدان'}</Badge>
                        )}
                        {inv.amount != null && (
                          <span className='text-xs font-bold'>
                            {inv.amount.toLocaleString()} ريال
                          </span>
                        )}
                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={() =>
                            window.open(
                              getDocumentUrl(inv.type, inv.id),
                              '_blank',
                              'noopener,noreferrer'
                            )
                          }
                          className='text-muted-foreground hover:text-blue-600 no-print size-8 p-0'
                          title='عرض الوثيقة للعامة'
                        >
                          <Icons.externalLink className='size-4' />
                        </Button>
                        <Button
                          variant='ghost'
                          size='sm'
                          onClick={() => state.handlePrint(inv)}
                          className='text-muted-foreground hover:text-foreground no-print size-8 p-0'
                          title='طباعة التقرير'
                        >
                          <Icons.printer className='size-4' />
                        </Button>
                        <span className='text-muted-foreground font-mono text-xs'>
                          {formatRiyadh(new Date(inv.created_at), 'yyyy/MM/dd hh:mm a')}
                        </span>
                      </div>
                    </div>
                    <ApprovalStatus inv={inv} />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <CreateEditDrawer state={state} dir={dir} />
    </PageContainer>
  );
}
