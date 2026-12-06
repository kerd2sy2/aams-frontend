'use client';

import { use } from 'react';
import { DetailSkeleton } from '@/components/aams/skeletons';
import { Button } from '@/components/ui/button';
import PageContainer from '@/components/layout/page-container';
import { getWhatsAppURL } from '@/lib/utils';
import { useEmployeeProfile } from '@/components/aams/employees/profile/use-employee-profile';
import { ProfileHeader } from '@/components/aams/employees/profile/profile-header';
import { ProfileOverviewTab } from '@/components/aams/employees/profile/profile-overview-tab';
import { ProfileDocumentsTab } from '@/components/aams/employees/profile/profile-documents-tab';
import { ProfileDialogs } from '@/components/aams/employees/profile/profile-dialogs';

export default function EmployeeDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const state = useEmployeeProfile(id);

  if (state.isLoading) {
    return (
      <PageContainer>
        <DetailSkeleton />
      </PageContainer>
    );
  }

  if (state.isError || !state.employee || !state.employee.id) {
    const e = state.error as { response?: { data?: { error?: string } }; message?: string } | null;
    const errorMsg = e?.response?.data?.error || e?.message || 'الموظف غير موجود أو متعذر التحميل';
    return (
      <PageContainer>
        <div className='space-y-4 p-8 text-center' dir='rtl'>
          <p className='text-base font-bold text-destructive'>{errorMsg}</p>
          <div className='flex items-center justify-center gap-2'>
            <Button variant='outline' onClick={() => state.refetch()}>
              إعادة المحاولة
            </Button>
            <Button onClick={() => state.router.push('/dashboard/employees')}>
              العودة لقائمة الموظفين
            </Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  const employee = state.employee;
  const empPhone = employee.phone || employee.employee_number || '';
  const waUrl = empPhone ? getWhatsAppURL(empPhone) || null : null;

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-4' dir='rtl'>
        <ProfileHeader
          id={id}
          employee={employee}
          isDriver={state.isDriver}
          personalImg={employee.personal_image || ''}
          waUrl={waUrl}
          activeTab={state.activeTab}
          lastResetPassword={state.lastResetPassword}
          copiedField={state.copiedField}
          isTogglingVerify={state.toggleVerifyMutation.isPending}
          onBack={() => state.router.push('/dashboard/employees')}
          onToggleVerify={() => state.toggleVerifyMutation.mutate(!Boolean(employee.is_verified))}
          onOpenPasswordSheet={() => state.setPasswordSheetOpen(true)}
          onOpenDeleteModal={() => state.setDeleteModalOpen(true)}
          onOpenLightbox={(src, alt) => state.setLightbox({ src, alt })}
          onChangeTab={state.setActiveTab}
          onCopy={state.copyToClipboard}
        />

        {state.activeTab === 'overview' && (
          <ProfileOverviewTab
            employee={employee}
            isDriver={state.isDriver}
            empPhone={empPhone}
            employeeIdentifiers={state.employeeIdentifiers}
            identifiersList={state.identifiersList}
            copiedField={state.copiedField}
            onCopy={state.copyToClipboard}
          />
        )}

        {state.activeTab === 'documents' && (
          <ProfileDocumentsTab
            employee={employee}
            isDriver={state.isDriver}
            onOpenLightbox={(src, alt) => state.setLightbox({ src, alt })}
          />
        )}
      </div>

      <ProfileDialogs
        employee={employee}
        passwordSheetOpen={state.passwordSheetOpen}
        onPasswordSheetOpenChange={state.setPasswordSheetOpen}
        newPassword={state.newPassword}
        onNewPasswordChange={state.setNewPassword}
        showPassword={state.showPassword}
        onToggleShowPassword={() => state.setShowPassword((v) => !v)}
        isResettingPassword={state.resetPasswordMutation.isPending}
        onSavePassword={() => state.resetPasswordMutation.mutate(state.newPassword.trim())}
        deleteModalOpen={state.deleteModalOpen}
        onDeleteModalOpenChange={state.setDeleteModalOpen}
        isDeleting={state.deleteMutation.isPending}
        onConfirmDelete={() => state.deleteMutation.mutate()}
        lightbox={state.lightbox}
        onCloseLightbox={() => state.setLightbox(null)}
      />
    </PageContainer>
  );
}
