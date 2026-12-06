import type { Role } from './auth';

export interface Employee {
  id: string;
  name: string;
  job_role: string;
  work_status?: string;
  employee_number: string;
  phone?: string;
  personal_image: string;
  national_id: string;
  iqama_expiration_date?: string | null;
  license_expiration_date?: string | null;
  nationality?: string;
  date_of_birth?: string | null;
  localized_names?: string;
  national_id_image: string;
  driving_license_image: string;
  passport_image?: string;
  vehicle_registration_image?: string;
  key_number: string;
  motorcycle_number: string;
  application_id: string;
  application_type?: string;
  assigned_apps?: string;
  vehicle_type?: string;
  shift?: string;
  is_shift_active?: boolean;
  is_working?: boolean;
  is_verified?: boolean;
  total_distance: number;
  last_oil_change_distance: number;
  branch_id?: string | null;
  branch?: { id: string; name: string } | null;
  barcode: string;
  qr_code: string;
  role_id?: string | null;
  role_name?: string;
  role_obj?: Role | null;
  permissions?: string[] | string;
  created_at: string;
  updated_at: string;
}

export type JobDepartment = 'DRIVER' | 'SUPERVISOR' | 'CLEANER' | 'ACCOUNTANT' | 'OWNER';

export interface EmployeeLocation {
  id: string;
  name: string;
  job_role: string;
  employee_number: string;
  phone?: string;
  personal_image?: string;
  national_id: string;
  key_number?: string;
  motorcycle_number?: string;
  application_type?: string;
  shift?: string;
  branch_id?: string | null;
  branch_name?: string;
  latitude?: number | null;
  longitude?: number | null;
  last_location_at?: string | null;
  is_shift_active: boolean;
  shift_started_at?: string | null;
  active_session_id?: string | null;
  is_vpn?: boolean;
  is_mock_location?: boolean;
  out_of_zone?: boolean;
  distance_from_taif_km?: number | null;
}

export interface RoutePoint {
  lat: number;
  lng: number;
  ts: number;
  speed?: number;
  acc?: number;
  is_mock?: boolean;
}

export interface ShiftRouteResponse {
  employee_id: string;
  session_id: string;
  gps_distance_km: number;
  points_count: number;
  route_polyline: string;
  points: RoutePoint[];
  started_at?: number;
  last_point_at?: number;
}

export interface GatheringDelegate {
  id: string;
  name: string;
  personal_image?: string;
  phone?: string;
  motorcycle_number?: string;
  latitude: number;
  longitude: number;
}

export interface GatheringZone {
  id: string;
  center_lat: number;
  center_lng: number;
  radius_meters: number;
  count: number;
  delegates: GatheringDelegate[];
}
