'use client';

import { Users } from 'lucide-react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import PageContainer from '@/components/layout/page-container';
import { useLocale } from '@/components/layout/locale-provider';
import { Icons } from '@/components/icons';
import { TableSkeleton } from '@/components/aams/skeletons';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useEmployeesList } from '@/components/aams/employees/list/use-employees-list';
import { EmployeeListFilters } from '@/components/aams/employees/list/employee-list-filters';
import { EmployeeGroupSection } from '@/components/aams/employees/list/employee-group-section';
import { EmployeeListDialogs } from '@/components/aams/employees/list/employee-list-dialogs';

export default function EmployeesPage() {
  const { dir } = useLocale();
  const state = useEmployeesList();

  return (
    <PageContainer
      pageTitle='الموظفون والمناديب'
      pageHeaderAction={
        <DashboardLink
          href='/dashboard/employees/new'
          className={cn(
            buttonVariants({ variant: 'brand', size: 'default' }),
            'h-10 gap-1.5 rounded-xl font-bold'
          )}
        >
          <Icons.add className='size-4' />
          إضافة موظف
        </DashboardLink>
      }
    >
      <div className='flex flex-col gap-3.5' dir={dir}>
        <EmployeeListFilters
          branchesList={state.branchesList}
          branchCounts={state.branchCounts}
          unavailableCount={state.summary.unavailable}
          selectedBranch={state.selectedBranch}
          selectedDept={state.selectedDept}
          statusFilter={state.statusFilter}
          onResetAll={() => {
            state.setSelectedBranch('ALL');
            state.setSelectedDept('ALL');
            state.setStatusFilter('ALL');
          }}
          onSelectBranch={(branchId) => {
            state.setSelectedBranch(branchId);
            state.setStatusFilter('ALL');
          }}
          onToggleStatus={(status) =>
            state.setStatusFilter(state.statusFilter === status ? 'ALL' : status)
          }
        />

        {state.isLoading ? (
          <TableSkeleton rows={8} />
        ) : state.branchGroups.length === 0 ? (
          <div className='flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-14 text-center'>
            <Users className='text-muted-foreground/40 mb-2 size-8' />
            <p className='text-sm font-bold text-muted-foreground'>لا يوجد موظفون مطابقون للفلتر</p>
          </div>
        ) : (
          <div className='flex flex-col gap-4'>
            {state.branchGroups.map((group, groupIdx) => (
              <EmployeeGroupSection
                key={group.id}
                group={group}
                groupIdx={groupIdx}
                isCollapsed={Boolean(state.collapsedGroups[group.id])}
                highlightedEmployeeId={state.highlightedEmployeeId}
                search={state.search}
                rolesList={state.rolesList}
                identifiersList={state.identifiersList}
                onToggleGroup={state.toggleGroup}
                onOpenPermissionSheet={state.openPermissionSheet}
                onSelectDeleteTarget={state.setDeleteTarget}
              />
            ))}
          </div>
        )}
      </div>

      <EmployeeListDialogs
        dir={dir}
        rolesList={state.rolesList}
        permissionTarget={state.permissionTarget}
        modalJobRole={state.modalJobRole}
        modalRoleId={state.modalRoleId}
        isUpdatingRole={state.updateRoleMutation.isPending}
        onClosePermission={() => state.setPermissionTarget(null)}
        onChangeJobRole={state.setModalJobRole}
        onChangeRoleId={state.setModalRoleId}
        onSaveRole={() => {
          if (state.permissionTarget) {
            state.updateRoleMutation.mutate({
              emp: state.permissionTarget,
              jobRole: state.modalJobRole,
              roleId: state.modalRoleId
            });
          }
        }}
        deleteTarget={state.deleteTarget}
        isDeleting={state.deleteMutation.isPending}
        onCloseDelete={() => state.setDeleteTarget(null)}
        onConfirmDelete={() => {
          if (state.deleteTarget) state.deleteMutation.mutate(state.deleteTarget.id);
        }}
      />
    </PageContainer>
  );
}
