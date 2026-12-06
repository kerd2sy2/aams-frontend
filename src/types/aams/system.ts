import type { Employee } from './employee';

export interface Branch {
  id: string;
  name: string;
  employee_count?: number;
}

export interface AppSettings {
  site_name: string;
  logo_url: string;
  app_download_url?: string;
}

export interface TicketHistoryStep {
  type: 'CREATED' | 'REPLY' | 'STATUS' | 'EMPLOYEE_REPLY' | string;
  title: string;
  details?: string;
  by?: string;
  at: string;
}

export interface SupportTicket {
  id: string;
  ticket_number: string;
  employee_id?: string | null;
  violation_id?: string | null;
  employee?: (Partial<Employee> & { id: string; name: string; branch_name?: string }) | null;
  subject: string;
  category: 'OPERATIONAL' | 'FINANCIAL' | 'VEHICLE' | 'APPLICATION' | 'OTHER' | string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | string;
  description: string;
  attachments?: string;
  resolution?: string;
  replied_by_name?: string;
  replied_at?: string | null;
  history_log?: string;
  reply_message?: string;
  branch_id?: string | null;
  branch?: Branch | null;
  created_at: string;
  updated_at: string;
}

// ------------------------------------------------------------------
// Archive & Trash Types (سجل الأرشيف والمحذوفات)
// ------------------------------------------------------------------
export type ArchiveType =
  | 'all'
  | 'employees'
  | 'vehicles'
  | 'branches'
  | 'documents'
  | 'work_sessions'
  | 'leave_requests'
  | 'maintenance'
  | 'violations'
  | 'tickets';

export interface ArchivedItem {
  id: string;
  type:
    | 'employees'
    | 'vehicles'
    | 'branches'
    | 'documents'
    | 'work_sessions'
    | 'leave_requests'
    | 'maintenance'
    | 'violations'
    | 'tickets'
    | string;
  type_name: string;
  title: string;
  subtitle: string;
  details: string;
  branch_id?: string | null;
  branch_name?: string;
  archived_at: string;
  created_at: string;
}

export interface ArchiveStats {
  total_employees: number;
  total_vehicles: number;
  total_branches: number;
  total_documents: number;
  total_work_sessions: number;
  total_leaves: number;
  total_maintenance: number;
  total_violations: number;
  total_tickets: number;
  grand_total: number;
}

export interface ArchiveResponse {
  data: ArchivedItem[];
  stats: ArchiveStats;
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

// ------------------------------------------------------------------
// OTP Verification Types (رموز التحقق وتوثيق الأجهزة)
// ------------------------------------------------------------------
export interface OTPRequest {
  id: string;
  employee_id: string;
  employee?: {
    id: string;
    name: string;
    national_id: string;
    personal_image?: string;
    motorcycle_number?: string;
    branch?: { id: string; name: string };
  };
  national_id: string;
  employee_name: string;
  otp_code: string;
  device_info?: string;
  device_uuid?: string;
  status: 'PENDING' | 'VERIFIED' | 'EXPIRED' | 'CANCELLED';
  expires_at: string;
  verified_at?: string;
  created_at: string;
  updated_at: string;
}

export interface OTPListResponse {
  data: OTPRequest[];
  total: number;
}
