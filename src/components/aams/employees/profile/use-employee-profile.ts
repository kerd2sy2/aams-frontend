'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { employeeApi } from '@/lib/aams/services';
import { targetWebApi } from '@/lib/aams/target-api';
import { parseEmployeeIdentifiers } from '@/lib/aams/employee-identifiers';

export function useEmployeeProfile(id: string) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'overview' | 'documents'>('overview');
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [passwordSheetOpen, setPasswordSheetOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [lastResetPassword, setLastResetPassword] = useState<string | null>(null);

  const {
    data: employee,
    isLoading,
    isError,
    error,
    refetch
  } = useOfflineQuery({
    queryKey: ['employee', id],
    queryFn: () => employeeApi.getById(id),
    cacheKey: `employee_${id}`
  });

  const isDriver = !employee?.job_role || employee.job_role === 'DRIVER';

  const { data: identifiersList = [] } = useQuery({
    queryKey: ['identifiers-performance'],
    queryFn: () => targetWebApi.listIdentifiers(),
    enabled: Boolean(employee && isDriver),
    staleTime: 60_000
  });

  const employeeIdentifiers = useMemo(() => parseEmployeeIdentifiers(employee), [employee]);

  const resetPasswordMutation = useMutation({
    mutationFn: (newPass: string) => employeeApi.resetPassword(id, newPass),
    onSuccess: () => {
      toast.success('تم تحديث كلمة مرور الموظف بنجاح');
      setLastResetPassword(newPassword || employee?.national_id || null);
      setPasswordSheetOpen(false);
      setNewPassword('');
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string } } };
      toast.error(e?.response?.data?.error || 'فشل في تحديث كلمة المرور');
    }
  });

  const toggleVerifyMutation = useMutation({
    mutationFn: (nextVerified: boolean) => employeeApi.update(id, { is_verified: nextVerified }),
    onSuccess: (_data, nextVerified) => {
      clearOfflineMemoryCache();
      queryClient.invalidateQueries({ queryKey: ['employee', id] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success(nextVerified ? 'تم توثيق حساب الموظف بنجاح' : 'تم إلغاء توثيق حساب الموظف');
    },
    onError: () => toast.error('فشل في تحديث حالة التوثيق')
  });

  const deleteMutation = useMutation({
    mutationFn: () => employeeApi.delete(id),
    onSuccess: () => {
      clearOfflineMemoryCache();
      toast.success('تم أرشفة الموظف مع الاحتفاظ بجميع طلباته وسجلاته');
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      router.push('/dashboard/employees');
    },
    onError: () => toast.error('حدث خطأ أثناء أرشفة الموظف')
  });

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success('تم النسخ');
    setTimeout(() => setCopiedField(null), 1800);
  };

  return {
    router,
    employee,
    isLoading,
    isError,
    error,
    refetch,
    isDriver,
    identifiersList,
    employeeIdentifiers,
    activeTab,
    setActiveTab,
    lightbox,
    setLightbox,
    copiedField,
    copyToClipboard,
    deleteModalOpen,
    setDeleteModalOpen,
    passwordSheetOpen,
    setPasswordSheetOpen,
    newPassword,
    setNewPassword,
    showPassword,
    setShowPassword,
    lastResetPassword,
    resetPasswordMutation,
    toggleVerifyMutation,
    deleteMutation
  };
}
