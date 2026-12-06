'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { getAdminUser } from '@/lib/aams/auth';
import { hasPermission, isExecutiveAdmin } from '@/lib/aams/permissions';
import { adminApi, roleApi, branchApi, employeeApi } from '@/lib/aams/services';
import type { Admin, Employee } from '@/types/aams';
import {
  extractInitialUserPermissions,
  getErrorMessage,
  getRoleDisplayName,
  type UserFormData,
  type UserStats
} from './user-helpers';

export function useUsersPage() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Admin | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Admin | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = usePageSearch(
    'ابحث في المستخدمين بالاسم، البريد، أو الهاتف...'
  );
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('ALL');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form states
  const [formData, setFormData] = useState<UserFormData>({
    name: '',
    email: '',
    username: '',
    phone: '',
    password: '',
    roleId: '',
    branchId: ''
  });

  // Promote Employee Dialog States
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [promoteRole, setPromoteRole] = useState('SUPERVISOR');
  const [promoteRoleId, setPromoteRoleId] = useState('');
  const [promoteBranchId, setPromoteBranchId] = useState('');
  const [promotePhone, setPromotePhone] = useState('');

  // Permissions Management Dialog States
  const [permModalUser, setPermModalUser] = useState<Admin | null>(null);
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentAdmin = getAdminUser();
  const isSuperOrAdmin = isExecutiveAdmin(currentAdmin);
  const canAccessUsers = isSuperOrAdmin || hasPermission('users.manage', currentAdmin);

  const {
    data: admins = [],
    isLoading,
    refetch
  } = useQuery({
    queryKey: ['users'],
    queryFn: () => adminApi.getAll(),
    enabled: mounted && canAccessUsers
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['roles'],
    queryFn: () => roleApi.getAll(),
    enabled: mounted && canAccessUsers
  });

  const { data: branches = [] } = useQuery({
    queryKey: ['branches'],
    queryFn: () => branchApi.getAll(),
    enabled: mounted && canAccessUsers
  });

  useEffect(() => {
    if (mounted && !canAccessUsers) {
      router.replace('/dashboard');
    }
  }, [mounted, canAccessUsers, router]);

  const resetForm = () => {
    const defaultRole = roles.find((r) => r.name === 'SUPERVISOR') || roles[0];
    setFormData({
      name: '',
      email: '',
      username: '',
      phone: '',
      password: '',
      roleId: defaultRole?.id || '',
      branchId: ''
    });
    setEditingUser(null);
    setShowPassword(false);
  };

  const openCreateSheet = () => {
    resetForm();
    setSheetOpen(true);
  };

  const openEditSheet = (admin: Admin) => {
    setEditingUser(admin);
    let matchedRoleId = admin.role_id || '';
    if (!matchedRoleId) {
      const matchedRole = roles.find(
        (r) => r.name.toUpperCase() === (admin.role || '').toUpperCase()
      );
      matchedRoleId = matchedRole ? matchedRole.id : roles[0]?.id || '';
    }

    setFormData({
      name: admin.name || '',
      email: admin.email || '',
      username: admin.username || '',
      phone: admin.phone || '',
      password: '',
      roleId: matchedRoleId,
      branchId: admin.branch_id || ''
    });
    setShowPassword(false);
    setSheetOpen(true);
  };

  const openPromoteDialog = () => {
    setSelectedEmployeeId('');
    setPromotePhone('');
    setPromoteRole('SUPERVISOR');
    setPromoteRoleId('');
    setPromoteBranchId('');
    setPromoteOpen(true);
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: {
      name: string;
      email: string;
      username: string;
      phone?: string;
      password: string;
      role: string;
      role_id?: string;
      branch_id?: string;
      permissions?: string[];
    }) => adminApi.create(data),
    onSuccess: () => {
      toast.success('تم إضافة المستخدم بنجاح');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setSheetOpen(false);
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const updateMutation = useMutation({
    mutationFn: (data: {
      id: string;
      name?: string;
      email?: string;
      phone?: string;
      role?: string;
      role_id?: string;
      branch_id?: string;
      clear_branch?: boolean;
      password?: string;
      permissions?: string[];
    }) =>
      adminApi.update(data.id, {
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role,
        role_id: data.role_id,
        branch_id: data.branch_id || undefined,
        clear_branch: data.clear_branch,
        permissions: data.permissions,
        password: data.password || undefined
      }),
    onSuccess: () => {
      toast.success('تم تعديل بيانات المستخدم بنجاح');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setSheetOpen(false);
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  // Promote Employee Query & Mutation
  const { data: employeesData, isLoading: isEmployeesLoading } = useQuery({
    queryKey: ['employees-for-promote'],
    queryFn: () => employeeApi.getAll({ limit: 200 }),
    enabled: promoteOpen
  });

  const employeeList: Employee[] = useMemo(() => {
    if (!employeesData) return [];
    if (Array.isArray(employeesData)) return employeesData;
    const maybeWrapped = employeesData as { data?: Employee[] };
    if (Array.isArray(maybeWrapped.data)) return maybeWrapped.data;
    return [];
  }, [employeesData]);

  const promoteMutation = useMutation({
    mutationFn: (data: {
      employee_id: string;
      role: string;
      role_id?: string;
      branch_id?: string;
      phone?: string;
      permissions?: string[];
    }) => adminApi.promote(data),
    onSuccess: () => {
      toast.success(
        'تم ترقية الموظف وربط حسابه بنجاح. كلمة المرور الأولية هي آخر 4 أرقام من الجوال.'
      );
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setPromoteOpen(false);
      setSelectedEmployeeId('');
      setPromotePhone('');
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  // Permission Management Mutation & Helpers
  const savePermsMutation = useMutation({
    mutationFn: (data: { id: string; permissions: string[] }) => {
      let perms = Array.isArray(data.permissions) ? data.permissions : [];
      // If granular permissions are configured, strip '*' wildcard so it doesn't bypass revocations
      if (perms.length > 1 && perms.includes('*')) {
        perms = perms.filter((p) => p !== '*');
      }
      return adminApi.update(data.id, { permissions: perms });
    },
    onSuccess: () => {
      toast.success('تم حفظ الصلاحيات المخصصة للمستخدم بنجاح');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setPermModalUser(null);
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const openPermModal = (user: Admin) => {
    setPermModalUser(user);
    setSelectedPerms(extractInitialUserPermissions(user));
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.delete(id),
    onSuccess: () => {
      toast.success('تم حذف المستخدم بنجاح');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err))
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      (!editingUser && !formData.username.trim())
    ) {
      toast.error('يرجى تعبئة الحقول الأساسية المطلوبة');
      return;
    }

    if (!editingUser && !formData.password) {
      toast.error('يرجى إدخال كلمة المرور للمستخدم الجديد');
      return;
    }

    const selectedRole = roles.find((r) => r.id === formData.roleId);

    if (editingUser) {
      updateMutation.mutate({
        id: editingUser.id,
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        role: selectedRole ? selectedRole.name : undefined,
        role_id: formData.roleId || undefined,
        branch_id: formData.branchId || undefined,
        clear_branch: !formData.branchId || formData.branchId === 'NONE',
        password: formData.password.trim() || undefined
      });
    } else {
      createMutation.mutate({
        name: formData.name.trim(),
        email: formData.email.trim(),
        username: formData.username.trim(),
        phone: formData.phone.trim() || undefined,
        password: formData.password,
        role: selectedRole ? selectedRole.name : 'SUPERVISOR',
        role_id: formData.roleId || undefined,
        branch_id: formData.branchId || undefined
      });
    }
  };

  const handlePromoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId) {
      toast.error('يرجى اختيار الموظف المراد ترقيته');
      return;
    }
    const matchedRole = roles.find((r) => r.id === promoteRoleId);
    promoteMutation.mutate({
      employee_id: selectedEmployeeId,
      role: matchedRole ? matchedRole.name : promoteRole,
      role_id: promoteRoleId || undefined,
      branch_id: promoteBranchId || undefined,
      phone: promotePhone.trim() || undefined
    });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedRoleFilter('ALL');
    setSelectedBranchFilter('ALL');
    setCurrentPage(1);
    refetch();
  };

  // KPIs
  const stats: UserStats = useMemo(() => {
    const total = admins.length;
    const superAdmins = admins.filter((a) => a.role === 'ADMIN' || a.role === 'SUPER_ADMIN').length;
    const supervisors = admins.filter((a) => a.role === 'SUPERVISOR').length;
    const branchCount = new Set(admins.map((a) => a.branch_id).filter(Boolean)).size;
    return { total, superAdmins, supervisors, branchCount };
  }, [admins]);

  // Filtered and Paginated data
  const filteredAdmins = useMemo(() => {
    return admins.filter((admin) => {
      if (selectedRoleFilter !== 'ALL') {
        const matchesRoleId = admin.role_id === selectedRoleFilter;
        const matchesRoleName = admin.role === selectedRoleFilter;
        if (!matchesRoleId && !matchesRoleName) return false;
      }

      if (selectedBranchFilter !== 'ALL') {
        if (selectedBranchFilter === 'HEADQUARTERS' && admin.branch_id) return false;
        if (selectedBranchFilter !== 'HEADQUARTERS' && admin.branch_id !== selectedBranchFilter)
          return false;
      }

      if (searchQuery.trim()) {
        return smartMatch(
          searchQuery,
          admin.name,
          admin.email,
          admin.username,
          admin.phone,
          getRoleDisplayName(admin, roles)
        );
      }

      return true;
    });
  }, [admins, selectedRoleFilter, selectedBranchFilter, searchQuery, roles]);

  const totalPages = Math.max(1, Math.ceil(filteredAdmins.length / pageSize));
  const paginatedAdmins = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAdmins.slice(start, start + pageSize);
  }, [filteredAdmins, currentPage, pageSize]);

  const isFormPending = createMutation.isPending || updateMutation.isPending;

  return {
    router,
    mounted,
    canAccessUsers,
    currentAdmin,
    admins,
    roles,
    branches,
    isLoading,
    stats,
    searchQuery,
    selectedRoleFilter,
    setSelectedRoleFilter,
    selectedBranchFilter,
    setSelectedBranchFilter,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    filteredAdmins,
    paginatedAdmins,
    sheetOpen,
    setSheetOpen,
    editingUser,
    formData,
    setFormData,
    showPassword,
    setShowPassword,
    isFormPending,
    openCreateSheet,
    openEditSheet,
    handleSubmit,
    handleResetFilters,
    deleteTarget,
    setDeleteTarget,
    deleteMutation,
    promoteOpen,
    setPromoteOpen,
    openPromoteDialog,
    employeeList,
    isEmployeesLoading,
    selectedEmployeeId,
    setSelectedEmployeeId,
    promoteRole,
    setPromoteRole,
    promoteRoleId,
    setPromoteRoleId,
    promoteBranchId,
    setPromoteBranchId,
    promotePhone,
    setPromotePhone,
    promoteMutation,
    handlePromoteSubmit,
    permModalUser,
    setPermModalUser,
    selectedPerms,
    setSelectedPerms,
    openPermModal,
    savePermsMutation
  };
}
