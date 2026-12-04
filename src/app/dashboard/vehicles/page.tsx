'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { CorbelCount } from '@/components/ui/corbel-sales-dashboard';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { ImageUploader } from '@/components/aams/image-uploader';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import { vehicleApi, employeeApi, branchApi } from '@/lib/aams/services';
import { useOfflineQuery } from '@/hooks/use-offline-query';
import { cn } from '@/lib/utils';
import type { Vehicle, Employee, Branch } from '@/types/aams';
import {
  AlertTriangle,
  Bike,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplet,
  ExternalLink,
  FileText,
  Gauge,
  KeyRound,
  LayoutGrid,
  Loader2,
  Pencil,
  Plus,
  Table2,
  Trash2,
  User,
  Users,
  Wrench,
  X
} from 'lucide-react';

const CARD_SURFACE =
  'rounded-[22px] border border-border bg-card shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none';

const DEFAULT_BRANCH_ID = '0b52c83c-4a37-4950-8040-fcb00fa718b3';
const PAGE_SIZE = 24;

type StatusFilter = 'all' | 'IN_USE' | 'AVAILABLE' | 'MAINTENANCE' | 'NEEDS_OIL';

export default function VehiclesPage() {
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
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const [previewFallbackTried, setPreviewFallbackTried] = useState(false);
  const [previewLoadError, setPreviewLoadError] = useState(false);

  const backendBaseUrl = (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'https://api.kerd2sy.com'
  ).replace(/\/+$/, '');

  function resolveRegistrationImageUrl(rawUrl?: string, useDirectBackend = false): string {
    if (!rawUrl) return '';
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;

    const uploadsMatch = trimmed.match(/(?:\/api\/v1)?(\/uploads\/[^\s?#]+)/i);
    if (uploadsMatch && uploadsMatch[1]) {
      const cleanUploadsPath = uploadsMatch[1];
      return useDirectBackend ? `${backendBaseUrl}${cleanUploadsPath}` : cleanUploadsPath;
    }
    if (trimmed.startsWith('uploads/')) {
      const cleanUploadsPath = `/${trimmed}`;
      return useDirectBackend ? `${backendBaseUrl}${cleanUploadsPath}` : cleanUploadsPath;
    }
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    const normalizedPath = trimmed.startsWith('/')
      ? trimmed.replace(/^\/api\/v1(\/uploads\/)/i, '$1')
      : `/uploads/${trimmed}`;
    return useDirectBackend ? `${backendBaseUrl}${normalizedPath}` : normalizedPath;
  }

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

  function isVehicleActiveInField(v: Vehicle): boolean {
    if (v.status === 'MAINTENANCE') return false;
    return v.status === 'IN_USE';
  }

  // Branch-scoped vehicles for KPI counts
  const branchScopedVehicles = useMemo(() => {
    if (branchFilter === 'all') return vehicles;
    return vehicles.filter((v) => (v.branch_id || DEFAULT_BRANCH_ID) === branchFilter);
  }, [vehicles, branchFilter]);

  const kpiStats = useMemo(() => {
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
                  employeeApi.update(
                    prevEmp.id,
                    { clear_motorcycle: true } as Partial<Employee> & {
                      clear_motorcycle?: boolean;
                    }
                  )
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

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col gap-5' dir='rtl'>
        {/* Clean Minimal Page Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <div className='flex size-10 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Bike className='size-5' strokeWidth={2.2} />
            </div>
            <div>
              <h1 className='text-lg font-black tracking-tight text-foreground'>
                المركبات
              </h1>
              <p className='text-xs font-medium text-muted-foreground'>
                إدارة الأسطول، اللوحات، العدادات، ومواعيد غيار الزيت
              </p>
            </div>

            {branches.length > 0 && (
              <div className='ms-1 inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
                <button
                  type='button'
                  onClick={() => setBranchFilter('all')}
                  className={cn(
                    'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                    branchFilter === 'all'
                      ? 'text-white dark:text-[#141416]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {branchFilter === 'all' && (
                    <motion.span
                      layoutId='vehicles-branch-pill'
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                    />
                  )}
                  <span className='relative z-10'>كل الفروع</span>
                </button>
                {branches.map((b) => {
                  const active = branchFilter === b.id;
                  return (
                    <button
                      key={b.id}
                      type='button'
                      onClick={() => setBranchFilter(b.id)}
                      className={cn(
                        'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                        active
                          ? 'text-white dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId='vehicles-branch-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                        />
                      )}
                      <span className='relative z-10'>{b.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Button
            variant='brand'
            onClick={() => {
              resetForm();
              setIsCreateOpen(true);
            }}
            className='h-9 gap-1.5 rounded-full px-4 text-xs font-extrabold'
          >
            <Plus className='size-4' />
            <span>إضافة دباب</span>
          </Button>
        </div>

        {/* 4 Clean Corbel Bento KPI Cards */}
        <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setStatusFilter('all')}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25',
              statusFilter === 'all' && 'border-foreground/35'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>إجمالي الأسطول</span>
              <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-foreground'>
                <CorbelCount value={kpiStats.total} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Bike className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>

          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setStatusFilter('IN_USE')}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25',
              statusFilter === 'IN_USE' && 'border-sky-500/60'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>في الميدان</span>
              <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-sky-600 dark:text-sky-400'>
                <CorbelCount value={kpiStats.inField} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
              <Gauge className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>

          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setStatusFilter('AVAILABLE')}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25',
              statusFilter === 'AVAILABLE' && 'border-emerald-500/60'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>متاح للاستخدام</span>
              <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-emerald-600 dark:text-emerald-400'>
                <CorbelCount value={kpiStats.available} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
              <CheckCircle2 className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>

          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setStatusFilter('NEEDS_OIL')}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25',
              statusFilter === 'NEEDS_OIL' && 'border-rose-500/60'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>يحتاج غيار زيت</span>
              <span
                className={cn(
                  'mt-1 block font-mono text-2xl font-black tabular-nums',
                  kpiStats.needsOil > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'
                )}
              >
                <CorbelCount value={kpiStats.needsOil} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe4e6] text-[#212121] dark:bg-rose-500/20 dark:text-[#f5f5f5]'>
              <Droplet className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>
        </div>

        {/* Main Unified Vehicles Card */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className={cn(CARD_SURFACE, 'flex flex-1 flex-col justify-between overflow-hidden')}
        >
          {/* Integrated Clean Card Toolbar */}
          <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5'>
            <div className='inline-flex flex-wrap items-center gap-0.5 rounded-full bg-muted p-1'>
              {(
                [
                  { id: 'all', label: `الكل (${kpiStats.total})` },
                  { id: 'IN_USE', label: `في الميدان (${kpiStats.inField})` },
                  { id: 'AVAILABLE', label: `متاح (${kpiStats.available})` },
                  { id: 'MAINTENANCE', label: `صيانة (${kpiStats.maintenance})` },
                  { id: 'NEEDS_OIL', label: `زيت (${kpiStats.needsOil})` }
                ] as const
              ).map((opt) => {
                const active = statusFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type='button'
                    onClick={() => setStatusFilter(opt.id)}
                    className={cn(
                      'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='vehicles-status-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                      />
                    )}
                    <span className='relative z-10'>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              <button
                type='button'
                onClick={() => setViewMode('table')}
                className={cn(
                  'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                  viewMode === 'table'
                    ? 'text-white dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {viewMode === 'table' && (
                  <motion.span
                    layoutId='vehicles-view-pill'
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                  />
                )}
                <Table2 className='relative z-10 size-3.5' />
                <span className='relative z-10'>جدول</span>
              </button>
              <button
                type='button'
                onClick={() => setViewMode('grid')}
                className={cn(
                  'relative inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                  viewMode === 'grid'
                    ? 'text-white dark:text-[#141416]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {viewMode === 'grid' && (
                  <motion.span
                    layoutId='vehicles-view-pill'
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                  />
                )}
                <LayoutGrid className='relative z-10 size-3.5' />
                <span className='relative z-10'>بطاقات</span>
              </button>
            </div>
          </div>

          {/* Body: Loading / Empty / Table / Grid */}
          {isLoading ? (
            <div className='space-y-3 p-5'>
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className='h-20 w-full rounded-2xl' />
              ))}
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className='flex flex-col items-center justify-center gap-2.5 px-5 py-16 text-center'>
              <div className='flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground/50'>
                <Bike className='size-6' />
              </div>
              <p className='text-sm font-extrabold text-foreground'>لا توجد مركبات مطابقة</p>
              <p className='text-xs text-muted-foreground'>
                جرّب تغيير الفلتر أو البحث برقم لوحة أو مفتاح آخر
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            /* Cards Grid View with Prominent Saudi License Plates */
            <div className='grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3'>
              {paginatedVehicles.map((vehicle) => {
                const assignedList = getAssignedEmployees(vehicle.plate_number);
                const inField = isVehicleActiveInField(vehicle);
                const drivenSinceOil = Math.max(
                  0,
                  (vehicle.current_km || 0) - (vehicle.last_oil_change_km || 0)
                );
                const isOilWarning = vehicle.needs_oil_change;

                return (
                  <article
                    key={vehicle.id}
                    className='flex flex-col justify-between rounded-[20px] border border-border bg-card p-4 transition-all hover:border-foreground/25 hover:shadow-[0_8px_24px_-12px_rgba(20,20,22,0.12)] dark:hover:shadow-none'
                  >
                    {/* Top Row: Key + Status */}
                    <div className='mb-3 flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-1.5'>
                        {vehicle.key_number ? (
                          <span className='inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs font-extrabold text-foreground'>
                            <KeyRound className='size-3 text-[#e15200]' />
                            {vehicle.key_number}
                          </span>
                        ) : (
                          <span className='rounded-full bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground'>
                            بدون مفتاح
                          </span>
                        )}
                        <span className='rounded-full bg-muted/60 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground'>
                          {getBranchName(vehicle.branch_id)}
                        </span>
                      </div>

                      {inField ? (
                        <span className='inline-flex items-center gap-1.5 rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300'>
                          <span className='size-1.5 animate-pulse rounded-full bg-sky-500' />
                          في الميدان
                        </span>
                      ) : vehicle.status === 'MAINTENANCE' ? (
                        <span className='inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                          <Wrench className='size-3' />
                          صيانة
                        </span>
                      ) : (
                        <span className='inline-flex items-center rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                          متاح
                        </span>
                      )}
                    </div>

                    {/* Centerpiece: Exact Mobile-Style Saudi License Plate */}
                    <div className='my-2 flex flex-col items-center justify-center rounded-2xl bg-muted/35 py-3.5'>
                      <SaudiPlate plate={vehicle.plate_number} size='sm' />
                      <p className='mt-2 text-xs font-bold text-muted-foreground'>
                        {vehicle.brand || (vehicle.vehicle_type === 'car' ? 'سيارة' : 'دراجة نارية')}
                        {vehicle.model_year ? ` · ${vehicle.model_year}` : ''}
                      </p>
                    </div>

                    {/* Details Grid */}
                    <div className='mt-3 space-y-2 border-t border-border/60 pt-3 text-xs'>
                      <div className='flex items-start justify-between gap-2'>
                        <span className='shrink-0 text-muted-foreground'>
                          {assignedList.length > 1 ? `المندوبون (${assignedList.length})` : 'المندوب'}
                        </span>
                        {assignedList.length > 0 ? (
                          <div className='flex flex-wrap justify-end gap-1'>
                            {assignedList.map((emp) => {
                              const working = Boolean(
                                emp.is_shift_active || (emp as { is_working?: boolean }).is_working
                              );
                              return (
                                <span
                                  key={emp.id}
                                  className='inline-flex items-center gap-1 rounded-full bg-muted/70 px-2 py-0.5 text-[11px] font-bold text-foreground'
                                >
                                  {working && (
                                    <span
                                      className='size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-500'
                                      title='يعمل الآن'
                                    />
                                  )}
                                  <span className='max-w-[140px] truncate'>{emp.name}</span>
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className='text-muted-foreground/60'>غير مخصص</span>
                        )}
                      </div>

                      <div className='flex items-center justify-between gap-2'>
                        <span className='text-muted-foreground'>العداد</span>
                        {vehicle.is_odometer_broken ? (
                          <span className='font-bold text-amber-600 dark:text-amber-400'>
                            العداد تالف / معفى
                          </span>
                        ) : (
                          <span className='font-mono font-bold tabular-nums text-foreground'>
                            {(vehicle.current_km ?? 0).toLocaleString('en-US')} كم
                          </span>
                        )}
                      </div>

                      <div className='flex items-center justify-between gap-2'>
                        <span className='text-muted-foreground'>الزيت</span>
                        {isOilWarning ? (
                          <span className='inline-flex items-center gap-1 font-mono font-extrabold text-rose-600 dark:text-rose-400'>
                            <AlertTriangle className='size-3' />
                            يحتاج غيار ({drivenSinceOil.toLocaleString('en-US')} كم)
                          </span>
                        ) : (
                          <span className='font-mono font-bold text-emerald-600 dark:text-emerald-400'>
                            باقي {Math.round(vehicle.remaining_oil_km || 0)} كم
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className='mt-3.5 flex items-center justify-between gap-1.5 border-t border-border/60 pt-3'>
                      <div className='flex items-center gap-1.5'>
                        <button
                          type='button'
                          onClick={() => setOilChangingVehicle(vehicle)}
                          className={cn(
                            'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-bold transition-colors',
                            isOilWarning
                              ? 'bg-rose-600 text-white hover:bg-rose-700'
                              : 'bg-muted text-foreground hover:bg-[#212121] hover:text-white dark:hover:bg-[#f5f5f5] dark:hover:text-[#141416]'
                          )}
                        >
                          <Droplet className='size-3' />
                          <span>غيار زيت</span>
                        </button>

                        {vehicle.registration_image && (
                          <button
                            type='button'
                            onClick={() => {
                              setPreviewFallbackTried(false);
                              setPreviewLoadError(false);
                              setPreviewImage({
                                url: vehicle.registration_image!,
                                title: `استمارة المركبة (${vehicle.plate_number})`
                              });
                            }}
                            className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300'
                          >
                            <FileText className='size-3' />
                            <span>الاستمارة</span>
                          </button>
                        )}
                      </div>

                      <div className='flex items-center gap-1'>
                        <button
                          type='button'
                          onClick={() => handleOpenEdit(vehicle)}
                          title='تعديل'
                          className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                        >
                          <Pencil className='size-3.5' />
                        </button>
                        <button
                          type='button'
                          onClick={() => setDeleteTarget(vehicle)}
                          title='حذف'
                          className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                        >
                          <Trash2 className='size-3.5' />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Clean Structured Table View with Exact Mobile SaudiPlate */
            <div className='overflow-x-auto'>
              <table className='w-full border-collapse text-right'>
                <thead>
                  <tr className='border-b border-border/60 bg-muted/35 text-[11px] font-extrabold text-muted-foreground'>
                    <th className='px-5 py-3'>اللوحة</th>
                    <th className='px-4 py-3'>المفتاح والمركبة</th>
                    <th className='px-4 py-3'>المندوب والفرع</th>
                    <th className='px-4 py-3'>العداد</th>
                    <th className='px-4 py-3'>حالة الزيت</th>
                    <th className='px-4 py-3'>الحالة</th>
                    <th className='px-4 py-3 text-center'>الاستمارة</th>
                    <th className='px-4 py-3 text-center'>إجراءات</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-border/50 text-sm'>
                  {paginatedVehicles.map((vehicle) => {
                    const drivenSinceOil = Math.max(
                      0,
                      (vehicle.current_km || 0) - (vehicle.last_oil_change_km || 0)
                    );
                    const isOilWarning = vehicle.needs_oil_change;
                    const assignedList = getAssignedEmployees(vehicle.plate_number);
                    const inField = isVehicleActiveInField(vehicle);

                    return (
                      <tr key={vehicle.id} className='transition-colors hover:bg-muted/30'>
                        {/* Saudi License Plate Column */}
                        <td className='px-5 py-3'>
                          <SaudiPlate plate={vehicle.plate_number} size='xs' />
                        </td>

                        {/* Key Number + Brand/Year */}
                        <td className='px-4 py-3 whitespace-nowrap'>
                          <div className='flex items-center gap-2'>
                            {vehicle.key_number ? (
                              <span className='inline-flex items-center gap-1 rounded-full bg-[#ffe2ce]/75 px-2.5 py-0.5 font-mono text-xs font-black text-[#c94700] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'>
                                <KeyRound className='size-3' />
                                {vehicle.key_number}
                              </span>
                            ) : (
                              <span className='text-xs text-muted-foreground/50'>—</span>
                            )}
                          </div>
                          <p className='mt-1 flex items-center gap-1 text-xs font-semibold text-muted-foreground'>
                            {vehicle.vehicle_type === 'car' ? (
                              <Car className='size-3.5' />
                            ) : (
                              <Bike className='size-3.5' />
                            )}
                            <span>
                              {vehicle.brand ||
                                (vehicle.vehicle_type === 'car' ? 'سيارة' : 'دراجة نارية')}
                              {vehicle.model_year ? ` · ${vehicle.model_year}` : ''}
                            </span>
                          </p>
                        </td>

                        {/* Assigned Employees (Supports Shared Vehicles) + Branch */}
                        <td className='px-4 py-3'>
                          {assignedList.length > 0 ? (
                            <div className='flex flex-col gap-1'>
                              {assignedList.map((emp) => {
                                const working = Boolean(
                                  emp.is_shift_active ||
                                    (emp as { is_working?: boolean }).is_working
                                );
                                return (
                                  <div key={emp.id} className='flex items-center gap-1.5'>
                                    <span className='text-xs font-extrabold whitespace-nowrap text-foreground'>
                                      {emp.name}
                                    </span>
                                    {working && (
                                      <span
                                        className='size-2 shrink-0 animate-pulse rounded-full bg-emerald-500'
                                        title='يعمل الآن في الميدان'
                                      />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <span className='text-xs text-muted-foreground/60'>غير مخصص</span>
                          )}
                          <p className='mt-1 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground'>
                            <span>{getBranchName(vehicle.branch_id)}</span>
                            {assignedList.length > 1 && (
                              <span className='inline-flex items-center gap-0.5 rounded-full bg-[#e0f2fe] px-1.5 py-0.2 text-[10px] font-bold text-sky-800 dark:bg-sky-500/20 dark:text-sky-300'>
                                <Users className='size-2.5' />
                                مشترك ({assignedList.length})
                              </span>
                            )}
                          </p>
                        </td>

                        {/* Odometer */}
                        <td className='px-4 py-3 whitespace-nowrap'>
                          {vehicle.is_odometer_broken ? (
                            <span className='inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                              <AlertTriangle className='size-3' />
                              تالف / معفى
                            </span>
                          ) : (
                            <div>
                              <span className='font-mono text-xs font-black tabular-nums text-foreground'>
                                {(vehicle.current_km ?? 0).toLocaleString('en-US')} كم
                              </span>
                              <p className='mt-0.5 font-mono text-[10px] text-muted-foreground'>
                                الكلي: {(vehicle.total_distance ?? 0).toLocaleString('en-US')} كم
                              </p>
                            </div>
                          )}
                        </td>

                        {/* Oil Status */}
                        <td className='px-4 py-3 whitespace-nowrap'>
                          {isOilWarning ? (
                            <span className='inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-rose-700 dark:text-rose-300'>
                              <AlertTriangle className='size-3' />
                              غيار زيت ({drivenSinceOil.toLocaleString('en-US')} كم)
                            </span>
                          ) : (
                            <span className='inline-flex rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                              باقي {Math.round(vehicle.remaining_oil_km || 0)} كم
                            </span>
                          )}
                          <p className='mt-0.5 font-mono text-[10px] text-muted-foreground'>
                            آخر غيار: {(vehicle.last_oil_change_km ?? 0).toLocaleString('en-US')} كم
                          </p>
                        </td>

                        {/* Operational Status */}
                        <td className='px-4 py-3 whitespace-nowrap'>
                          {inField ? (
                            <span className='inline-flex items-center gap-1.5 rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300'>
                              <span className='size-1.5 animate-pulse rounded-full bg-sky-500' />
                              في الميدان
                            </span>
                          ) : vehicle.status === 'MAINTENANCE' ? (
                            <span className='inline-flex rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300'>
                              في الصيانة
                            </span>
                          ) : (
                            <span className='inline-flex rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300'>
                              متاح
                            </span>
                          )}
                        </td>

                        {/* Registration Image */}
                        <td className='px-4 py-3 text-center whitespace-nowrap'>
                          {vehicle.registration_image ? (
                            <button
                              type='button'
                              onClick={() => {
                                setPreviewFallbackTried(false);
                                setPreviewLoadError(false);
                                setPreviewImage({
                                  url: vehicle.registration_image!,
                                  title: `استمارة المركبة (${vehicle.plate_number})`
                                });
                              }}
                              className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-500/12 px-3 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300'
                            >
                              <FileText className='size-3.5' />
                              <span>عرض</span>
                            </button>
                          ) : (
                            <span className='text-xs text-muted-foreground/40'>—</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className='px-4 py-3 text-center whitespace-nowrap'>
                          <div className='inline-flex items-center justify-center gap-1'>
                            <button
                              type='button'
                              onClick={() => setOilChangingVehicle(vehicle)}
                              title='تسجيل تغيير زيت'
                              className={cn(
                                'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors',
                                isOilWarning
                                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                              )}
                            >
                              <Droplet className='size-3.5' />
                              <span className='hidden xl:inline'>زيت</span>
                            </button>
                            <button
                              type='button'
                              onClick={() => handleOpenEdit(vehicle)}
                              title='تعديل'
                              className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                            >
                              <Pencil className='size-3.5' />
                            </button>
                            <button
                              type='button'
                              onClick={() => setDeleteTarget(vehicle)}
                              title='حذف'
                              className='flex size-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
                            >
                              <Trash2 className='size-3.5' />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {filteredVehicles.length > PAGE_SIZE && (
            <div className='flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/20 px-5 py-3.5'>
              <p className='text-xs font-semibold text-muted-foreground'>
                عرض{' '}
                <span className='font-mono font-bold text-foreground'>
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredVehicles.length)}
                </span>{' '}
                من أصل{' '}
                <span className='font-mono font-bold text-foreground'>
                  {filteredVehicles.length}
                </span>{' '}
                مركبة
              </p>
              <div className='flex items-center gap-1.5'>
                <button
                  type='button'
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
                >
                  <ChevronRight className='size-3.5' />
                  <span>السابق</span>
                </button>
                <span className='px-2.5 font-mono text-xs font-extrabold text-foreground'>
                  {page} / {totalPages}
                </span>
                <button
                  type='button'
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className='inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
                >
                  <span>التالي</span>
                  <ChevronLeft className='size-3.5' />
                </button>
              </div>
            </div>
          )}
        </motion.section>
      </div>

      {/* Create Vehicle Sheet (Left-Sliding in RTL + Live SaudiPlate Preview) */}
      <Sheet open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col p-0 sm:max-w-lg'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 p-6 text-right'>
            <SheetTitle className='flex items-center gap-2 text-base font-extrabold'>
              <Bike className='size-5 text-[#e15200]' />
              إضافة دباب / مركبة جديدة
            </SheetTitle>
            <SheetDescription className='text-xs'>
              سجّل بيانات المركبة لتتبع العداد ومواعيد غيار الزيت تلقائياً
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmitCreate} className='flex min-h-0 flex-1 flex-col'>
            <div className='flex-1 space-y-4 overflow-y-auto px-6 py-5'>
              {/* Live Saudi Plate Preview */}
              <div className='flex justify-center rounded-2xl bg-muted/40 py-4'>
                <SaudiPlate plate={plateNumber} size='sm' />
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>
                    رقم اللوحة / الدباب *
                  </label>
                  <Input
                    placeholder='مثال: 2565 أ ب ج'
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    required
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>نوع المركبة</label>
                  <NativeSelect
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className='h-10 w-full rounded-xl'
                  >
                    <option value='motorcycle'>دراجة نارية (دباب)</option>
                    <option value='car'>سيارة</option>
                  </NativeSelect>
                </div>
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>الماركة</label>
                  <Input
                    placeholder='مثال: هوندا، ياماها'
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className='h-10 rounded-xl'
                  />
                </div>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>الموديل</label>
                  <Input
                    placeholder='مثال: 2024'
                    value={modelYear}
                    onChange={(e) => setModelYear(e.target.value)}
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>الفرع *</label>
                  <NativeSelect
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className='h-10 w-full rounded-xl'
                  >
                    {branches.length > 0 ? (
                      branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))
                    ) : (
                      <option value={DEFAULT_BRANCH_ID}>الفرع الأول</option>
                    )}
                  </NativeSelect>
                </div>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>رقم المفتاح</label>
                  <Input
                    placeholder='مثال: 12'
                    value={keyNumber}
                    onChange={(e) => setKeyNumber(e.target.value)}
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
              </div>

              <div className='space-y-2.5 rounded-2xl border border-border/70 bg-muted/20 p-3.5'>
                <label className='flex items-center justify-between text-xs font-bold text-foreground'>
                  <span className='flex items-center gap-1.5'>
                    <Users className='size-3.5 text-[#e15200]' />
                    ربط المركبة بمندوب أو أكثر (اختياري)
                  </span>
                  {assignedEmployeeIds.length > 0 && (
                    <span className='rounded-full bg-[#ffe2ce] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#c94700] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'>
                      {assignedEmployeeIds.length} محدد
                    </span>
                  )}
                </label>

                {assignedEmployeeIds.length > 0 && (
                  <div className='flex flex-wrap gap-1.5'>
                    {assignedEmployeeIds.map((empId) => {
                      const emp = employees.find((e) => e.id === empId);
                      if (!emp) return null;
                      return (
                        <span
                          key={empId}
                          className='inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground'
                        >
                          <User className='size-3 text-muted-foreground' />
                          <span>{emp.name}</span>
                          <button
                            type='button'
                            onClick={() =>
                              setAssignedEmployeeIds((prev) => prev.filter((id) => id !== empId))
                            }
                            className='flex size-4 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-500/15 hover:text-rose-600'
                            title='إزالة المندوب'
                          >
                            <X className='size-3' />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                <EmployeeSearchSelect
                  employees={employees.filter(
                    (e) => !assignedEmployeeIds.includes(e.id) && !isAbscondedOrResigned(e)
                  )}
                  value=''
                  onChange={(val) => {
                    if (val && !assignedEmployeeIds.includes(val)) {
                      setAssignedEmployeeIds((prev) => [...prev, val]);
                    }
                  }}
                  placeholder='ابحث لإضافة مندوب (يمكن إضافة أكثر من مندوب)...'
                />
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>
                    العداد الحالي (كم)
                  </label>
                  <Input
                    type='number'
                    step='any'
                    placeholder='12345'
                    value={currentKm}
                    onChange={(e) => setCurrentKm(e.target.value)}
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>
                    عداد آخر زيت (كم)
                  </label>
                  <Input
                    type='number'
                    step='any'
                    placeholder='12000'
                    value={lastOilKm}
                    onChange={(e) => setLastOilKm(e.target.value)}
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
              </div>

              <div className='flex items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3.5'>
                <div className='space-y-0.5'>
                  <p className='flex items-center gap-1.5 text-xs font-bold text-foreground'>
                    <AlertTriangle className='size-3.5 text-amber-500' />
                    عداد المسافات معطل / تالف
                  </p>
                  <p className='text-[11px] text-muted-foreground'>
                    يُعفى المندوب من تصوير وإدخال قراءة العداد عند بدء وإنهاء الشفت
                  </p>
                </div>
                <Switch checked={isOdometerBroken} onCheckedChange={setIsOdometerBroken} />
              </div>

              <ImageUploader
                value={registrationImage}
                onChange={setRegistrationImage}
                label='صورة استمارة الدباب / المركبة'
                category='registration'
                description='تظهر الاستمارة تلقائياً في وثائق المندوب المرتبط بهذا الدباب'
              />

              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>ملاحظات</label>
                <Input
                  placeholder='أي ملاحظات خاصة بالمركبة...'
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className='h-10 rounded-xl'
                />
              </div>
            </div>

            <SheetFooter className='flex-row gap-2 border-t border-border/60 bg-muted/20 p-4'>
              <Button
                type='button'
                variant='outline'
                className='min-h-10 flex-1 rounded-full'
                onClick={() => setIsCreateOpen(false)}
                disabled={createMutation.isPending}
              >
                إلغاء
              </Button>
              <Button
                type='submit'
                variant='brand'
                className='min-h-10 flex-1 rounded-full font-bold'
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? 'جاري الحفظ...' : 'حفظ الدباب'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Edit Vehicle Sheet (Left-Sliding in RTL + Live SaudiPlate Preview) */}
      <Sheet open={!!editingVehicle} onOpenChange={(open) => !open && setEditingVehicle(null)}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col p-0 sm:max-w-lg'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 p-6 text-right'>
            <SheetTitle className='flex items-center gap-2 text-base font-extrabold'>
              <Pencil className='size-4 text-[#e15200]' />
              تعديل بيانات الدباب ({editingVehicle?.plate_number})
            </SheetTitle>
            <SheetDescription className='text-xs'>
              تعديل اللوحة، العداد، الاستمارة، المندوب المعين، أو الحالة التشغيلية
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmitEdit} className='flex min-h-0 flex-1 flex-col'>
            <div className='flex-1 space-y-4 overflow-y-auto px-6 py-5'>
              {/* Live Saudi Plate Preview */}
              <div className='flex justify-center rounded-2xl bg-muted/40 py-4'>
                <SaudiPlate plate={plateNumber} size='sm' />
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>
                    رقم اللوحة / الدباب *
                  </label>
                  <Input
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    required
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>الحالة التشغيلية</label>
                  <NativeSelect
                    value={vehicleStatus}
                    onChange={(e) => setVehicleStatus(e.target.value)}
                    className='h-10 w-full rounded-xl'
                  >
                    <option value='AVAILABLE'>متاح للاستخدام</option>
                    <option value='IN_USE'>في شفت عمل</option>
                    <option value='MAINTENANCE'>في الصيانة</option>
                  </NativeSelect>
                </div>
              </div>

              <div className='grid grid-cols-3 gap-3'>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>النوع</label>
                  <NativeSelect
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className='h-10 w-full rounded-xl'
                  >
                    <option value='motorcycle'>دراجة نارية</option>
                    <option value='car'>سيارة</option>
                  </NativeSelect>
                </div>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>الماركة</label>
                  <Input
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className='h-10 rounded-xl'
                  />
                </div>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>الموديل</label>
                  <Input
                    value={modelYear}
                    onChange={(e) => setModelYear(e.target.value)}
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>الفرع *</label>
                  <NativeSelect
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className='h-10 w-full rounded-xl'
                  >
                    {branches.length > 0 ? (
                      branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))
                    ) : (
                      <option value={DEFAULT_BRANCH_ID}>الفرع الأول</option>
                    )}
                  </NativeSelect>
                </div>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>رقم المفتاح</label>
                  <Input
                    value={keyNumber}
                    onChange={(e) => setKeyNumber(e.target.value)}
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
              </div>

              <div className='space-y-2.5 rounded-2xl border border-border/70 bg-muted/20 p-3.5'>
                <label className='flex items-center justify-between text-xs font-bold text-foreground'>
                  <span className='flex items-center gap-1.5'>
                    <Users className='size-3.5 text-[#e15200]' />
                    المندوبون المرتبطون بهذه المركبة
                  </span>
                  {assignedEmployeeIds.length > 0 && (
                    <span className='rounded-full bg-[#ffe2ce] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#c94700] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'>
                      {assignedEmployeeIds.length} محدد
                    </span>
                  )}
                </label>

                {assignedEmployeeIds.length > 0 && (
                  <div className='flex flex-wrap gap-1.5'>
                    {assignedEmployeeIds.map((empId) => {
                      const emp = employees.find((e) => e.id === empId);
                      if (!emp) return null;
                      return (
                        <span
                          key={empId}
                          className='inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground'
                        >
                          <User className='size-3 text-muted-foreground' />
                          <span>{emp.name}</span>
                          <button
                            type='button'
                            onClick={() =>
                              setAssignedEmployeeIds((prev) => prev.filter((id) => id !== empId))
                            }
                            className='flex size-4 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-500/15 hover:text-rose-600'
                            title='إزالة المندوب'
                          >
                            <X className='size-3' />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                <EmployeeSearchSelect
                  employees={employees.filter(
                    (e) => !assignedEmployeeIds.includes(e.id) && !isAbscondedOrResigned(e)
                  )}
                  value=''
                  onChange={(val) => {
                    if (val && !assignedEmployeeIds.includes(val)) {
                      setAssignedEmployeeIds((prev) => [...prev, val]);
                    }
                  }}
                  placeholder='ابحث لإضافة مندوب آخر لنفس المركبة...'
                />
              </div>

              <div className='grid grid-cols-2 gap-3'>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>
                    العداد الحالي (كم)
                  </label>
                  <Input
                    type='number'
                    step='any'
                    value={currentKm}
                    onChange={(e) => setCurrentKm(e.target.value)}
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
                <div className='space-y-1'>
                  <label className='text-xs font-bold text-muted-foreground'>
                    عداد آخر زيت (كم)
                  </label>
                  <Input
                    type='number'
                    step='any'
                    value={lastOilKm}
                    onChange={(e) => setLastOilKm(e.target.value)}
                    className='h-10 rounded-xl font-mono'
                  />
                </div>
              </div>

              <div className='flex items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3.5'>
                <div className='space-y-0.5'>
                  <p className='flex items-center gap-1.5 text-xs font-bold text-foreground'>
                    <AlertTriangle className='size-3.5 text-amber-500' />
                    عداد المسافات معطل / تالف
                  </p>
                  <p className='text-[11px] text-muted-foreground'>
                    يُعفى المندوب من تصوير وإدخال قراءة العداد عند بدء وإنهاء الشفت
                  </p>
                </div>
                <Switch checked={isOdometerBroken} onCheckedChange={setIsOdometerBroken} />
              </div>

              <ImageUploader
                value={registrationImage}
                onChange={setRegistrationImage}
                label='صورة استمارة الدباب / المركبة'
                category='registration'
                description='تظهر الاستمارة تلقائياً في وثائق المندوب المرتبط بهذا الدباب'
              />

              <div className='space-y-1'>
                <label className='text-xs font-bold text-muted-foreground'>ملاحظات</label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className='h-10 rounded-xl'
                />
              </div>
            </div>

            <SheetFooter className='flex-row gap-2 border-t border-border/60 bg-muted/20 p-4'>
              <Button
                type='button'
                variant='outline'
                className='min-h-10 flex-1 rounded-full'
                onClick={() => setEditingVehicle(null)}
                disabled={updateMutation.isPending}
              >
                إلغاء
              </Button>
              <Button
                type='submit'
                variant='brand'
                className='min-h-10 flex-1 rounded-full font-bold'
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? 'جاري التحديث...' : 'حفظ التعديلات'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف المركبة</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف المركبة رقم ({deleteTarget?.plate_number})؟ لا يمكن التراجع عن هذا
              الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={deleteMutation.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deleteMutation.isPending ? 'جاري الحذف...' : 'نعم، احذف المركبة'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Oil Change Confirmation Modal */}
      <Dialog
        open={!!oilChangingVehicle}
        onOpenChange={(open) => !open && setOilChangingVehicle(null)}
      >
        <DialogContent className='sm:max-w-[420px]' dir='rtl'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2 text-base font-extrabold text-rose-600'>
              <Droplet className='size-5' />
              تسجيل غيار زيت
            </DialogTitle>
            <DialogDescription className='text-xs'>
              سيتم تصفير عداد الزيت لتكون قراءة آخر غيار مساوية للعداد الحالي وخصم عبوة زيت من
              المخزن تلقائياً.
            </DialogDescription>
          </DialogHeader>

          {oilChangingVehicle && (
            <div className='space-y-3'>
              <div className='flex justify-center rounded-2xl bg-muted/40 py-3'>
                <SaudiPlate plate={oilChangingVehicle.plate_number} size='xs' />
              </div>
              <div className='space-y-2 rounded-2xl border bg-muted/30 p-4 text-xs'>
                <div className='flex justify-between'>
                  <span className='text-muted-foreground'>العداد الحالي:</span>
                  <span className='font-mono font-bold'>
                    {(oilChangingVehicle.current_km ?? 0).toLocaleString('en-US')} كم
                  </span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-muted-foreground'>المسافة منذ آخر غيار:</span>
                  <span className='font-mono font-bold text-rose-600'>
                    {Math.max(
                      0,
                      (oilChangingVehicle.current_km || 0) -
                        (oilChangingVehicle.last_oil_change_km || 0)
                    ).toLocaleString('en-US')}{' '}
                    كم
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className='gap-2 pt-2'>
            <Button
              type='button'
              variant='outline'
              className='rounded-full'
              onClick={() => setOilChangingVehicle(null)}
              disabled={oilChangeMutation.isPending}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              variant='destructive'
              className='gap-1.5 rounded-full font-bold'
              onClick={() =>
                oilChangingVehicle && oilChangeMutation.mutate(oilChangingVehicle.id)
              }
              disabled={oilChangeMutation.isPending}
            >
              {oilChangeMutation.isPending ? (
                <Loader2 className='size-4 animate-spin' />
              ) : (
                <Droplet className='size-4' />
              )}
              تأكيد غيار الزيت
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Registration Image Preview Dialog */}
      <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl' dir='rtl'>
          <DialogHeader>
            <DialogTitle className='flex items-center gap-2 text-base font-extrabold'>
              <FileText className='size-5 text-[#e15200]' />
              {previewImage?.title || 'صورة استمارة المركبة'}
            </DialogTitle>
          </DialogHeader>
          <div className='flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-2xl bg-muted/30 p-3'>
            {previewImage?.url ? (
              previewLoadError ? (
                <div className='flex flex-col items-center justify-center gap-2 p-6 text-center'>
                  <AlertTriangle className='size-8 text-amber-500' />
                  <p className='text-sm font-semibold text-foreground'>
                    تعذر عرض الصورة داخل النافذة
                  </p>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolveRegistrationImageUrl(previewImage.url, previewFallbackTried)}
                  alt='استمارة المركبة'
                  referrerPolicy='no-referrer'
                  onError={() => {
                    if (!previewFallbackTried) setPreviewFallbackTried(true);
                    else setPreviewLoadError(true);
                  }}
                  className='max-h-[70vh] w-auto max-w-full rounded-xl object-contain shadow-sm'
                />
              )
            ) : null}
          </div>
          <DialogFooter className='flex items-center justify-between gap-2 sm:justify-between'>
            <Button
              type='button'
              variant='outline'
              className='rounded-full'
              onClick={() => setPreviewImage(null)}
            >
              إغلاق
            </Button>
            {previewImage?.url && (
              <a
                href={resolveRegistrationImageUrl(previewImage.url, true)}
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex items-center gap-1.5 text-xs font-bold text-[#e15200] hover:underline'
              >
                <ExternalLink className='size-3.5' />
                فتح الصورة الأصلية
              </a>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
