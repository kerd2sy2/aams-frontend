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

export const auditApi = {
  getLogs: async (page = 1, limit = 20) => {
    const res = await apiClient.get<{
      data: AuditLog[];
      total: number;
      page: number;
      limit: number;
      total_pages: number;
    }>('/audit-logs', { params: { page, limit } });
    return res.data;
  },
  deleteLog: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/audit-logs/${id}`);
    return res.data;
  },
  bulkDeleteLogs: async (ids: string[]) => {
    const res = await apiClient.delete<{ message: string }>('/audit-logs/bulk', {
      data: { ids }
    });
    return res.data;
  },
  clearAllLogs: async () => {
    const res = await apiClient.delete<{ message: string }>('/audit-logs/clear');
    return res.data;
  }
};

export const branchApi = {
  getAll: async () => {
    const res = await apiClient.get<any>('/branches');
    if (Array.isArray(res.data)) return res.data as Branch[];
    if (res.data && Array.isArray((res.data as any).data))
      return (res.data as any).data as Branch[];
    return [] as Branch[];
  },
  create: async (name: string) => {
    const res = await apiClient.post<Branch>('/branches', { name });
    return res.data;
  },
  update: async (id: string, name: string) => {
    const res = await apiClient.put<Branch>(`/branches/${id}`, { name });
    return res.data;
  },
  remove: async (id: string) => {
    const res = await apiClient.delete(`/branches/${id}`);
    return res.data;
  }
};

// Settings API

export const settingsApi = {
  get: async () => {
    const res = await apiClient.get<AppSettings>('/settings');
    return res.data;
  },
  getPublic: async () => {
    const res = await apiClient.get<AppSettings>('/settings/public');
    return res.data;
  },
  update: async (data: Partial<AppSettings>) => {
    const res = await apiClient.put<{ message: string }>('/settings', data);
    return res.data;
  }
};

export interface NotificationResponse {
  id: string;
  title: string;
  body: string;
  type: string;
  status: string;
  created_at: string;
}

export const notificationApi = {
  getAll: async (params?: { status?: string }): Promise<NotificationResponse[]> => {
    const res = await apiClient.get<any>('/notifications', { params });
    if (Array.isArray(res.data)) return res.data as NotificationResponse[];
    if (res.data && Array.isArray((res.data as any).data))
      return (res.data as any).data as NotificationResponse[];
    return [] as NotificationResponse[];
  },
  markAsRead: async (id: string) => {
    const res = await apiClient.put(`/notifications/${id}/read`);
    return res.data;
  },
  markAllAsRead: async () => {
    const res = await apiClient.put(`/notifications/read-all`);
    return res.data;
  },
  clearAll: async () => {
    const res = await apiClient.delete(`/notifications/clear-all`);
    return res.data;
  }
};

// Archive & Trash API (الأرشيف وسلة المحذوفات)
