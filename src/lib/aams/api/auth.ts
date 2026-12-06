'use client';

import { apiClient } from '../axios';
import type {
  Admin,
  Employee,
  EmployeeLocation,
  WorkSession,
  DashboardResponse,
  PaginatedResponse,
  WorkSessionDetail,
  AuditLog,
  DailyReportResponse,
  InventoryItem,
  InventoryTransaction,
  PurchaseInvoice,
  PurchaseInvoiceItem,
  MaintenanceLog,
  OilChangeCheck,
  InvestigationResponse,
  AttendanceInfo,
  AttendanceResponse,
  Branch,
  CustodyDay,
  CustodyLog,
  AppSettings,
  Vehicle,
  FuelLog,
  TrafficViolation,
  MaintenanceRequest,
  EmployeeDocument,
  EmployeeBankAccount,
  LeaveRequest,
  SupportTicket,
  Role,
  PermissionGroup,
  ArchivedItem,
  ArchiveResponse,
  ArchiveType,
  OTPRequest,
  OTPListResponse
} from '@/types/aams';

// Auth API
export const authApi = {
  login: async (login: string, password: string) => {
    const res = await apiClient.post<{
      access_token: string;
      refresh_token: string;
      admin: Admin;
      portal_origin?: string;
    }>('/login', { login, password });
    return res.data;
  },
  me: async () => {
    const res = await apiClient.get<Admin>(`/me?_t=${Date.now()}`, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache'
      }
    });
    return res.data;
  },
  changePassword: async (data: { old_password?: string; new_password: string }) => {
    const res = await apiClient.post<{ message: string }>('/users/change-password', data);
    return res.data;
  },
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('admin_user');
  }
};

// Employee API

// Admin Management API
export const adminApi = {
  getAll: async () => {
    const res = await apiClient.get<any>('/users');
    if (Array.isArray(res.data)) return res.data as Admin[];
    if (res.data && Array.isArray((res.data as any).data)) return (res.data as any).data as Admin[];
    return [] as Admin[];
  },
  create: async (data: {
    name: string;
    email: string;
    username: string;
    phone?: string;
    password: string;
    role?: string;
    role_id?: string;
    permissions?: string[];
    branch_id?: string;
  }) => {
    const res = await apiClient.post<Admin>('/users', data);
    return res.data;
  },
  update: async (
    id: string,
    data: {
      name?: string;
      email?: string;
      username?: string;
      phone?: string;
      password?: string;
      role?: string;
      role_id?: string;
      permissions?: string[];
      branch_id?: string;
      clear_branch?: boolean;
    }
  ) => {
    const res = await apiClient.put<Admin>(`/users/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/users/${id}`);
    return res.data;
  },
  promote: async (data: {
    employee_id: string;
    role: string;
    role_id?: string;
    branch_id?: string;
    phone?: string;
    permissions?: string[];
  }) => {
    const res = await apiClient.post<Admin>('/users/promote', data);
    return res.data;
  }
};

// Roles & Permissions API

export const roleApi = {
  getAll: async () => {
    const res = await apiClient.get<any>('/roles');
    if (Array.isArray(res.data)) return res.data as Role[];
    if (res.data && Array.isArray((res.data as any).data)) return (res.data as any).data as Role[];
    return [] as Role[];
  },
  getByID: async (id: string) => {
    const res = await apiClient.get<Role>(`/roles/${id}`);
    return res.data;
  },
  create: async (data: {
    name: string;
    display_name: string;
    description?: string;
    permissions: string[];
  }) => {
    const res = await apiClient.post<Role>('/roles', data);
    return res.data;
  },
  update: async (
    id: string,
    data: {
      display_name?: string;
      description?: string;
      permissions?: string[];
    }
  ) => {
    const res = await apiClient.put<Role>(`/roles/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/roles/${id}`);
    return res.data;
  },
  getPermissions: async () => {
    const res = await apiClient.get<PermissionGroup[]>('/permissions');
    return res.data;
  }
};

// Inventory API

// OTP Verification API (رموز التحقق وتوثيق الأجهزة)
export const otpApi = {
  getOTPList: async (params?: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    const res = await apiClient.get<OTPListResponse>('/otp-requests', { params });
    return res.data;
  },
  cancel: async (id: string) => {
    const res = await apiClient.post<{ message: string }>(`/otp-requests/${id}/cancel`);
    return res.data;
  }
};
