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

export const workApi = {
  deleteWorkSession: async (sessionId: string) => {
    const res = await apiClient.delete<{ message: string; id: string }>(`/work/${sessionId}`);
    return res.data;
  },
  startWork: async (
    employee_id: string,
    start_km: number,
    application_id?: string,
    application_type?: string,
    vehicle_type?: string,
    motorcycle_number?: string,
    notes?: string
  ) => {
    const res = await apiClient.post<WorkSession>('/work/start', {
      employee_id,
      start_km,
      application_id,
      application_type,
      vehicle_type,
      motorcycle_number,
      notes
    });
    return res.data;
  },
  endWork: async (data: {
    employee_id: string;
    end_km: number;
    orders_count: number;
    fuel_cost: number;
    application_id?: string;
    application_type?: string;
    notes?: string;
    is_reviewed?: boolean;
    review_notes?: string;
    record_for_date?: string;
  }) => {
    const res = await apiClient.post<WorkSession>('/work/end', data);
    return res.data;
  },
  swapVehicle: async (data: {
    employee_id: string;
    old_end_km: number;
    new_motorcycle_number: string;
    new_vehicle_type?: string;
    new_start_km: number;
    reason?: string;
  }) => {
    const res = await apiClient.post<{ message?: string; data?: WorkSession } | WorkSession>(
      '/work/supervisor/swap-vehicle',
      {
        employee_id: data.employee_id,
        old_end_km: data.old_end_km,
        old_end_km_image: '',
        new_motorcycle_number: data.new_motorcycle_number.trim(),
        new_vehicle_type: data.new_vehicle_type || 'motorcycle',
        new_start_km: data.new_start_km,
        new_plate_image: '',
        reason: data.reason || 'تبديل دباب بواسطة المشرف من لوحة التحكم'
      }
    );
    const body = res.data as { data?: WorkSession } & WorkSession;
    return body?.data || body;
  },
  getActiveSession: async (employee_id: string) => {
    const res = await apiClient.get<WorkSession>('/work/active', {
      params: { employee_id }
    });
    return res.data;
  },
  getLastKM: async (employee_id?: string, motorcycle_number?: string) => {
    const res = await apiClient.get<{ last_end_km: number; last_start_km: number }>(
      '/work/last-km',
      {
        params: {
          employee_id: employee_id || undefined,
          motorcycle_number: motorcycle_number || undefined
        }
      }
    );
    return res.data;
  },
  getTodayCount: async (employee_id: string) => {
    const res = await apiClient.get<{ today_count: number }>('/work/today-count', {
      params: { employee_id }
    });
    return res.data;
  },
  updateWorkSession: async (
    sessionId: string,
    data: {
      employee_id?: string;
      start_km?: number;
      start_km_image?: string;
      end_km: number;
      end_km_image?: string;
      orders_count: number;
      fuel_cost: number;
      start_time?: string;
      end_time?: string;
    }
  ) => {
    const res = await apiClient.put<WorkSession>(`/work/${sessionId}`, data);
    return res.data;
  },
  reviewWorkSession: async (
    sessionId: string,
    data: {
      is_reviewed: boolean;
      review_notes?: string;
      orders_count?: number;
      start_km?: number;
      end_km?: number;
      fuel_cost?: number;
    }
  ) => {
    const res = await apiClient.put<WorkSession>(`/work/${sessionId}/review`, data);
    return res.data;
  },
  getSessionById: async (sessionId: string) => {
    const res = await apiClient.get<WorkSession>(`/work/sessions/${sessionId}`);
    return res.data;
  },
  checkOilChange: async (employee_id?: string, motorcycle_number?: string) => {
    const params: Record<string, string> = {};
    if (employee_id) params.employee_id = employee_id;
    if (motorcycle_number) params.motorcycle_number = motorcycle_number;
    const res = await apiClient.get<OilChangeCheck>('/work/check-oil', {
      params
    });
    return res.data;
  },
  saveManualEntries: async (data: {
    employee_id: string;
    entries: Array<{
      date: string;
      orders_count: number;
      distance: number;
      fuel_cost: number;
      start_km?: number;
      end_km?: number;
      application_id?: string;
      application_type?: string;
      notes?: string;
    }>;
  }) => {
    const res = await apiClient.post<{
      message: string;
      data: WorkSession[];
      count: number;
    }>('/work/manual-entry', data);
    return res.data;
  }
};

// Dashboard & Analytics API

export const dashboardApi = {
  getStats: async () => {
    const res = await apiClient.get<DashboardResponse>('/dashboard');
    return res.data;
  }
};

// Reports API

export const reportApi = {
  getReports: async (params?: {
    start_date?: string;
    end_date?: string;
    employee_id?: string;
    application_id?: string;
    status?: string;
    is_reviewed?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: WorkSessionDetail[];
      total: number;
      page: number;
      limit: number;
    }>('/reports', { params });
    return res.data;
  },
  getDailyReport: async (date?: string) => {
    const res = await apiClient.get<DailyReportResponse>('/reports/daily', {
      params: date ? { date } : undefined
    });
    return res.data;
  }
};

// Audit Log API
