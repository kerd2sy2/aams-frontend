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

export const investigationApi = {
  create: async (data: {
    employee_id: string;
    type?: string;
    questions?: string[];
    answers?: string[];
    report_text?: string;
    images?: string[];
    amount?: number | null;
    start_date?: string;
    end_date?: string;
    items?: string[];
    is_guilty?: boolean;
    notes?: string;
    deduction_month?: string;
  }) => {
    const res = await apiClient.post<InvestigationResponse>('/investigations', data);
    return res.data;
  },
  update: async (
    id: string,
    data: {
      employee_id: string;
      type?: string;
      questions?: string[];
      answers?: string[];
      report_text?: string;
      images?: string[];
      amount?: number | null;
      start_date?: string;
      end_date?: string;
      items?: string[];
      is_guilty?: boolean;
      notes?: string;
      deduction_month?: string;
    }
  ) => {
    const res = await apiClient.put<InvestigationResponse>(`/investigations/${id}`, data);
    return res.data;
  },
  getPublicById: async (id: string) => {
    const res = await apiClient.get<InvestigationResponse>(`/public/doc/${id}`);
    return res.data;
  },
  getAll: async () => {
    const res = await apiClient.get<InvestigationResponse[]>('/investigations');
    return res.data;
  },
  approve: async (id: string, disbursementAt?: string) => {
    const res = await apiClient.post<InvestigationResponse>(
      `/investigations/${id}/approve`,
      disbursementAt ? { disbursement_at: disbursementAt } : {}
    );
    return res.data;
  },
  reject: async (id: string) => {
    const res = await apiClient.post<InvestigationResponse>(`/investigations/${id}/reject`);
    return res.data;
  },
  disburse: async (id: string) => {
    const res = await apiClient.post<InvestigationResponse>(`/investigations/${id}/disburse`);
    return res.data;
  },
  pendingCount: async () => {
    const res = await apiClient.get<{ count: number }>('/investigations/pending-count');
    return res.data;
  }
};

// Attendance API

export const attendanceApi = {
  getAttendance: async (date: string) => {
    const cleanDate = date?.trim();
    const res = await apiClient.get<AttendanceResponse>('/attendance', {
      params: cleanDate ? { date: cleanDate } : undefined
    });
    return res.data;
  },
  getMonthAttendance: async (month: string) => {
    const res = await apiClient.get<{
      month: string;
      data: Array<{ employee_id: string; date: string; status: string; note: string }>;
    }>('/attendance/month', { params: { month } });
    return res.data;
  },
  toggle: async (employeeId: string, date: string, status: string, note?: string) => {
    const res = await apiClient.post<{ data: AttendanceInfo }>(`/attendance/${employeeId}`, {
      date,
      status,
      note
    });
    return res.data;
  }
};

// Branch API

export const leaveApi = {
  getAll: async (params?: {
    employee_id?: string;
    status?: string;
    leave_type?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: LeaveRequest[];
      total: number;
      page: number;
      limit: number;
    }>('/leaves', { params });
    return res.data;
  },
  create: async (data: Partial<LeaveRequest>) => {
    const res = await apiClient.post<LeaveRequest>('/leaves', data);
    return res.data;
  },
  updateStatus: async (id: string, status: string, approvedByName?: string) => {
    const res = await apiClient.put<LeaveRequest>(`/leaves/${id}/status`, {
      status,
      approved_by_name: approvedByName
    });
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/leaves/${id}`);
    return res.data;
  }
};

// 7. Support Ticket API (تذاكر الدعم والشكاوى)
