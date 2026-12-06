'use client';

import { use } from 'react';
import PageContainer from '@/components/layout/page-container';
import { DetailSkeleton } from '@/components/aams/skeletons';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  computeExpiryStatus,
  DOC_TYPES,
  getDocumentFileMeta
} from '@/components/aams/documents/document-detail-utils';
import { useDocumentDetail } from '@/components/aams/documents/use-document-detail';
import { DocumentDetailHeader } from '@/components/aams/documents/document-detail-header';
import { DocumentPreviewCard } from '@/components/aams/documents/document-preview-card';
import { DocumentInfoSidebar } from '@/components/aams/documents/document-info-sidebar';
import { DocumentActionsModal } from '@/components/aams/documents/document-actions-modal';

export default function DocumentDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const d = useDocumentDetail(id);

  if (d.isLoading) {
    return (
      <PageContainer>
        <DetailSkeleton />
      </PageContainer>
    );
  }

  if (d.isError || !d.doc) {
    return (
      <PageContainer>
        <div className='flex flex-col items-center justify-center p-12 text-center space-y-4'>
          <div className='size-16 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center'>
            <Icons.fileSearch className='size-8' />
          </div>
          <h2 className='text-xl font-bold text-slate-900 dark:text-slate-100'>
            المستند غير موجود أو تم حذفه
          </h2>
          <p className='text-sm text-slate-500'>
            لم يتم العثور على الوثيقة المطلوبة، قد تكون حُذفت أو تم نقلها.
          </p>
          <Button onClick={() => d.router.push('/dashboard/documents')} className='gap-2'>
            <Icons.arrowRight className='size-4' />
            العودة لقائمة المستندات
          </Button>
        </div>
      </PageContainer>
    );
  }

  const doc = d.doc;
  const typeConfig = DOC_TYPES[doc.doc_type] || {
    label: doc.doc_type,
    icon: 'page' as keyof typeof Icons,
    color: 'bg-slate-100 text-slate-800'
  };
  const expiryStatus = computeExpiryStatus(doc.expiry_date, d.nowMs);
  const fileMeta = getDocumentFileMeta(doc.file_url);

  return (
    <PageContainer>
      <div className='space-y-6' dir='rtl'>
        <DocumentDetailHeader
          doc={doc}
          typeConfig={typeConfig}
          expiryStatus={expiryStatus}
          hasValidUrl={fileMeta.hasValidUrl}
          fullFileUrl={fileMeta.fullFileUrl}
          fileName={fileMeta.fileName}
          onEdit={d.openEditModal}
          onDelete={() => d.setDeleteModalOpen(true)}
        />

        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
          <DocumentPreviewCard
            doc={doc}
            rawFileUrl={fileMeta.rawFileUrl}
            hasValidUrl={fileMeta.hasValidUrl}
            fullFileUrl={fileMeta.fullFileUrl}
            isImage={fileMeta.isImage}
            fileName={fileMeta.fileName}
            zoomLevel={d.zoomLevel}
            rotation={d.rotation}
            copiedField={d.copiedField}
            lightboxOpen={d.lightboxOpen}
            onZoomIn={() => d.setZoomLevel((prev) => Math.min(prev + 0.25, 4))}
            onZoomOut={() => d.setZoomLevel((prev) => Math.max(prev - 0.25, 0.5))}
            onRotate={() => d.setRotation((prev) => (prev + 90) % 360)}
            onResetView={() => {
              d.setZoomLevel(1);
              d.setRotation(0);
            }}
            onOpenLightbox={() => d.setLightboxOpen(true)}
            onCloseLightbox={() => d.setLightboxOpen(false)}
            onOpenEdit={d.openEditModal}
            onCopyUrl={() => d.copyToClipboard(fileMeta.fullFileUrl, 'رابط الملف')}
          />

          <DocumentInfoSidebar
            doc={doc}
            origin={d.origin}
            typeConfig={typeConfig}
            expiryStatus={expiryStatus}
            hasValidUrl={fileMeta.hasValidUrl}
            fullFileUrl={fileMeta.fullFileUrl}
            fileName={fileMeta.fileName}
            onCopy={d.copyToClipboard}
            onEdit={d.openEditModal}
            onDelete={() => d.setDeleteModalOpen(true)}
          />
        </div>

        <DocumentActionsModal
          docTitle={doc.title}
          employees={d.employees}
          fileInputRef={d.fileInputRef}
          editModalOpen={d.editModalOpen}
          onEditModalOpenChange={d.setEditModalOpen}
          editTitle={d.editTitle}
          onEditTitleChange={d.setEditTitle}
          editDocType={d.editDocType}
          onEditDocTypeChange={d.setEditDocType}
          editDocNumber={d.editDocNumber}
          onEditDocNumberChange={d.setEditDocNumber}
          editEmployeeId={d.editEmployeeId}
          onEditEmployeeIdChange={d.setEditEmployeeId}
          editIssueDate={d.editIssueDate}
          onEditIssueDateChange={d.setEditIssueDate}
          editExpiryDate={d.editExpiryDate}
          onEditExpiryDateChange={d.setEditExpiryDate}
          editStatus={d.editStatus}
          onEditStatusChange={d.setEditStatus}
          editNotes={d.editNotes}
          onEditNotesChange={d.setEditNotes}
          editFileUrl={d.editFileUrl}
          onEditFileUrlChange={d.setEditFileUrl}
          editFileName={d.editFileName}
          onClearFile={() => {
            d.setEditFileName('');
            d.setEditFileUrl('');
          }}
          uploading={d.uploading}
          onFileUpload={d.handleFileUpload}
          onSaveEdit={d.handleSaveEdit}
          isUpdating={d.isUpdating}
          deleteModalOpen={d.deleteModalOpen}
          onDeleteModalOpenChange={d.setDeleteModalOpen}
          isDeleting={d.isDeleting}
          onConfirmDelete={d.confirmDelete}
        />
      </div>
    </PageContainer>
  );
}
