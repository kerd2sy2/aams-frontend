'use client';

import { useEffect, useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { roleApi } from '@/lib/aams/services';
import { PERMISSION_GROUPS, hasPermission, isExecutiveAdmin } from '@/lib/aams/permissions';
import { getAdminUser } from '@/lib/aams/auth';
import type { Role, PermissionGroup } from '@/types/aams';
import { RolesStatsCards } from '@/components/aams/roles/roles-stats-cards';
import { RoleCard } from '@/components/aams/roles/role-card';
import {
  CreateRoleDialog,
  DeleteRoleDialog,
  EditRoleDialog
} from '@/components/aams/roles/role-form-dialogs';

function getErrorMessage(err: unknown): string {
  const e = err as {
    response?: { data?: { error?: string; details?: string } };
    message?: string;
  };
  return (
    e?.response?.data?.error || e?.response?.data?.details || e?.message || 'حدث خطأ غير متوقع'
  );
}

export default function RolesPage() {
  const queryClient = useQueryClient();
  const [canManageRoles, setCanManageRoles] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [searchQuery] = usePageSearch('ابحث في الأدوار والمسميات الوظيفية...');

  // Create form state
  const [newName, setNewName] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPermissions, setNewPermissions] = useState<string[]>([]);

  // Edit form state
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPermissions, setEditPermissions] = useState<string[]>([]);

  useEffect(() => {
    const currentAdmin = getAdminUser();
    setCanManageRoles(
      isExecutiveAdmin(currentAdmin) || hasPermission('roles.manage', currentAdmin)
    );
  }, []);

  const { data: roles = [], isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: () => roleApi.getAll()
  });

  const allPermissionKeys = useMemo(
    () => PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.key)),
    []
  );

  const resetCreateForm = () => {
    setNewName('');
    setNewDisplayName('');
    setNewDescription('');
    setNewPermissions([]);
  };

  const createMutation = useMutation({
    mutationFn: (data: {
      name: string;
      display_name: string;
      description?: string;
      permissions: string[];
    }) => roleApi.create(data),
    onSuccess: () => {
      toast.success('تم إنشاء الدور بنجاح');
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setCreateOpen(false);
      resetCreateForm();
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const updateMutation = useMutation({
    mutationFn: (data: {
      id: string;
      display_name?: string;
      description?: string;
      permissions?: string[];
    }) =>
      roleApi.update(data.id, {
        display_name: data.display_name,
        description: data.description,
        permissions: data.permissions
      }),
    onSuccess: () => {
      toast.success('تم تحديث الدور بنجاح');
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setEditOpen(false);
      setEditingRole(null);
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => roleApi.delete(id),
    onSuccess: () => {
      toast.success('تم حذف الدور بنجاح');
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const handleOpenEdit = (role: Role) => {
    setEditingRole(role);
    setEditDisplayName(role.display_name);
    setEditDescription(role.description || '');
    setEditPermissions(role.permissions || []);
    setEditOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDisplayName.trim()) {
      toast.error('يرجى كتابة اسم الدور والمعرف البرمجي');
      return;
    }
    createMutation.mutate({
      name: newName.trim(),
      display_name: newDisplayName.trim(),
      description: newDescription.trim() || undefined,
      permissions: newPermissions
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole) return;
    if (!editDisplayName.trim()) {
      toast.error('اسم الدور مطلوب');
      return;
    }
    updateMutation.mutate({
      id: editingRole.id,
      display_name: editDisplayName.trim(),
      description: editDescription.trim(),
      permissions: editPermissions
    });
  };

  const togglePermissionInList = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    key: string
  ) => {
    setter((prev) => (prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]));
  };

  const toggleGroupInList = (
    current: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    group: PermissionGroup
  ) => {
    const groupKeys = group.permissions.map((p) => p.key);
    const allSelected = groupKeys.every((k) => current.includes(k));
    if (allSelected) {
      setter((prev) => prev.filter((p) => !groupKeys.includes(p)));
    } else {
      setter((prev) => Array.from(new Set([...prev, ...groupKeys])));
    }
  };

  const filteredRoles = useMemo(() => {
    if (!searchQuery.trim()) return roles;
    return roles.filter((r) => smartMatch(searchQuery, r.display_name, r.name, r.description));
  }, [roles, searchQuery]);

  const stats = useMemo(() => {
    const total = roles.length;
    const system = roles.filter((r) => r.is_system).length;
    const custom = total - system;
    return { total, system, custom };
  }, [roles]);

  return (
    <PageContainer
      pageTitle='الأدوار والصلاحيات'
      pageDescription='تحديد وتخصيص صلاحيات المستخدمين والمشرفين والمحاسبة والـ HR في النظام'
    >
      <div className='flex flex-col gap-6'>
        <RolesStatsCards
          total={stats.total}
          system={stats.system}
          custom={stats.custom}
          totalPermissionsCount={allPermissionKeys.length}
        />

        {canManageRoles && (
          <div className='flex justify-end'>
            <Button
              variant='brand'
              onClick={() => {
                resetCreateForm();
                setCreateOpen(true);
              }}
              className='gap-2 font-bold'
            >
              <Icons.plus className='size-4' />
              <span>إضافة دور جديد</span>
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className='flex min-h-[300px] items-center justify-center'>
            <Icons.spinner className='text-primary size-8 animate-spin' />
          </div>
        ) : filteredRoles.length === 0 ? (
          <Card className='flex min-h-[250px] flex-col items-center justify-center p-8 text-center'>
            <Icons.shieldAlert className='text-muted-foreground mb-3 size-12 opacity-40' />
            <CardTitle className='text-lg'>لم يتم العثور على أي أدوار</CardTitle>
            <CardDescription className='mt-1'>
              {searchQuery ? 'لا توجد نتائج تطابق بحثك' : 'ابدأ بإضافة أول دور مخصص للنظام'}
            </CardDescription>
            {canManageRoles && (
              <Button onClick={() => setCreateOpen(true)} variant='outline' className='mt-4 gap-2'>
                <Icons.plus className='size-4' />
                <span>إضافة دور جديد</span>
              </Button>
            )}
          </Card>
        ) : (
          <div className='grid gap-5 md:grid-cols-2 xl:grid-cols-3'>
            {filteredRoles.map((role) => (
              <RoleCard
                key={role.id}
                role={role}
                totalPermissionsCount={allPermissionKeys.length}
                onEdit={handleOpenEdit}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        )}

        <CreateRoleDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          name={newName}
          onNameChange={setNewName}
          displayName={newDisplayName}
          onDisplayNameChange={setNewDisplayName}
          description={newDescription}
          onDescriptionChange={setNewDescription}
          permissions={newPermissions}
          allPermissionKeys={allPermissionKeys}
          onSetPermissions={setNewPermissions}
          onTogglePermission={(key) => togglePermissionInList(setNewPermissions, key)}
          onToggleGroup={(group) => toggleGroupInList(newPermissions, setNewPermissions, group)}
          isPending={createMutation.isPending}
          onSubmit={handleCreateSubmit}
        />

        <EditRoleDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          editingRole={editingRole}
          displayName={editDisplayName}
          onDisplayNameChange={setEditDisplayName}
          description={editDescription}
          onDescriptionChange={setEditDescription}
          permissions={editPermissions}
          allPermissionKeys={allPermissionKeys}
          onSetPermissions={setEditPermissions}
          onTogglePermission={(key) => togglePermissionInList(setEditPermissions, key)}
          onToggleGroup={(group) => toggleGroupInList(editPermissions, setEditPermissions, group)}
          isPending={updateMutation.isPending}
          onSubmit={handleEditSubmit}
        />

        <DeleteRoleDialog
          deleteTarget={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          isPending={deleteMutation.isPending}
          onConfirm={(id) => deleteMutation.mutate(id)}
        />
      </div>
    </PageContainer>
  );
}
