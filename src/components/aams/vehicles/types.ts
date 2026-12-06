import type { Employee } from '@/types/aams';

export const DEFAULT_BRANCH_ID = '0b52c83c-4a37-4950-8040-fcb00fa718b3';
export const PAGE_SIZE = 24;

export type StatusFilter = 'all' | 'IN_USE' | 'AVAILABLE' | 'MAINTENANCE' | 'NEEDS_OIL';

export interface VehicleKpiStats {
  total: number;
  inField: number;
  available: number;
  maintenance: number;
  needsOil: number;
}

export interface PreviewImageState {
  url: string;
  title: string;
}

export interface VehicleFormFields {
  plateNumber: string;
  setPlateNumber: (v: string) => void;
  vehicleType: string;
  setVehicleType: (v: string) => void;
  brand: string;
  setBrand: (v: string) => void;
  modelYear: string;
  setModelYear: (v: string) => void;
  keyNumber: string;
  setKeyNumber: (v: string) => void;
  branchId: string;
  setBranchId: (v: string) => void;
  assignedEmployeeIds: string[];
  setAssignedEmployeeIds: React.Dispatch<React.SetStateAction<string[]>>;
  currentKm: string;
  setCurrentKm: (v: string) => void;
  lastOilKm: string;
  setLastOilKm: (v: string) => void;
  isOdometerBroken: boolean;
  setIsOdometerBroken: (v: boolean) => void;
  registrationImage: string;
  setRegistrationImage: (v: string) => void;
  vehicleStatus: string;
  setVehicleStatus: (v: string) => void;
  notes: string;
  setNotes: (v: string) => void;
}

export type EmployeeWithWorkingFlag = Employee & { is_working?: boolean };
