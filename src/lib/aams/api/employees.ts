'use client';

import { apiClient } from '../axios';
import type {
  Admin,
  Employee,
  EmployeeLocation,
  GatheringZone,
  ShiftRouteResponse,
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

export const employeeApi = {
  getAll: async (params?: {
    search?: string;
    application_id?: string;
    page?: number;
    limit?: number;
    sort_by?: string;
    order?: string;
  }) => {
    const res = await apiClient.get<PaginatedResponse<Employee>>('/employees', { params });
    return res.data;
  },
  search: async (q: string) => {
    const res = await apiClient.get<Employee[]>('/employees/search', { params: { q } });
    return res.data;
  },
  getWorking: async () => {
    const res = await apiClient.get<{ data: Employee[]; total: number }>('/employees/working');
    return res.data;
  },
  getById: async (id: string) => {
    const res = await apiClient.get<Employee>(`/employees/${id}`);
    return res.data;
  },
  create: async (data: Partial<Employee>) => {
    const res = await apiClient.post<Employee>('/employees', data);
    return res.data;
  },
  update: async (id: string, data: Partial<Employee>) => {
    const res = await apiClient.put<Employee>(`/employees/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/employees/${id}`);
    return res.data;
  },
  scanDocument: async (imageUrl: string, docType: 'iqama' | 'license' | 'auto' = 'auto') => {
    const res = await apiClient.post<{
      success: boolean;
      doc_type: string;
      name_ar: string;
      name_en: string;
      national_id: string;
      date_of_birth: string;
      iqama_expiration_date: string;
      license_expiration_date: string;
      nationality: string;
      engine: string;
      elapsed_ms: number;
    }>('/employees/scan-document', { image_url: imageUrl, doc_type: docType });
    return res.data;
  },
  getPrintCard: async (id: string) => {
    const res = await apiClient.get<{
      employee: Employee;
      barcode: string;
      qr_code: string;
    }>(`/employees/${id}/print-card`);
    return res.data;
  },
  resetPassword: async (id: string, newPassword: string) => {
    const res = await apiClient.post<{ success: boolean; message: string }>(
      `/employees/${id}/reset-password`,
      { new_password: newPassword }
    );
    return res.data;
  },
  getLocations: async (branchId?: string) => {
    const res = await apiClient.get<{ success: boolean; data: EmployeeLocation[]; total: number }>(
      '/employees/locations',
      { params: branchId ? { branch_id: branchId } : undefined }
    );
    return res.data.data || [];
  },
  getGatherings: async (branchId?: string) => {
    const res = await apiClient.get<{ data: GatheringZone[] }>('/employees/gatherings', {
      params: branchId ? { branch_id: branchId } : undefined
    });
    return res.data.data || [];
  },
  getRoute: async (employeeId: string, sessionId?: string) => {
    const res = await apiClient.get<{ data: ShiftRouteResponse }>(
      `/employees/${employeeId}/route`,
      { params: sessionId ? { session_id: sessionId } : undefined }
    );
    return res.data.data;
  },
  uploadImage: async (file: File, category = 'personal') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);
    const res = await apiClient.post<{ url: string }>('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data.url;
  },

  uploadFile: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<{ url: string }>('/upload-file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data.url;
  }
};

// Work Session API

// 5. Employee Bank Account API (الحسابات البنكية)
export const bankAccountApi = {
  getAll: async (params?: {
    employee_id?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: EmployeeBankAccount[];
      total: number;
      page: number;
      limit: number;
    }>('/bank-accounts', { params });
    return res.data;
  },
  create: async (data: Partial<EmployeeBankAccount>) => {
    const res = await apiClient.post<EmployeeBankAccount>('/bank-accounts', data);
    return res.data;
  },
  update: async (id: string, data: Partial<EmployeeBankAccount>) => {
    const res = await apiClient.put<EmployeeBankAccount>(`/bank-accounts/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/bank-accounts/${id}`);
    return res.data;
  }
};

// 6. Leave Request API (طلبات الإجازات)
