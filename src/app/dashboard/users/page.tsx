'use client';

import { Key, Plus, UserPlus } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { useUsersPage } from '@/components/aams/users/use-users-page';
import { UserStatsCards } from '@/components/aams/users/user-stats-cards';
import { UserFiltersBar } from '@/components/aams/users/user-filters-bar';
import { UserTable } from '@/components/aams/users/user-table';
import { UserFormSheet } from '@/components/aams/users/user-form-sheet';
import { UserDialogs } from '@/components/aams/users/user-dialogs';

export default function UsersPage() {
  const up = useUsersPage();

  if (!up.mounted || !up.canAccessUsers) return null;

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col space-y-6' dir='rtl'>
        {/* Top Action Header */}
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
          <Heading
            title={`المستخدمون (${up.admins.length})`}
            description='إدارة حسابات المستخدمين في النظام، تعيين الأدوار والصلاحيات وتوزيع الفروع'
          />
          <div className='flex flex-wrap items-center gap-2'>
            <DashboardLink href='/dashboard/roles'>
              <Button variant='outline' className='gap-2 shadow-xs'>
                <Key className='size-4 text-primary' />
                <span>إدارة الأدوار</span>
              </Button>
            </DashboardLink>
            <Button
              onClick={up.openPromoteDialog}
              variant='outline'
              className='gap-2 shadow-xs border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 font-semibold'
            >
              <UserPlus className='size-4 text-emerald-600' />
              <span>ترقية موظف</span>
            </Button>
            <Button onClick={up.openCreateSheet} className='gap-2 shadow-sm font-semibold'>
              <Plus className='size-4' />
              <span>إضافة مستخدم جديد</span>
            </Button>
          </div>
        </div>

        <Separator />

        {/* Stats Summary Cards */}
        <UserStatsCards stats={up.stats} />

        {/* Filters Toolbar */}
        <UserFiltersBar
          roles={up.roles}
          branches={up.branches}
          selectedRoleFilter={up.selectedRoleFilter}
          onRoleFilterChange={(v) => {
            up.setSelectedRoleFilter(v);
            up.setCurrentPage(1);
          }}
          selectedBranchFilter={up.selectedBranchFilter}
          onBranchFilterChange={(v) => {
            up.setSelectedBranchFilter(v);
            up.setCurrentPage(1);
          }}
          isLoading={up.isLoading}
          onResetAndRefresh={up.handleResetFilters}
        />

        {/* Data Table */}
        <UserTable
          isLoading={up.isLoading}
          paginatedAdmins={up.paginatedAdmins}
          filteredTotal={up.filteredAdmins.length}
          roles={up.roles}
          currentAdminId={up.currentAdmin?.id}
          hasActiveFilters={Boolean(
            up.searchQuery || up.selectedRoleFilter !== 'ALL' || up.selectedBranchFilter !== 'ALL'
          )}
          currentPage={up.currentPage}
          pageSize={up.pageSize}
          totalPages={up.totalPages}
          onPageChange={up.setCurrentPage}
          onPageSizeChange={(size) => {
            up.setPageSize(size);
            up.setCurrentPage(1);
          }}
          onEdit={up.openEditSheet}
          onManagePermissions={up.openPermModal}
          onManageRoles={() => up.router.push('/dashboard/roles')}
          onDelete={up.setDeleteTarget}
        />

        {/* Slide-over Sheet for Create / Edit User */}
        <UserFormSheet
          open={up.sheetOpen}
          onOpenChange={up.setSheetOpen}
          editingUser={up.editingUser}
          formData={up.formData}
          onFormDataChange={up.setFormData}
          showPassword={up.showPassword}
          onTogglePassword={() => up.setShowPassword(!up.showPassword)}
          roles={up.roles}
          branches={up.branches}
          isPending={up.isFormPending}
          onSubmit={up.handleSubmit}
        />

        {/* Delete, Promote, and Permissions Dialogs */}
        <UserDialogs
          deleteTarget={up.deleteTarget}
          onCloseDelete={() => up.setDeleteTarget(null)}
          onConfirmDelete={(id) => up.deleteMutation.mutate(id)}
          isDeleting={up.deleteMutation.isPending}
          promoteOpen={up.promoteOpen}
          onPromoteOpenChange={up.setPromoteOpen}
          onPromoteSubmit={up.handlePromoteSubmit}
          isPromoting={up.promoteMutation.isPending}
          employeeList={up.employeeList}
          isEmployeesLoading={up.isEmployeesLoading}
          selectedEmployeeId={up.selectedEmployeeId}
          onSelectEmployee={(idStr, emp) => {
            up.setSelectedEmployeeId(idStr);
            const found = emp || up.employeeList.find((e) => e.id === idStr);
            if (found) {
              if (found.phone) up.setPromotePhone(found.phone);
              const empBranchId = (found as { branch_id?: string }).branch_id;
              if (empBranchId) up.setPromoteBranchId(empBranchId);
            }
          }}
          promoteRole={up.promoteRole}
          promoteRoleId={up.promoteRoleId}
          onSelectPromoteRole={(roleStr) => {
            const matched = up.roles.find((r) => r.id === roleStr || r.name === roleStr);
            if (matched) {
              up.setPromoteRoleId(matched.id);
              up.setPromoteRole(matched.name);
            } else {
              up.setPromoteRole(roleStr);
            }
          }}
          promoteBranchId={up.promoteBranchId}
          onPromoteBranchChange={up.setPromoteBranchId}
          promotePhone={up.promotePhone}
          onPromotePhoneChange={up.setPromotePhone}
          roles={up.roles}
          branches={up.branches}
          permModalUser={up.permModalUser}
          onClosePermModal={() => up.setPermModalUser(null)}
          selectedPerms={up.selectedPerms}
          onSelectedPermsChange={up.setSelectedPerms}
          onSavePerms={(id, permissions) => up.savePermsMutation.mutate({ id, permissions })}
          isSavingPerms={up.savePermsMutation.isPending}
        />
      </div>
    </PageContainer>
  );
}
