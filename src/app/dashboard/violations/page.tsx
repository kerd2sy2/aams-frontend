'use client';

import React, { useEffect, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { violationApi, employeeApi, vehicleApi } from '@/lib/aams/services';
import type { TrafficViolation, Employee, Vehicle } from '@/types/aams';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import { ViolationsTable } from '@/components/aams/violations/ViolationsTable';
import { ViolationPaymentDialog } from '@/components/aams/violations/ViolationPaymentDialog';
import {
  ViolationFormSheet,
  type ViolationFormState
} from '@/components/aams/violations/ViolationFormSheet';

const INITIAL_FORM: ViolationFormState = {
  violationNumber: '',
  employeeId: '',
  vehiclePlate: '',
  amount: '',
  paidAmount: '',
  reason: 'تجاوز سرعة',
  violationDate: '',
  city: 'الرياض',
  status: 'RECORDED',
  notes: ''
};

export default function ViolationsPage() {
  const [violations, setViolations] = useState<TrafficViolation[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('ALL');
  const [search] = usePageSearch('ابحث في المخالفات برقم المخالفة أو المندوب...');
  const [startDate] = useState('');
  const [endDate] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingViolation, setEditingViolation] = useState<TrafficViolation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<ViolationFormState>(INITIAL_FORM);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [payingViolation, setPayingViolation] = useState<TrafficViolation | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  const handleFormChange = <K extends keyof ViolationFormState>(
    field: K,
    value: ViolationFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const fetchViolations = async () => {
    setLoading(true);
    try {
      const res = await violationApi.getAll({
        record_type: 'TRAFFIC',
        status: activeTab === 'ALL' ? undefined : activeTab,
        search,
        start_date: startDate,
        end_date: endDate,
        limit: 200
      });
      setViolations(res.data || []);
    } catch {
      toast.error('فشل في جلب قائمة المخالفات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchViolations();
  }, [activeTab, startDate, endDate]);

  useEffect(() => {
    employeeApi
      .getAll({ limit: 500 })
      .then((res) => setEmployees(res.data || []))
      .catch(() => {});
    vehicleApi
      .getAll({ limit: 500 })
      .then((res) => setVehicles(res.data || []))
      .catch(() => {});
  }, []);

  const handleOpenAdd = () => {
    setEditingViolation(null);
    setForm({ ...INITIAL_FORM, violationDate: getTodayRiyadh() });
    setModalOpen(true);
  };

  const handleOpenEdit = (v: TrafficViolation) => {
    setEditingViolation(v);
    setForm({
      violationNumber: v.violation_number || '',
      employeeId: v.employee_id || '',
      vehiclePlate: v.vehicle_plate || '',
      amount: v.amount?.toString() || '',
      paidAmount: (v.paid_amount || 0).toString(),
      reason: v.reason || 'تجاوز سرعة',
      violationDate: v.violation_date ? v.violation_date.split('T')[0] : getTodayRiyadh(),
      city: v.city || 'الرياض',
      status: v.status || 'RECORDED',
      notes: v.notes || ''
    });
    setModalOpen(true);
  };

  const handleOpenPayment = (v: TrafficViolation) => {
    setPayingViolation(v);
    const remaining = Math.max(0, (v.amount || 0) - (v.paid_amount || 0));
    setPaymentAmount(remaining > 0 ? remaining.toString() : '');
    setPaymentModalOpen(true);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingViolation) return;
    const payVal = parseFloat(paymentAmount);
    if (!payVal || payVal <= 0) {
      toast.error('يرجى إدخال مبلغ صحيح للدفعة');
      return;
    }

    setPaymentSubmitting(true);
    try {
      await violationApi.update(payingViolation.id, { add_payment: payVal });
      toast.success(`تم تسجيل دفعة بقيمة ${payVal.toLocaleString('ar-SA')} ر.س بنجاح`);
      setPaymentModalOpen(false);
      fetchViolations();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'فشل في تسجيل الدفعة');
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.amount || parseFloat(form.amount) <= 0) {
      toast.error('يرجى إدخال مبلغ صحيح للمخالفة');
      return;
    }

    setSubmitting(true);
    try {
      const resolvedPaidAmount =
        form.status === 'RECORDED'
          ? 0
          : form.status === 'DEDUCTED' || form.status === 'PAID'
            ? parseFloat(form.amount)
            : form.paidAmount
              ? parseFloat(form.paidAmount)
              : 0;
      const payload: Partial<TrafficViolation> = {
        violation_number: form.violationNumber,
        employee_id: form.employeeId || undefined,
        vehicle_plate: form.vehiclePlate,
        amount: parseFloat(form.amount),
        paid_amount: resolvedPaidAmount,
        reason: form.reason,
        violation_date: form.violationDate,
        city: form.city,
        status: form.status,
        record_type: 'TRAFFIC',
        notes: form.notes
      };

      if (editingViolation) {
        await violationApi.update(editingViolation.id, payload);
        toast.success('تم تعديل بيانات المخالفة بنجاح');
      } else {
        await violationApi.create(payload);
        toast.success('تم تسجيل المخالفة بنجاح');
      }

      setModalOpen(false);
      fetchViolations();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'حدث خطأ أثناء حفظ المخالفة');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه المخالفة؟')) return;
    try {
      await violationApi.delete(id);
      toast.success('تم حذف المخالفة بنجاح');
      fetchViolations();
    } catch {
      toast.error('فشل في حذف المخالفة');
    }
  };

  const filteredViolations = violations.filter((v) => {
    if (!search.trim()) return true;
    return smartMatch(search, v.violation_number, v.vehicle_plate, v.reason, v.employee?.name);
  });

  return (
    <PageContainer
      pageTitle='المخالفات المرورية'
      pageDescription='تسجيل ومتابعة المخالفات المرورية ونظام التقسيط والتجزئة للمناديب'
      pageHeaderAction={
        <Button onClick={handleOpenAdd} className='gap-2 font-bold shadow-xs'>
          <Icons.add className='size-4' />
          تسجيل مخالفة جديدة
        </Button>
      }
    >
      <div className='flex flex-1 flex-col gap-4' dir='rtl'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <select
            aria-label='حالة المخالفة'
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value)}
            className='h-11 rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground outline-none focus:border-ring md:h-9 md:rounded-lg md:text-xs'
          >
            <option value='ALL'>كل المخالفات</option>
            <option value='RECORDED'>مسجلة</option>
            <option value='PARTIAL'>مخصومة جزئياً</option>
            <option value='DEDUCTED'>تم الخصم</option>
            <option value='DISPUTED'>معترض عليها</option>
          </select>
          <Button variant='outline' size='icon' onClick={fetchViolations} title='تحديث'>
            <Icons.refresh className='size-4' />
          </Button>
        </div>

        <ViolationsTable
          violations={filteredViolations}
          loading={loading}
          onOpenPayment={handleOpenPayment}
          onOpenEdit={handleOpenEdit}
          onDelete={handleDelete}
        />

        <ViolationPaymentDialog
          open={paymentModalOpen}
          onOpenChange={setPaymentModalOpen}
          payingViolation={payingViolation}
          paymentAmount={paymentAmount}
          onPaymentAmountChange={setPaymentAmount}
          submitting={paymentSubmitting}
          onSubmit={handlePaymentSubmit}
        />

        <ViolationFormSheet
          open={modalOpen}
          onOpenChange={setModalOpen}
          editingViolation={editingViolation}
          form={form}
          onFormChange={handleFormChange}
          employees={employees}
          vehicles={vehicles}
          submitting={submitting}
          onSubmit={handleSubmit}
        />
      </div>
    </PageContainer>
  );
}
