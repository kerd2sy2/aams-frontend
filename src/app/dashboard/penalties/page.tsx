'use client';

import React, { useEffect, useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePageSearch } from '@/components/layout/dashboard-search-context';
import { smartMatch } from '@/lib/aams/smart-search';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { violationApi, employeeApi } from '@/lib/aams/services';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import type { TrafficViolation, Employee } from '@/types/aams';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import { PenaltiesTable } from '@/components/aams/penalties/penalties-table';
import { PenaltyPaymentDialog } from '@/components/aams/penalties/penalty-payment-dialog';
import { PenaltyFormSheet } from '@/components/aams/penalties/penalty-form-sheet';

export default function PenaltiesPage() {
  const [penalties, setPenalties] = useState<TrafficViolation[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('ALL');
  const [search] = usePageSearch('ابحث في الجزاءات باسم الموظف أو رقم الجزاء...');
  const [startDate] = useState('');
  const [endDate] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPenalty, setEditingPenalty] = useState<TrafficViolation | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [payingPenalty, setPayingPenalty] = useState<TrafficViolation | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  const [penaltyNumber, setPenaltyNumber] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [amount, setAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [reason, setReason] = useState('تأخير عن الدوام');
  const [penaltyDate, setPenaltyDate] = useState(getTodayRiyadh());
  const [status, setStatus] = useState('RECORDED');
  const [notes, setNotes] = useState('');

  const fetchPenalties = async () => {
    setLoading(true);
    try {
      const res = await violationApi.getAll({
        record_type: 'PENALTY',
        status: activeTab === 'ALL' ? undefined : activeTab,
        search,
        start_date: startDate,
        end_date: endDate,
        limit: 300
      });
      setPenalties(res.data || []);
    } catch {
      toast.error('فشل في جلب قائمة الجزاءات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPenalties();
  }, [activeTab, startDate, endDate]);

  useEffect(() => {
    employeeApi
      .getAll({ limit: 500 })
      .then((res) => setEmployees((res.data || []).filter((e) => !isAbscondedOrResigned(e))))
      .catch(() => {});
  }, []);

  const handleOpenAdd = () => {
    setEditingPenalty(null);
    setPenaltyNumber('');
    setEmployeeId('');
    setAmount('');
    setPaidAmount('');
    setReason('تأخير عن الدوام');
    setPenaltyDate(getTodayRiyadh());
    setStatus('RECORDED');
    setNotes('');
    setModalOpen(true);
  };

  const handleOpenEdit = (p: TrafficViolation) => {
    setEditingPenalty(p);
    setPenaltyNumber(p.violation_number || '');
    setEmployeeId(p.employee_id || '');
    setAmount(p.amount?.toString() || '');
    setPaidAmount((p.paid_amount || 0).toString());
    setReason(p.reason || 'جزاء إداري عام');
    setPenaltyDate(p.violation_date ? p.violation_date.split('T')[0] : getTodayRiyadh());
    setStatus(p.status || 'RECORDED');
    setNotes(p.notes || '');
    setModalOpen(true);
  };

  const handleOpenPayment = (p: TrafficViolation) => {
    setPayingPenalty(p);
    const remaining = Math.max(0, (p.amount || 0) - (p.paid_amount || 0));
    setPaymentAmount(remaining > 0 ? remaining.toString() : '');
    setPaymentModalOpen(true);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingPenalty) return;
    const payVal = parseFloat(paymentAmount);
    if (!payVal || payVal <= 0) {
      toast.error('يرجى إدخال مبلغ صحيح للدفعة');
      return;
    }

    setPaymentSubmitting(true);
    try {
      await violationApi.update(payingPenalty.id, { add_payment: payVal });
      toast.success(`تم تسجيل خصم دفعة بقيمة ${payVal.toLocaleString('ar-SA')} ر.س بنجاح`);
      setPaymentModalOpen(false);
      fetchPenalties();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'فشل في تسجيل الدفعة');
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('يرجى إدخال مبلغ صحيح للجزاء');
      return;
    }
    if (!employeeId) {
      toast.error('يرجى اختيار الموظف أو المندوب المعني بالجزاء');
      return;
    }

    setSubmitting(true);
    try {
      const resolvedPaidAmount =
        status === 'RECORDED'
          ? 0
          : status === 'DEDUCTED' || status === 'PAID'
            ? parseFloat(amount)
            : paidAmount
              ? parseFloat(paidAmount)
              : 0;
      const payload: Partial<TrafficViolation> = {
        violation_number: penaltyNumber || `PEN-${Date.now().toString().slice(-6)}`,
        employee_id: employeeId,
        amount: parseFloat(amount),
        paid_amount: resolvedPaidAmount,
        reason,
        violation_date: penaltyDate,
        status,
        record_type: 'PENALTY',
        notes
      };

      if (editingPenalty) {
        await violationApi.update(editingPenalty.id, payload);
        toast.success('تم تعديل بيانات الجزاء بنجاح');
      } else {
        await violationApi.create(payload);
        toast.success('تم تسجيل الجزاء الإداري بنجاح وإرساله لتطبيق المندوب');
      }

      setModalOpen(false);
      fetchPenalties();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'حدث خطأ أثناء حفظ الجزاء');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الجزاء؟')) return;
    try {
      await violationApi.delete(id);
      toast.success('تم حذف الجزاء بنجاح');
      fetchPenalties();
    } catch {
      toast.error('فشل في حذف الجزاء');
    }
  };

  const filteredPenalties = penalties.filter((p) => {
    if (!search.trim()) return true;
    return smartMatch(
      search,
      p.violation_number,
      p.reason,
      p.employee?.name,
      p.employee?.key_number
    );
  });

  return (
    <PageContainer
      pageTitle='الجزاءات والخصومات الإدارية'
      pageDescription='تسجيل ومتابعة الجزاءات والخصومات المالية للمناديب والموظفين مع نظام التجزئة والتقسيط'
      pageHeaderAction={
        <Button
          onClick={handleOpenAdd}
          className='gap-2 font-bold shadow-xs bg-amber-600 hover:bg-amber-700 text-white'
        >
          <Icons.add className='size-4' />
          تسجيل جزاء جديد
        </Button>
      }
    >
      <div className='flex flex-1 flex-col gap-4' dir='rtl'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <select
            aria-label='حالة الجزاء'
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value)}
            className='h-11 rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground outline-none focus:border-ring md:h-9 md:rounded-lg md:text-xs'
          >
            <option value='ALL'>كل الجزاءات</option>
            <option value='RECORDED'>مسجل</option>
            <option value='PARTIAL'>مخصوم جزئياً</option>
            <option value='DEDUCTED'>تم الخصم</option>
            <option value='DISPUTED'>معترض عليه</option>
          </select>
          <Button variant='outline' size='icon' onClick={fetchPenalties} title='تحديث'>
            <Icons.refresh className='size-4' />
          </Button>
        </div>

        <PenaltiesTable
          loading={loading}
          penalties={filteredPenalties}
          onOpenPayment={handleOpenPayment}
          onOpenEdit={handleOpenEdit}
          onDelete={handleDelete}
        />

        <PenaltyPaymentDialog
          open={paymentModalOpen}
          onOpenChange={setPaymentModalOpen}
          payingPenalty={payingPenalty}
          paymentAmount={paymentAmount}
          onPaymentAmountChange={setPaymentAmount}
          submitting={paymentSubmitting}
          onSubmit={handlePaymentSubmit}
        />

        <PenaltyFormSheet
          open={modalOpen}
          onOpenChange={setModalOpen}
          editingPenalty={editingPenalty}
          employees={employees}
          employeeId={employeeId}
          onEmployeeIdChange={setEmployeeId}
          reason={reason}
          onReasonChange={setReason}
          amount={amount}
          onAmountChange={setAmount}
          paidAmount={paidAmount}
          onPaidAmountChange={setPaidAmount}
          status={status}
          onStatusChange={setStatus}
          penaltyNumber={penaltyNumber}
          onPenaltyNumberChange={setPenaltyNumber}
          penaltyDate={penaltyDate}
          onPenaltyDateChange={setPenaltyDate}
          notes={notes}
          onNotesChange={setNotes}
          submitting={submitting}
          onSubmit={handleSubmit}
        />
      </div>
    </PageContainer>
  );
}
