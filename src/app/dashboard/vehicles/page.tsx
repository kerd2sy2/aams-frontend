'use client';

import { motion } from 'motion/react';
import { Bike, Plus } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useVehiclesPage } from '@/components/aams/vehicles/use-vehicles-page';
import { VehicleKpiCards } from '@/components/aams/vehicles/vehicle-kpi-cards';
import { VehicleListView } from '@/components/aams/vehicles/vehicle-list-view';
import { VehicleCreateSheet } from '@/components/aams/vehicles/vehicle-create-sheet';
import { VehicleEditSheet } from '@/components/aams/vehicles/vehicle-edit-sheet';
import { VehicleDialogs } from '@/components/aams/vehicles/vehicle-dialogs';

export default function VehiclesPage() {
  const vp = useVehiclesPage();

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col gap-5' dir='rtl'>
        {/* Clean Minimal Page Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <div className='flex size-10 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Bike className='size-5' strokeWidth={2.2} />
            </div>
            <div>
              <h1 className='text-lg font-black tracking-tight text-foreground'>المركبات</h1>
              <p className='text-xs font-medium text-muted-foreground'>
                إدارة الأسطول، اللوحات، العدادات، ومواعيد غيار الزيت
              </p>
            </div>

            {vp.branches.length > 0 && (
              <div className='ms-1 inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
                <button
                  type='button'
                  onClick={() => vp.setBranchFilter('all')}
                  className={cn(
                    'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                    vp.branchFilter === 'all'
                      ? 'text-white dark:text-[#141416]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {vp.branchFilter === 'all' && (
                    <motion.span
                      layoutId='vehicles-branch-pill'
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                    />
                  )}
                  <span className='relative z-10'>كل الفروع</span>
                </button>
                {vp.branches.map((b) => {
                  const active = vp.branchFilter === b.id;
                  return (
                    <button
                      key={b.id}
                      type='button'
                      onClick={() => vp.setBranchFilter(b.id)}
                      className={cn(
                        'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                        active
                          ? 'text-white dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId='vehicles-branch-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                        />
                      )}
                      <span className='relative z-10'>{b.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Button
            variant='brand'
            onClick={vp.handleOpenCreate}
            className='h-9 gap-1.5 rounded-full px-4 text-xs font-extrabold'
          >
            <Plus className='size-4' />
            <span>إضافة دباب</span>
          </Button>
        </div>

        {/* 4 Clean Corbel Bento KPI Cards */}
        <VehicleKpiCards
          kpiStats={vp.kpiStats}
          statusFilter={vp.statusFilter}
          onSelectStatus={vp.setStatusFilter}
        />

        {/* Main Unified Vehicles Card */}
        <VehicleListView
          isLoading={vp.isLoading}
          kpiStats={vp.kpiStats}
          statusFilter={vp.statusFilter}
          onStatusFilterChange={vp.setStatusFilter}
          viewMode={vp.viewMode}
          onViewModeChange={vp.setViewMode}
          filteredCount={vp.filteredVehicles.length}
          paginatedVehicles={vp.paginatedVehicles}
          page={vp.page}
          totalPages={vp.totalPages}
          onPageChange={vp.setPage}
          getBranchName={vp.getBranchName}
          getAssignedEmployees={vp.getAssignedEmployees}
          onOilChange={vp.setOilChangingVehicle}
          onPreviewRegistration={vp.handlePreviewRegistration}
          onEdit={vp.handleOpenEdit}
          onDelete={vp.setDeleteTarget}
        />
      </div>

      {/* Create Vehicle Sheet */}
      <VehicleCreateSheet
        open={vp.isCreateOpen}
        onOpenChange={vp.setIsCreateOpen}
        onSubmit={vp.handleSubmitCreate}
        isPending={vp.createMutation.isPending}
        branches={vp.branches}
        employees={vp.employees}
        form={vp.form}
      />

      {/* Edit Vehicle Sheet */}
      <VehicleEditSheet
        vehicle={vp.editingVehicle}
        onClose={() => vp.setEditingVehicle(null)}
        onSubmit={vp.handleSubmitEdit}
        isPending={vp.updateMutation.isPending}
        branches={vp.branches}
        employees={vp.employees}
        form={vp.form}
      />

      {/* Confirmation & Preview Dialogs */}
      <VehicleDialogs
        deleteTarget={vp.deleteTarget}
        onCloseDelete={() => vp.setDeleteTarget(null)}
        onConfirmDelete={(id) => vp.deleteMutation.mutate(id)}
        isDeleting={vp.deleteMutation.isPending}
        oilChangingVehicle={vp.oilChangingVehicle}
        onCloseOilChange={() => vp.setOilChangingVehicle(null)}
        onConfirmOilChange={(id) => vp.oilChangeMutation.mutate(id)}
        isRecordingOilChange={vp.oilChangeMutation.isPending}
        previewImage={vp.previewImage}
        onClosePreview={() => vp.setPreviewImage(null)}
        previewFallbackTried={vp.previewFallbackTried}
        onPreviewFallbackTried={() => vp.setPreviewFallbackTried(true)}
        previewLoadError={vp.previewLoadError}
        onPreviewLoadError={() => vp.setPreviewLoadError(true)}
      />
    </PageContainer>
  );
}
