'use client';

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { documentApi, employeeApi } from '@/lib/aams/services';
import type { Employee, EmployeeDocument } from '@/types/aams';

export function useDocumentDetail(id: string) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [origin, setOrigin] = useState('');
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [editTitle, setEditTitle] = useState('');
  const [editDocType, setEditDocType] = useState('');
  const [editDocNumber, setEditDocNumber] = useState('');
  const [editEmployeeId, setEditEmployeeId] = useState('');
  const [editIssueDate, setEditIssueDate] = useState('');
  const [editExpiryDate, setEditExpiryDate] = useState('');
  const [editStatus, setEditStatus] = useState('VALID');
  const [editNotes, setEditNotes] = useState('');
  const [editFileUrl, setEditFileUrl] = useState('');
  const [editFileName, setEditFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setNowMs(Date.now());
  }, []);

  const {
    data: doc,
    isLoading,
    isError
  } = useOfflineQuery<EmployeeDocument>({
    queryKey: ['document', id],
    queryFn: () => documentApi.getById(id),
    cacheKey: `document_${id}`
  });

  useEffect(() => {
    employeeApi
      .getAll({ limit: 500 })
      .then((res) => setEmployees(res.data || []))
      .catch(() => {});
  }, []);

  const openEditModal = () => {
    if (!doc) return;
    setEditTitle(doc.title || '');
    setEditDocType(doc.doc_type || 'CONTRACT');
    setEditDocNumber(doc.doc_number || '');
    setEditEmployeeId(doc.employee_id || '');
    setEditIssueDate(doc.issue_date ? doc.issue_date.split('T')[0] : '');
    setEditExpiryDate(doc.expiry_date ? doc.expiry_date.split('T')[0] : '');
    setEditStatus(doc.status || 'VALID');
    setEditNotes(doc.notes || '');
    setEditFileUrl(doc.file_url || '');
    setEditFileName(doc.file_url ? doc.file_url.split('/').pop() || '' : '');
    setEditModalOpen(true);
  };

  const updateMutation = useMutation({
    mutationFn: (payload: Partial<EmployeeDocument>) => documentApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document', id] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('تم تحديث بيانات المستند بنجاح');
      setEditModalOpen(false);
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'حدث خطأ أثناء التحديث');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: () => documentApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('تم حذف المستند بنجاح');
      router.push('/dashboard/documents');
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'حدث خطأ أثناء حذف المستند');
    }
  });

  const handleFileUpload = async (file: File) => {
    try {
      setUploading(true);
      const url = await employeeApi.uploadImage(file, 'documents');
      if (url) {
        setEditFileUrl(url);
        setEditFileName(file.name);
        toast.success('تم رفع الملف بنجاح');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(e.response?.data?.message || e.message || 'فشل رفع الملف');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      title: editTitle,
      doc_type: editDocType,
      doc_number: editDocNumber || undefined,
      employee_id: editEmployeeId || undefined,
      issue_date: editIssueDate || undefined,
      expiry_date: editExpiryDate || undefined,
      status: editStatus,
      notes: editNotes || undefined,
      file_url: editFileUrl || undefined
    });
  };

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`تم نسخ ${fieldName}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return {
    router,
    doc,
    isLoading,
    isError,
    origin,
    nowMs,
    lightboxOpen,
    setLightboxOpen,
    deleteModalOpen,
    setDeleteModalOpen,
    editModalOpen,
    setEditModalOpen,
    zoomLevel,
    setZoomLevel,
    rotation,
    setRotation,
    copiedField,
    editTitle,
    setEditTitle,
    editDocType,
    setEditDocType,
    editDocNumber,
    setEditDocNumber,
    editEmployeeId,
    setEditEmployeeId,
    editIssueDate,
    setEditIssueDate,
    editExpiryDate,
    setEditExpiryDate,
    editStatus,
    setEditStatus,
    editNotes,
    setEditNotes,
    editFileUrl,
    setEditFileUrl,
    editFileName,
    setEditFileName,
    uploading,
    employees,
    fileInputRef,
    openEditModal,
    handleFileUpload,
    handleSaveEdit,
    copyToClipboard,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    confirmDelete: () => deleteMutation.mutate()
  };
}
