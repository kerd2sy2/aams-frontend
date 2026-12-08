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

// Custody API (العهدة)
export const custodyApi = {
  list: async (branchId?: string) => {
    const res = await apiClient.get<CustodyDay[]>('/custody', {
      params: branchId ? { branch_id: branchId } : undefined
    });
    return res.data;
  },
  create: async (data: { date: string; added_amount: number; branch_id?: string }) => {
    const res = await apiClient.post<CustodyDay>('/custody', data);
    return res.data;
  },
  addAmount: async (data: { custody_day_id: string; added_amount: number; branch_id?: string }) => {
    const res = await apiClient.post<CustodyDay>('/custody/add-amount', data);
    return res.data;
  },
  addExpense: async (
    dayId: string,
    data: { category: string; amount: number; recipient_name?: string; image_url?: string }
  ) => {
    const res = await apiClient.post<CustodyDay>(`/custody/${dayId}/expenses`, data);
    return res.data;
  },
  deleteExpense: async (expenseId: string) => {
    const res = await apiClient.delete<CustodyDay>(`/custody/expenses/${expenseId}`);
    return res.data;
  },
  getLogs: async (params?: {
    branch_id?: string;
    date?: string;
    start_date?: string;
    end_date?: string;
    action_type?: string;
    category?: string;
    created_by?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: CustodyLog[];
      total: number;
      page: number;
      limit: number;
      total_pages: number;
    }>('/custody/logs', { params });
    return res.data;
  },
  deleteLog: async (logId: string) => {
    const res = await apiClient.delete<{ message: string }>(`/custody/logs/${logId}`);
    return res.data;
  }
};

// Vehicle Management API (الدبابات والمركبات)
