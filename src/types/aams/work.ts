import type { Employee } from './employee';

export interface WorkSession {
  id: string;
  employee_id: string;
  employee?: Employee;
  start_time: string;
  end_time?: string;
  start_km: number;
  start_km_image?: string;
  start_plate_image?: string;
  end_km: number;
  end_km_image?: string;
  distance: number;
  orders_count: number;
  fuel_cost: number;
  application_id: string;
  application_type?: string;
  motorcycle_number?: string;
  is_reviewed?: boolean;
  review_notes?: string;
  reviewed_by?: string;
  is_edited_by_supervisor?: boolean;
  edited_by_name?: string;
  original_orders_count?: number;
  original_end_km?: number;
  original_start_km?: number;
  notes: string;
  status: 'ACTIVE' | 'COMPLETED';
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  admin_name: string;
  action: string;
  details: string;
  ip_address: string;
  created_at: string;
}

export interface AttendanceInfo {
  employee_id: string;
  employee_name: string;
  key_number?: string;
  national_id: string;
  branch_name: string;
  vehicle_type: string;
  status: string;
  note: string;
  has_work_session: boolean;
  is_manual_entry?: boolean;
  is_manual_status?: boolean;
  orders_count?: number;
  session_id?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  session_status?: string;
  shift?: string;
  application_type?: string;
  assigned_apps?: string;
  is_flexible?: boolean;
  last_shift_start_at?: string | null;
  cutoff_at?: string | null;
}

export interface AttendanceResponse {
  date: string;
  data: AttendanceInfo[];
}

export interface ChartDataPoint {
  date: string;
  value: number;
}

export interface DashboardResponse {
  total_employees: number;
  today_employees: number;
  working_employees: number;
  finished_employees: number;
  sick_employees?: number;
  today_orders: number;
  today_distance: number;
  today_fuel_cost: number;
  avg_working_hours: number;
  distance_chart: ChartDataPoint[];
  orders_chart: ChartDataPoint[];
  fuel_cost_chart: ChartDataPoint[];
  latest_activities: AuditLog[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages?: number;
}

export interface WorkSessionDetail {
  id: string;
  employee_id: string;
  employee_name: string;
  employee?: Employee;
  personal_image?: string;
  national_id: string;
  branch_name?: string;
  start_time: string;
  end_time?: string;
  working_duration: string;
  start_km: number;
  start_km_image?: string;
  start_plate_image?: string;
  end_km: number;
  end_km_image?: string;
  distance: number;
  orders_count: number;
  fuel_cost: number;
  application_id: string;
  application_type?: string;
  motorcycle_number?: string;
  is_reviewed?: boolean;
  review_notes?: string;
  is_edited_by_supervisor?: boolean;
  edited_by_name?: string;
  original_orders_count?: number;
  original_end_km?: number;
  original_start_km?: number;
  notes: string;
  status: 'ACTIVE' | 'COMPLETED';
  created_at?: string;
  updated_at?: string;
}

export interface DailyReportEmployee {
  employee_id: string;
  employee_name: string;
  branch_name?: string;
  app_type: string;
  app_name: string;
  sessions_count: number;
  total_km: number;
  total_orders: number;
  total_fuel: number;
}

export interface DailyAppSummary {
  app_type: string;
  app_name: string;
  total_orders: number;
  total_km: number;
  total_fuel: number;
  count: number;
}

export interface DailyEmployeeRow {
  employee_id: string;
  employee_name: string;
  branch_name: string;
  key_number?: string;
  app_type: string;
  app_name: string;
  sessions_count: number;
  total_km: number;
  total_orders: number;
  total_fuel: number;
  is_absent?: boolean;
  absent_status?: string;
  absent_reason?: string;
}

export interface DailyAbsentRow {
  employee_id: string;
  employee_name: string;
  branch_name: string;
  key_number?: string;
  motorcycle_number?: string;
  status: string;
  reason?: string;
}

export interface DailyReportResponse {
  rows: DailyEmployeeRow[];
  total_orders: number;
  total_km: number;
  total_fuel: number;
  app_summaries: DailyAppSummary[];
  absent_employees?: DailyAbsentRow[];
}
