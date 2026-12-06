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

export const ticketApi = {
  getAll: async (params?: {
    branch_id?: string;
    employee_id?: string;
    category?: string;
    priority?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: SupportTicket[];
      total: number;
      page: number;
      limit: number;
    }>('/tickets', { params });
    return res.data;
  },
  create: async (data: Partial<SupportTicket>) => {
    const res = await apiClient.post<SupportTicket>('/tickets', data);
    return res.data;
  },
  update: async (id: string, data: Partial<SupportTicket>) => {
    const res = await apiClient.put<SupportTicket>(`/tickets/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/tickets/${id}`);
    return res.data;
  }
};
