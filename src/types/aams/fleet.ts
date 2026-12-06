import type { Employee } from './employee';
import type { Branch } from './system';

export interface MaintenanceLog {
  id: string;
  employee_id: string;
  employee?: Employee;
  type: 'oil_change' | 'spare_part';
  details: string;
  distance_at: number;
  cost: number;
  admin_name: string;
  created_at: string;
}

export interface OilChangeCheck {
  needs_oil_change: boolean;
  total_distance: number;
  distance_since_oil: number;
  oil_change_interval: number;
  interval?: number;
  vehicle_type: string;
  remaining_distance?: number;
  percentage?: number;
  current_distance?: number;
  last_oil_change_distance?: number;
  has_active_maintenance_req?: boolean;
  last_oil_change_date?: string;
}

export interface Vehicle {
  id: string;
  plate_number: string;
  vehicle_type?: 'motorcycle' | 'car' | string;
  type?: 'MOTORCYCLE' | 'CAR' | string;
  brand?: string;
  make?: string;
  model?: string;
  model_year?: string;
  year?: string | number;
  color?: string;
  key_number?: string;
  current_km: number;
  last_oil_change_km: number;
  total_distance: number;
  oil_interval_km?: number;
  status: 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE' | string;
  is_odometer_broken?: boolean;
  branch_id?: string | null;
  branch?: Branch | null;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  needs_oil_change?: boolean;
  remaining_oil_km?: number;
  current_driver?: string | null;
  registration_image?: string;
}

export interface FuelLog {
  id: string;
  employee_id?: string | null;
  employee?: Employee | null;
  vehicle_plate: string;
  shift_id?: string | null;
  amount: number;
  liters: number;
  fuel_date: string;
  station_name: string;
  invoice_image_url?: string;
  branch_id?: string | null;
  branch?: Branch | null;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface TrafficViolation {
  id: string;
  violation_number: string;
  employee_id?: string | null;
  employee?: Employee | null;
  vehicle_plate: string;
  amount: number;
  paid_amount?: number;
  add_payment?: number;
  reason: string;
  violation_date: string;
  city?: string;
  status: 'RECORDED' | 'PARTIAL' | 'DEDUCTED' | 'DISPUTED' | 'PAID' | string;
  record_type?: 'TRAFFIC' | 'PENALTY' | string;
  branch_id?: string | null;
  branch?: Branch | null;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceRequest {
  id: string;
  vehicle_plate: string;
  employee_id?: string | null;
  employee?: Employee | null;
  issue_description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | string;
  estimated_cost: number;
  actual_cost: number;
  workshop_name?: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | string;
  branch_id?: string | null;
  branch?: Branch | null;
  notes?: string;
  created_at: string;
  updated_at: string;
}
