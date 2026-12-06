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

export const inventoryApi = {
  getItems: async (type?: string, branchId?: string) => {
    const params: Record<string, string> = {};
    if (type) params.type = type;
    if (branchId) params.branch_id = branchId;
    const res = await apiClient.get<InventoryItem[]>('/inventory/items', {
      params: Object.keys(params).length ? params : undefined
    });
    return res.data;
  },
  getItemById: async (id: string) => {
    const res = await apiClient.get<InventoryItem>(`/inventory/items/${id}`);
    return res.data;
  },
  findByBarcode: async (barcode: string) => {
    const res = await apiClient.get<InventoryItem>('/inventory/barcode', {
      params: { barcode }
    });
    return res.data;
  },
  createItem: async (data: {
    name: string;
    type: string;
    unit?: string;
    barcode?: string;
    quantity: number;
    min_alert?: number;
    notes?: string;
    branch_id?: string;
  }) => {
    const res = await apiClient.post<InventoryItem>('/inventory/items', data);
    return res.data;
  },
  updateItem: async (id: string, data: Partial<InventoryItem>) => {
    const res = await apiClient.put<InventoryItem>(`/inventory/items/${id}`, data);
    return res.data;
  },
  deleteItem: async (id: string) => {
    const res = await apiClient.delete(`/inventory/items/${id}`);
    return res.data;
  },
  addStock: async (data: {
    item_id: string;
    type: string;
    quantity: number;
    notes?: string;
    branch_id?: string;
  }) => {
    const res = await apiClient.post<InventoryTransaction>('/inventory/add-stock', data);
    return res.data;
  },
  removeStock: async (data: {
    item_id: string;
    type: string;
    quantity: number;
    employee_id?: string;
    notes?: string;
    branch_id?: string;
  }) => {
    const res = await apiClient.post<InventoryTransaction>('/inventory/remove-stock', data);
    return res.data;
  },
  dispenseOil: async (data: {
    employee_id?: string;
    vehicle_id?: string;
    plate_number?: string;
    current_km?: number;
    quantity: number;
    item_id?: string;
    notes?: string;
    branch_id?: string;
  }) => {
    const res = await apiClient.post<any>('/inventory/dispense-oil', data);
    return res.data;
  },
  getTransactions: async (params?: {
    item_id?: string;
    branch_id?: string;
    type?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: InventoryTransaction[];
      total: number;
      page: number;
      limit: number;
      total_pages: number;
    }>('/inventory/transactions', { params });
    return res.data;
  },
  deleteTransaction: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/inventory/transactions/${id}`);
    return res.data;
  },
  getPurchases: async (params?: {
    search?: string;
    branch_id?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get<{
      data: PurchaseInvoice[];
      total: number;
      page: number;
      limit: number;
      total_pages: number;
    }>('/inventory/purchases', { params });
    return res.data;
  },
  getPurchaseById: async (id: string) => {
    const res = await apiClient.get<PurchaseInvoice>(`/inventory/purchases/${id}`);
    return res.data;
  },
  createPurchase: async (data: {
    invoice_number?: string;
    supplier_name: string;
    invoice_date?: string;
    subtotal?: number;
    discount?: number;
    tax_rate?: number;
    tax_amount?: number;
    total_amount?: number;
    branch_id?: string;
    notes?: string;
    items: {
      item_id: string;
      quantity: number;
      unit_price: number;
      notes?: string;
    }[];
  }) => {
    const res = await apiClient.post<PurchaseInvoice>('/inventory/purchases', data);
    return res.data;
  },
  deletePurchase: async (id: string) => {
    const res = await apiClient.delete(`/inventory/purchases/${id}`);
    return res.data;
  }
};
