'use client';

import React, { useEffect, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { documentApi, employeeApi } from '@/lib/aams/services';
import type { EmployeeDocument, Employee } from '@/types/aams';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import { DocumentsStatsCards } from '@/components/aams/documents/documents-stats-cards';
import { DocumentsTable } from '@/components/aams/documents/documents-table';
import { DocumentFormSheet } from '@/components/aams/documents/document-form-sheet';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('ALL');
  const [search] = usePageSearch('ابحث في المستندات باسم المندوب أو رقم الوثيقة...');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<EmployeeDocument | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [employeeId, setEmployeeId] = useState('');
  const [docType, setDocType] = useState('CONTRACT');
  const [title, setTitle] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [status, setStatus] = useState('VALID');
  const [notes, setNotes] = useState('');

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await documentApi.getAll({
        doc_type: activeTab === 'ALL' ? undefined : activeTab,
        search,
        limit: 300
      });
      setDocuments(res.data || []);
    } catch {
      toast.error('فشل في جلب المستندات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [activeTab]);

  useEffect(() => {
    employeeApi
      .getAll({ limit: 500 })
      .then((res) => setEmployees(res.data || []))
      .catch(() => {});
  }, []);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const relativeUrl = await employeeApi.uploadFile(file);
      const backendBase =
        process.env.NEXT_PUBLIC_API_URL?.replace('/api/v1', '') || 'https://api.kerd2sy.com';
      const fullUrl = relativeUrl.startsWith('http') ? relativeUrl : `${backendBase}${relativeUrl}`;
      setFileUrl(fullUrl);
      setFileName(file.name);
      toast.success('تم رفع الملف بنجاح');
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'فشل رفع الملف');
    } finally {
      setUploading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingDoc(null);
    setEmployeeId('');
    setDocType('CONTRACT');
    setTitle('عقد عمل موثق');
    setDocNumber('');
    setFileUrl('');
    setFileName('');
    setIssueDate(getTodayRiyadh());
    setExpiryDate('');
    setStatus('VALID');
    setNotes('');
    setModalOpen(true);
  };

  const handleOpenEdit = (doc: EmployeeDocument) => {
    setEditingDoc(doc);
    setEmployeeId(doc.employee_id || '');
    setDocType(doc.doc_type || 'CONTRACT');
    setTitle(doc.title || '');
    setDocNumber(doc.doc_number || '');
    setFileUrl(doc.file_url || '');
    setFileName(doc.file_url ? doc.file_url.split('/').pop() || '' : '');
    setIssueDate(doc.issue_date ? doc.issue_date.split('T')[0] : '');
    setExpiryDate(doc.expiry_date ? doc.expiry_date.split('T')[0] : '');
    setStatus(doc.status || 'VALID');
    setNotes(doc.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !title) {
      toast.error('يرجى اختيار المندوب وكتابة عنوان المستند');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<EmployeeDocument> = {
        employee_id: employeeId,
        doc_type: docType,
        title,
        doc_number: docNumber,
        file_url: fileUrl,
        issue_date: issueDate || null,
        expiry_date: expiryDate || null,
        status,
        notes
      };

      if (editingDoc) {
        await documentApi.update(editingDoc.id, payload);
        toast.success('تم تعديل المستند بنجاح');
      } else {
        await documentApi.create(payload);
        toast.success('تم إضافة المستند بنجاح');
      }

      setModalOpen(false);
      fetchDocuments();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'حدث خطأ أثناء حفظ المستند');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا المستند؟')) return;
    try {
      await documentApi.delete(id);
      toast.success('تم حذف المستند بنجاح');
      fetchDocuments();
    } catch {
      toast.error('فشل في حذف المستند');
    }
  };

  const filteredDocs = documents.filter((d) => {
    if (!search.trim()) return true;
    return smartMatch(search, d.title, d.doc_number, d.employee?.name, d.notes);
  });

  const today = new Date();
  const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  const expiringCount = documents.filter((d) => {
    if (!d.expiry_date) return false;
    const exp = new Date(d.expiry_date);
    return exp >= today && exp <= thirtyDaysLater;
  }).length;

  const expiredCount = documents.filter((d) => {
    if (!d.expiry_date) return false;
    return new Date(d.expiry_date) < today;
  }).length;

  return (
    <PageContainer
      pageTitle='إدارة المستندات والرخص والشهادات'
      pageDescription='متابعة العقود وسندات الأمر ورخص القيادة واستمارات المركبات وتنبيهات الانتهاء'
      pageHeaderAction={
        <Button onClick={handleOpenAdd} className='gap-2 font-bold shadow-xs'>
          <Icons.add className='size-4' />
          إضافة مستند جديد
        </Button>
      }
    >
      <div className='flex flex-1 flex-col gap-4' dir='rtl'>
        <DocumentsStatsCards
          totalCount={documents.length}
          expiringCount={expiringCount}
          expiredCount={expiredCount}
        />

        <div className='flex flex-wrap items-center justify-between gap-2'>
          <select
            aria-label='نوع الوثيقة'
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value)}
            className='h-11 rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground outline-none focus:border-ring md:h-9 md:rounded-lg md:text-xs'
          >
            <option value='ALL'>كل الوثائق</option>
            <option value='CONTRACT'>عقود العمل</option>
            <option value='PROMISSORY_NOTE'>سندات لأمر</option>
            <option value='DRIVING_LICENSE'>رخص القيادة</option>
            <option value='VEHICLE_REGISTRATION'>استمارات المركبات</option>
            <option value='CRIMINAL_RECORD'>خلو السوابق</option>
            <option value='MEDICAL_INSURANCE'>التأمين الطبي</option>
          </select>
          <Button variant='outline' size='icon' onClick={fetchDocuments} title='تحديث'>
            <Icons.refresh className='size-4' />
          </Button>
        </div>

        <DocumentsTable
          loading={loading}
          documents={filteredDocs}
          today={today}
          thirtyDaysLater={thirtyDaysLater}
          onEdit={handleOpenEdit}
          onDelete={handleDelete}
        />

        <DocumentFormSheet
          open={modalOpen}
          onOpenChange={setModalOpen}
          editingDoc={editingDoc}
          employees={employees}
          employeeId={employeeId}
          onEmployeeIdChange={setEmployeeId}
          docType={docType}
          onDocTypeChange={setDocType}
          title={title}
          onTitleChange={setTitle}
          docNumber={docNumber}
          onDocNumberChange={setDocNumber}
          fileUrl={fileUrl}
          onFileUrlChange={setFileUrl}
          fileName={fileName}
          onClearFile={() => {
            setFileName('');
            setFileUrl('');
          }}
          issueDate={issueDate}
          onIssueDateChange={setIssueDate}
          expiryDate={expiryDate}
          onExpiryDateChange={setExpiryDate}
          notes={notes}
          onNotesChange={setNotes}
          uploading={uploading}
          submitting={submitting}
          onFileUpload={handleFileUpload}
          onSubmit={handleSubmit}
        />
      </div>
    </PageContainer>
  );
}
