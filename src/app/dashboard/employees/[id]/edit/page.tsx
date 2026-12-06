'use client';

import { use } from 'react';
import { FormSkeleton } from '@/components/aams/skeletons';
import PageContainer from '@/components/layout/page-container';
import { useEmployeeEdit } from '@/components/aams/employees/edit/use-employee-edit';
import { EditHeaderBar } from '@/components/aams/employees/edit/edit-header-bar';
import { EditBasicTab } from '@/components/aams/employees/edit/edit-basic-tab';
import { EditOperationsTab } from '@/components/aams/employees/edit/edit-operations-tab';
import {
  EditDocumentLightbox,
  EditDocumentsTab
} from '@/components/aams/employees/edit/edit-documents-tab';

export default function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const state = useEmployeeEdit(id);

  if (state.isLoading) {
    return (
      <PageContainer>
        <FormSkeleton />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <form
        onSubmit={state.handleSubmit(state.onSubmit)}
        className='flex w-full flex-col gap-4'
        dir='rtl'
      >
        <EditHeaderBar
          employee={state.employee}
          jobRoleLabel={state.jobRoleLabel}
          branchId={state.branchId}
          branchLabel={state.branchLabel}
          personalImage={state.personalImage}
          uploadingAvatar={state.uploadingAvatar}
          avatarInputRef={state.avatarInputRef}
          tabs={state.tabs}
          activeTab={state.activeTab}
          saving={state.saving}
          onBack={() => state.router.push(`/dashboard/employees/${id}`)}
          onAvatarUpload={state.handleAvatarUpload}
          onChangeTab={state.setActiveTab}
        />

        <EditBasicTab
          visible={state.activeTab === 'basic'}
          register={state.register}
          errors={state.errors}
          nationality={state.nationality}
          onChangeNationality={state.setNationality}
          jobRole={state.jobRole}
          jobRoleLabel={state.jobRoleLabel}
          onChangeJobRole={state.setJobRole}
          branchId={state.branchId}
          branchLabel={state.branchLabel}
          branches={state.branches}
          onChangeBranchId={state.setBranchId}
          rolesList={state.rolesList}
          selectedRoleId={state.selectedRoleId}
          adminRoleObj={state.adminRoleObj}
          adminRoleLabel={state.adminRoleLabel}
          onChangeSelectedRoleId={state.setSelectedRoleId}
          dateOfBirth={state.dateOfBirth}
          onChangeDateOfBirth={state.setDateOfBirth}
          iqamaExpirationDate={state.iqamaExpirationDate}
          onChangeIqamaExpirationDate={state.setIqamaExpirationDate}
          licenseExpirationDate={state.licenseExpirationDate}
          onChangeLicenseExpirationDate={state.setLicenseExpirationDate}
        />

        {state.isDriver && (
          <EditOperationsTab
            id={id}
            visible={state.activeTab === 'operations'}
            register={state.register}
            setValue={state.setValue}
            workStatus={state.workStatus}
            onChangeWorkStatus={state.setWorkStatus}
            shift={state.shift}
            onChangeShift={state.setShift}
            applicationType={state.applicationType}
            onChangeApplicationType={state.setApplicationType}
            assignedIdentifiers={state.assignedIdentifiers}
            setAssignedIdentifiers={state.setAssignedIdentifiers}
            allIdentifiers={state.allIdentifiers}
            isManualVehicle={state.isManualVehicle}
            onToggleManualVehicle={() => {
              state.setIsManualVehicle(!state.isManualVehicle);
              if (!state.isManualVehicle) state.setSelectedVehiclePlate('');
            }}
            vehiclesList={state.vehiclesList}
            isVehiclesLoading={state.isVehiclesLoading}
            selectedVehiclePlate={state.selectedVehiclePlate}
            onChangeSelectedVehiclePlate={state.setSelectedVehiclePlate}
            selectedVehicleObj={state.selectedVehicleObj}
            vehicleType={state.vehicleType}
            onChangeVehicleType={state.setVehicleType}
            onChangeVehicleRegistrationImage={state.setVehicleRegistrationImage}
          />
        )}

        <EditDocumentsTab
          visible={state.activeTab === 'documents'}
          isDriver={state.isDriver}
          scanningDoc={state.scanningDoc}
          nationalIdImage={state.nationalIdImage}
          drivingLicenseImage={state.drivingLicenseImage}
          onChangeNationalIdImage={(url) => {
            state.setNationalIdImage(url);
            if (url) state.handleScanDocument(url, 'iqama');
          }}
          onChangeDrivingLicenseImage={(url) => {
            state.setDrivingLicenseImage(url);
            if (url) state.handleScanDocument(url, 'license');
          }}
          onPreview={(src, alt) => state.setLightbox({ src, alt })}
        />
      </form>

      <EditDocumentLightbox lightbox={state.lightbox} onClose={() => state.setLightbox(null)} />
    </PageContainer>
  );
}
