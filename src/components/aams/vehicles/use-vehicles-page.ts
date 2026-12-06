'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { vehicleApi, employeeApi, branchApi } from '@/lib/aams/services';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { resolveUploadUrl } from '@/lib/aams/upload-url';
import type { Vehicle, Employee, Branch } from '@/types/aams';
import {
  DEFAULT_BRANCH_ID,
  PAGE_SIZE,
  type PreviewImageState,
  type StatusFilter,
  type VehicleKpiStats
} from './types';

export function isVehicleActiveInField(v: Vehicle): boolean {
  if (v.status === 'MAINTENANCE') return false;
  return v.status === 'IN_USE';
}

export function resolveRegistrationImageUrl(rawUrl?: string, useDirectBackend = false) {
  return resolveUploadUrl(rawUrl, useDirectBackend, true);
}

export function useVehiclesPage() {
  const queryClient = useQueryClient();
  const [search] = usePageSearch('ابحث في المركبات باللوحة، المفتاح، أو المندوب...');

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [page, setPage] = useState<number>(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [oilChangingVehicle, setOilChangingVehicle] = useState<Vehicle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [previewImage, setPreviewImage] = useState<PreviewImageState | null>(null);
  const [previewFallbackTried, setPreviewFallbackTried] = useState(false);
  const [previewLoadError, setPreviewLoadError] = useState(false);

  // Form State
  const [plateNumber, setPlateNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('motorcycle');
  const [brand, setBrand] = useState('');
  const [modelYear, setModelYear] = useState('');
  const [keyNumber, setKeyNumber] = useState('');
  const [branchId, setBranchId] = useState<string>(DEFAULT_BRANCH_ID);
  const [assignedEmployeeIds, setAssignedEmployeeIds] = useState<string[]>([]);
  const [currentKm, setCurrentKm] = useState('');
  const [lastOilKm, setLastOilKm] = useState('');
  const [isOdometerBroken, setIsOdometerBroken] = useState(false);
  const [registrationImage, setRegistrationImage] = useState('');
  const [vehicleStatus, setVehicleStatus] = useState('AVAILABLE');
  const [notes, setNotes] = useState('');

  const { data, isLoading } = useOfflineQuery<{ data: Vehicle[]; total: number }>({
    queryKey: ['vehicles-list'],
    queryFn: () => vehicleApi.getAll({ limit: 500 }),
    cacheKey: 'vehicles_cache',
    staleTime: 1000 * 10,
    refetchInterval: 1000 * 30
  });

  const vehicles = useMemo(() => data?.data ?? [], [data]);

  const { data: branches = [] } = useOfflineQuery<Branch[]>({
    queryKey: ['branches-list'],
    queryFn: () => branchApi.getAll(),
    cacheKey: 'branches_cache',
    staleTime: 1000 * 60 * 10
  });

  const { data: employeesData } = useOfflineQuery<{ data: Employee[] }>({
    queryKey: ['all-employees-cache'],
    queryFn: () => employeeApi.getAll({ limit: 1000 }),
    cacheKey: 'employees_all',
    staleTime: 1000 * 60 * 5
  });

  const employees = useMemo(() => employeesData?.data ?? [], [employeesData]);

  // Index active employees sharing the same motorcycle/vehicle plate
  const employeesByPlate = useMemo(() => {
    const map = new Map<string, Employee[]>();
    for (const emp of employees) {
      if (isAbscondedOrResigned(emp)) continue;
      const key = emp.motorcycle_number?.trim().toLowerCase();
      if (!key) continue;
      const list = map.get(key);
      if (list) list.push(emp);
      else map.set(key, [emp]);
    }
    return map;
  }, [employees]);

  const branchNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of branches) map.set(b.id, b.name);
    return map;
  }, [branches]);

  function getBranchName(bId?: string | null): string {
    if (!bId) return branchNameById.get(DEFAULT_BRANCH_ID) || 'الفرع الأول';
    return branchNameById.get(bId) || 'الفرع الأول';
  }

  function getAssignedEmployees(plate: string): Employee[] {
    if (!plate) return [];
    return employeesByPlate.get(plate.trim().toLowerCase()) ?? [];
  }

  // Branch-scoped vehicles for KPI counts
  const branchScopedVehicles = useMemo(() => {
    if (branchFilter === 'all') return vehicles;
    return vehicles.filter((v) => (v.branch_id || DEFAULT_BRANCH_ID) === branchFilter);
  }, [vehicles, branchFilter]);

  const kpiStats: VehicleKpiStats = useMemo(() => {
    let inField = 0;
    let available = 0;
    let maintenance = 0;
    let needsOil = 0;
    for (const v of branchScopedVehicles) {
      const active = isVehicleActiveInField(v);
      if (active) inField++;
      else if (v.status === 'MAINTENANCE') maintenance++;
      else available++;
      if (v.needs_oil_change) needsOil++;
    }
    return { total: branchScopedVehicles.length, inField, available, maintenance, needsOil };
  }, [branchScopedVehicles]);

  // Filtered & naturally sorted by key_number
  const filteredVehicles = useMemo(() => {
    const q = search.trim();
    return branchScopedVehicles
      .filter((v) => {
        const inField = isVehicleActiveInField(v);
        if (statusFilter === 'AVAILABLE' && (inField || v.status === 'MAINTENANCE')) return false;
        if (statusFilter === 'IN_USE' && !inField) return false;
        if (statusFilter === 'MAINTENANCE' && v.status !== 'MAINTENANCE') return false;
        if (statusFilter === 'NEEDS_OIL' && !v.needs_oil_change) return false;

        if (q) {
          const assignedList = getAssignedEmployees(v.plate_number);
          return smartMatch(
            q,
            v.plate_number,
            v.brand,
            v.key_number,
            v.notes,
            ...assignedList.map((emp) => emp.name)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const ka = a.key_number?.trim() || '';
        const kb = b.key_number?.trim() || '';
        if (!ka && !kb) return a.plate_number.localeCompare(b.plate_number);
        if (!ka) return 1;
        if (!kb) return -1;
        return ka.localeCompare(kb, undefined, { numeric: true, sensitivity: 'base' });
      });
  }, [branchScopedVehicles, statusFilter, search, employeesByPlate]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, branchFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / PAGE_SIZE));
  const paginatedVehicles = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredVehicles.slice(start, start + PAGE_SIZE);
  }, [filteredVehicles, page]);

  const createMutation = useMutation({
    mutationFn: (newVehicle: Partial<Vehicle>) => vehicleApi.create(newVehicle),
    onSuccess: () => {
      toast.success('تمت إضافة الدباب/المركبة بنجاح');
      setIsCreateOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['vehicles-list'] });
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      toast.error(err?.response?.data?.error || 'فشل في حفظ المركبة');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Vehicle> }) =>
      vehicleApi.update(id, updates),
    onSuccess: () => {
      toast.success('تم تحديث بيانات الدباب بنجاح');
      setEditingVehicle(null);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['vehicles-list'] });
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      toast.error(err?.response?.data?.error || 'فشل في تحديث المركبة');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => vehicleApi.delete(id),
    onSuccess: () => {
      toast.success('تم حذف الدباب بنجاح');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['vehicles-list'] });
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      toast.error(err?.response?.data?.error || 'فشل في حذف المركبة');
    }
  });

  const oilChangeMutation = useMutation({
    mutationFn: (id: string) => vehicleApi.recordOilChange(id),
    onSuccess: () => {
      toast.success('تم تسجيل تغيير الزيت وخصمه من المخزن وتحديث العداد بنجاح');
      setOilChangingVehicle(null);
      queryClient.invalidateQueries({ queryKey: ['vehicles-list'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-transactions'] });
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      toast.error(err?.response?.data?.error || 'فشل في تسجيل تغيير الزيت');
    }
  });

  function resetForm() {
    setPlateNumber('');
    setVehicleType('motorcycle');
    setBrand('');
    setModelYear('');
    setKeyNumber('');
    setBranchId(branches[0]?.id || DEFAULT_BRANCH_ID);
    setAssignedEmployeeIds([]);
    setCurrentKm('');
    setLastOilKm('');
    setIsOdometerBroken(false);
    setRegistrationImage('');
    setVehicleStatus('AVAILABLE');
    setNotes('');
  }

  function handleOpenCreate() {
    resetForm();
    setIsCreateOpen(true);
  }

  function handleOpenEdit(vehicle: Vehicle) {
    setEditingVehicle(vehicle);
    setPlateNumber(vehicle.plate_number || '');
    setVehicleType(vehicle.vehicle_type || 'motorcycle');
    setBrand(vehicle.brand || '');
    setModelYear(vehicle.model_year || '');
    setKeyNumber(vehicle.key_number || '');
    setBranchId(vehicle.branch_id || branches[0]?.id || DEFAULT_BRANCH_ID);
    const assignedList = getAssignedEmployees(vehicle.plate_number);
    setAssignedEmployeeIds(assignedList.map((e) => e.id));
    setCurrentKm(String(vehicle.current_km ?? ''));
    setLastOilKm(String(vehicle.last_oil_change_km ?? ''));
    setIsOdometerBroken(Boolean(vehicle.is_odometer_broken));
    setRegistrationImage(vehicle.registration_image || '');
    setVehicleStatus(vehicle.status || 'AVAILABLE');
    setNotes(vehicle.notes || '');
  }

  function handlePreviewRegistration(vehicle: Vehicle) {
    if (!vehicle.registration_image) return;
    setPreviewFallbackTried(false);
    setPreviewLoadError(false);
    setPreviewImage({
      url: vehicle.registration_image,
      title: `استمارة المركبة (${vehicle.plate_number})`
    });
  }

  function handleSubmitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!plateNumber.trim()) {
      toast.error('رقم اللوحة / الدباب مطلوب');
      return;
    }

    const parsedCurrentKm = parseFloat(currentKm) || 0;
    const parsedLastOilKm = parseFloat(lastOilKm) || 0;
    if (
      !isOdometerBroken &&
      parsedLastOilKm > 0 &&
      parsedCurrentKm > 0 &&
      parsedCurrentKm < parsedLastOilKm
    ) {
      toast.error(
        `لا يمكن أن تكون قراءة العداد الحالي (${parsedCurrentKm.toLocaleString('en-US')} كم) أقل من قراءة آخر تغيير زيت (${parsedLastOilKm.toLocaleString('en-US')} كم)`
      );
      return;
    }

    createMutation.mutate(
      {
        plate_number: plateNumber.trim(),
        vehicle_type: vehicleType,
        brand: brand.trim(),
        model_year: modelYear.trim(),
        key_number: keyNumber.trim(),
        branch_id: branchId || DEFAULT_BRANCH_ID,
        current_km: parsedCurrentKm,
        last_oil_change_km: parsedLastOilKm,
        is_odometer_broken: isOdometerBroken,
        registration_image: registrationImage.trim(),
        notes: notes.trim()
      },
      {
        onSuccess: async () => {
          if (assignedEmployeeIds.length > 0) {
            try {
              await Promise.all(
                assignedEmployeeIds.map((empId) =>
                  employeeApi.update(empId, { motorcycle_number: plateNumber.trim() })
                )
              );
              queryClient.invalidateQueries({ queryKey: ['all-employees-cache'] });
            } catch (err) {
              console.error('Failed to link employees to vehicle', err);
            }
          }
        }
      }
    );
  }

  function handleSubmitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingVehicle) return;

    const cleanPlate = plateNumber.trim();
    const cleanKey = keyNumber.trim();
    const parsedCurrentKm = parseFloat(currentKm) || 0;
    const parsedLastOilKm = parseFloat(lastOilKm) || 0;

    if (!isOdometerBroken && parsedLastOilKm > 0 && parsedCurrentKm < parsedLastOilKm) {
      toast.error(
        `لا يمكن أن تكون قراءة العداد الحالي (${parsedCurrentKm.toLocaleString('en-US')} كم) أقل من قراءة آخر تغيير زيت (${parsedLastOilKm.toLocaleString('en-US')} كم)`
      );
      return;
    }

    updateMutation.mutate(
      {
        id: editingVehicle.id,
        updates: {
          plate_number: cleanPlate,
          vehicle_type: vehicleType,
          brand: brand.trim(),
          model_year: modelYear.trim(),
          key_number: cleanKey,
          branch_id: branchId || DEFAULT_BRANCH_ID,
          current_km: parsedCurrentKm,
          last_oil_change_km: parsedLastOilKm,
          is_odometer_broken: isOdometerBroken,
          registration_image: registrationImage.trim(),
          status: vehicleStatus,
          notes: notes.trim()
        }
      },
      {
        onSuccess: async () => {
          const prevAssigned = getAssignedEmployees(editingVehicle.plate_number);
          const prevIds = new Set(prevAssigned.map((e) => e.id));
          const nextIds = new Set(assignedEmployeeIds);
          const plateChanged =
            editingVehicle.plate_number.trim().toLowerCase() !== cleanPlate.toLowerCase();

          try {
            const ops: Promise<unknown>[] = [];

            // Unlink employees removed from this vehicle
            for (const prevEmp of prevAssigned) {
              if (!nextIds.has(prevEmp.id)) {
                ops.push(
                  employeeApi.update(prevEmp.id, { clear_motorcycle: true } as Partial<Employee> & {
                    clear_motorcycle?: boolean;
                  })
                );
              }
            }

            // Link newly added employees (or sync updated plate to existing ones)
            for (const empId of assignedEmployeeIds) {
              if (!prevIds.has(empId) || plateChanged) {
                ops.push(employeeApi.update(empId, { motorcycle_number: cleanPlate }));
              }
            }

            if (ops.length > 0) {
              await Promise.all(ops);
              queryClient.invalidateQueries({ queryKey: ['all-employees-cache'] });
            }
          } catch (err) {
            console.error('Failed to sync employee links', err);
          }
        }
      }
    );
  }

  return {
    isLoading,
    branches,
    employees,
    statusFilter,
    setStatusFilter,
    branchFilter,
    setBranchFilter,
    viewMode,
    setViewMode,
    page,
    setPage,
    totalPages,
    kpiStats,
    filteredVehicles,
    paginatedVehicles,
    getBranchName,
    getAssignedEmployees,
    isCreateOpen,
    setIsCreateOpen,
    editingVehicle,
    setEditingVehicle,
    oilChangingVehicle,
    setOilChangingVehicle,
    deleteTarget,
    setDeleteTarget,
    previewImage,
    setPreviewImage,
    previewFallbackTried,
    setPreviewFallbackTried,
    previewLoadError,
    setPreviewLoadError,
    createMutation,
    updateMutation,
    deleteMutation,
    oilChangeMutation,
    handleOpenCreate,
    handleOpenEdit,
    handlePreviewRegistration,
    handleSubmitCreate,
    handleSubmitEdit,
    form: {
      plateNumber,
      setPlateNumber,
      vehicleType,
      setVehicleType,
      brand,
      setBrand,
      modelYear,
      setModelYear,
      keyNumber,
      setKeyNumber,
      branchId,
      setBranchId,
      assignedEmployeeIds,
      setAssignedEmployeeIds,
      currentKm,
      setCurrentKm,
      lastOilKm,
      setLastOilKm,
      isOdometerBroken,
      setIsOdometerBroken,
      registrationImage,
      setRegistrationImage,
      vehicleStatus,
      setVehicleStatus,
      notes,
      setNotes
    }
  };
}
