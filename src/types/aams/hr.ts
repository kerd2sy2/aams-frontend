import type { Employee } from './employee';

export interface InvestigationResponse {
  id: string;
  employee_id: string;
  employee_name: string;
  national_id: string;
  supervisor_id: string;
  supervisor_name: string;
  type: string;
  questions: string[];
  answers: string[];
  report_text: string;
  images?: string[];
  amount: number | null;
  start_date: string | null;
  end_date: string | null;
  items: string[];
  is_guilty: boolean;
  notes: string;
  deduction_month?: string;
  status?: string;
  approved_by_name?: string;
  approved_by_username?: string;
  rejected_by_name?: string;
  rejected_by_username?: string;
  approved_at?: string | null;
  rejected_at?: string | null;
  created_at: string;
}

export interface EmployeeDocument {
  id: string;
  employee_id: string;
  employee?: Employee | null;
  doc_type:
    | 'PROMISSORY_NOTE'
    | 'CONTRACT'
    | 'DRIVING_LICENSE'
    | 'VEHICLE_REGISTRATION'
    | 'CRIMINAL_RECORD'
    | 'MEDICAL_INSURANCE'
    | 'OTHER'
    | string;
  title: string;
  doc_number?: string;
  file_url?: string;
  issue_date?: string | null;
  expiry_date?: string | null;
  status: 'VALID' | 'EXPIRING_SOON' | 'EXPIRED' | 'PENDING_REVIEW' | string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequest {
  id: string;
  employee_id: string;
  employee?: Employee | null;
  leave_type: 'ANNUAL' | 'SICK' | 'EMERGENCY' | 'UNPAID' | string;
  start_date: string;
  end_date: string;
  days_count: number;
  reason?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  approved_by_name?: string;
  created_at: string;
  updated_at: string;
}
