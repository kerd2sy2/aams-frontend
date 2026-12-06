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

export const documentApi = {
  getAll: async (params?: {
    employee_id?: string;
    doc_type?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: EmployeeDocument[];
      total: number;
      page: number;
      limit: number;
    }>('/documents', { params });
    return res.data;
  },
  getExpiringSoon: async () => {
    const res = await apiClient.get<{
      data: EmployeeDocument[];
      total: number;
    }>('/documents/expiring');
    return res.data;
  },
  create: async (data: Partial<EmployeeDocument>) => {
    const res = await apiClient.post<EmployeeDocument>('/documents', data);
    return res.data;
  },
  update: async (id: string, data: Partial<EmployeeDocument>) => {
    const res = await apiClient.put<EmployeeDocument>(`/documents/${id}`, data);
    return res.data;
  },
  getById: async (id: string) => {
    const res = await apiClient.get<EmployeeDocument>(`/documents/${id}`);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/documents/${id}`);
    return res.data;
  }
};

export const archiveApi = {
  getArchived: async (params?: {
    type?: string;
    search?: string;
    branch_id?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<ArchiveResponse>('/archive', { params });
    return res.data;
  },
  restore: async (type: string, id: string) => {
    const res = await apiClient.post<{ message: string }>('/archive/restore', { type, id });
    return res.data;
  },
  permanentDelete: async (type: string, id: string) => {
    const res = await apiClient.delete<{ message: string }>('/archive/permanent', {
      params: { type, id }
    });
    return res.data;
  },
  bulkRestore: async (type: string, ids: string[]) => {
    const res = await apiClient.post<{ message: string }>('/archive/restore-bulk', { type, ids });
    return res.data;
  },
  bulkPermanentDelete: async (type: string, ids: string[]) => {
    const res = await apiClient.delete<{ message: string }>('/archive/permanent-bulk', {
      data: { type, ids }
    });
    return res.data;
  }
};
