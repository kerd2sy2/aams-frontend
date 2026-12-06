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

// Maintenance API
export const maintenanceApi = {
  getEmployeeLogs: async (employee_id: string, limit = 20) => {
    const res = await apiClient.get<MaintenanceLog[]>('/maintenance/employee-logs', {
      params: { employee_id, limit }
    });
    return res.data;
  },
  getAllLogs: async (page = 1, limit = 20) => {
    const res = await apiClient.get<{
      data: MaintenanceLog[];
      total: number;
      page: number;
      limit: number;
      total_pages: number;
    }>('/maintenance/logs', { params: { page, limit } });
    return res.data;
  }
};

// Investigation API

// Helper to normalize vehicle item whether backend returns { vehicle: {...}, needs_oil_change, remaining_oil_km } or flat Vehicle
function normalizeVehicle(item: any): Vehicle {
  if (!item) return {} as Vehicle;
  if (item.vehicle && typeof item.vehicle === 'object') {
    return {
      ...item.vehicle,
      needs_oil_change: item.needs_oil_change ?? item.vehicle.needs_oil_change,
      remaining_oil_km: item.remaining_oil_km ?? item.vehicle.remaining_oil_km
    };
  }
  return item as Vehicle;
}

// Vehicle Management API (الدبابات والمركبات)
export const vehicleApi = {
  getAll: async (params?: {
    branch_id?: string;
    vehicle_type?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: Vehicle[]; total: number; page: number; limit: number }> => {
    const res = await apiClient.get<any>('/vehicles', { params });
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
    const normalizedData: Vehicle[] = rawList.map(normalizeVehicle);
    return {
      data: normalizedData,
      total: typeof res.data?.total === 'number' ? res.data.total : normalizedData.length,
      page: typeof res.data?.page === 'number' ? res.data.page : 1,
      limit: typeof res.data?.limit === 'number' ? res.data.limit : normalizedData.length
    };
  },
  getById: async (id: string): Promise<Vehicle> => {
    const res = await apiClient.get<any>(`/vehicles/${id}`);
    return normalizeVehicle(res.data);
  },
  create: async (data: Partial<Vehicle>) => {
    const res = await apiClient.post<Vehicle>('/vehicles', data);
    return res.data;
  },
  update: async (id: string, data: Partial<Vehicle>) => {
    const res = await apiClient.put<Vehicle>(`/vehicles/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/vehicles/${id}`);
    return res.data;
  },
  checkKm: async (plate: string) => {
    const res = await apiClient.get<{ plate_number: string; current_km: number }>(
      '/vehicles/check-km',
      {
        params: { plate }
      }
    );
    return res.data;
  },
  recordOilChange: async (id: string) => {
    const res = await apiClient.post<{ message: string }>(`/vehicles/${id}/oil-change`);
    return res.data;
  }
};

// 1. Fuel Log API (سجلات الوقود)

export const fuelLogApi = {
  getAll: async (params?: {
    branch_id?: string;
    employee_id?: string;
    plate?: string;
    start_date?: string;
    end_date?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: FuelLog[];
      total: number;
      total_cost: number;
      total_liters: number;
      total_count: number;
      page: number;
      limit: number;
    }>('/fuel-logs', { params });
    return res.data;
  },
  create: async (data: Partial<FuelLog>) => {
    const res = await apiClient.post<FuelLog>('/fuel-logs', data);
    return res.data;
  },
  update: async (id: string, data: Partial<FuelLog>) => {
    const res = await apiClient.put<FuelLog>(`/fuel-logs/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/fuel-logs/${id}`);
    return res.data;
  }
};

// 2. Traffic Violation API (المخالفات المرورية)

export const violationApi = {
  getAll: async (params?: {
    branch_id?: string;
    employee_id?: string;
    record_type?: 'TRAFFIC' | 'PENALTY' | string;
    status?: string;
    start_date?: string;
    end_date?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: TrafficViolation[];
      total: number;
      total_amount: number;
      deducted_amount: number;
      total_count: number;
      page: number;
      limit: number;
    }>('/violations', { params });
    return res.data;
  },
  create: async (data: Partial<TrafficViolation>) => {
    const res = await apiClient.post<TrafficViolation>('/violations', data);
    return res.data;
  },
  update: async (id: string, data: Partial<TrafficViolation>) => {
    const res = await apiClient.put<TrafficViolation>(`/violations/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/violations/${id}`);
    return res.data;
  }
};

// 3. Maintenance Request API (طلبات الصيانة)

export const maintenanceRequestApi = {
  getAll: async (params?: {
    branch_id?: string;
    plate?: string;
    priority?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: MaintenanceRequest[];
      total: number;
      page: number;
      limit: number;
    }>('/maintenance-requests', { params });
    return res.data;
  },
  create: async (data: Partial<MaintenanceRequest>) => {
    const res = await apiClient.post<MaintenanceRequest>('/maintenance-requests', data);
    return res.data;
  },
  update: async (id: string, data: Partial<MaintenanceRequest>) => {
    const res = await apiClient.put<MaintenanceRequest>(`/maintenance-requests/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/maintenance-requests/${id}`);
    return res.data;
  }
};

// 4. Employee Document API (المستندات والرخص)
