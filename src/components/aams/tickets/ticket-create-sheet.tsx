'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import { ticketApi } from '@/lib/aams/services';
import type { Employee } from '@/types/aams';

interface TicketCreateSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: Employee[];
  onCreated: () => void;
}

export function TicketCreateSheet({
  open,
  onOpenChange,
  employees,
  onCreated
}: TicketCreateSheetProps) {
  const [employeeId, setEmployeeId] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('OPERATIONAL');
  const [priority, setPriority] = useState('MEDIUM');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setEmployeeId('');
    setSubject('');
    setCategory('OPERATIONAL');
    setPriority('MEDIUM');
    setDescription('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      toast.error('يرجى كتابة عنوان التذكرة وتفاصيل المشكلة');
      return;
    }

    setSubmitting(true);
    try {
      await ticketApi.create({
        employee_id: employeeId || undefined,
        subject: subject.trim(),
        category,
        priority,
        status: 'OPEN',
        description: description.trim()
      });
      toast.success('تم فتح التذكرة بنجاح');
      resetForm();
      onOpenChange(false);
      onCreated();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || 'تعذر فتح التذكرة');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex w-full flex-col p-0 sm:max-w-lg' dir='rtl'>
        <SheetHeader className='border-b border-border px-6 py-4'>
          <SheetTitle className='text-base font-extrabold'>فتح تذكرة دعم جديدة</SheetTitle>
          <SheetDescription className='text-xs'>
            سجّل شكوى أو بلاغاً لمندوب وحدد التصنيف ومستوى الأولوية
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className='flex min-h-0 flex-1 flex-col'>
          <div className='flex-1 space-y-4 overflow-y-auto px-6 py-5'>
            <div className='space-y-1.5'>
              <Label className='text-xs font-bold text-muted-foreground'>
                المندوب صاحب المشكلة
              </Label>
              <EmployeeSearchSelect
                employees={employees}
                value={employeeId}
                onChange={(val) => setEmployeeId(val || '')}
                placeholder='اختر المندوب (اكتب الاسم أو رقم المفتاح)...'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-bold text-muted-foreground'>موضوع المشكلة *</Label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder='مثال: مشكلة في مستحقات الأسبوع أو عطل بالدباب'
                required
              />
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-bold text-muted-foreground'>التصنيف *</Label>
                <Select value={category} onValueChange={(val) => setCategory(val || 'OPERATIONAL')}>
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='التصنيف' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='OPERATIONAL'>تشغيلي / طلبات</SelectItem>
                    <SelectItem value='FINANCIAL'>مالي / مستحقات</SelectItem>
                    <SelectItem value='VEHICLE'>مركبات ودبابات</SelectItem>
                    <SelectItem value='APPLICATION'>تطبيق ونظام</SelectItem>
                    <SelectItem value='OTHER'>عام / أخرى</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs font-bold text-muted-foreground'>الأولوية</Label>
                <Select value={priority} onValueChange={(val) => setPriority(val || 'MEDIUM')}>
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='الأولوية' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='LOW'>منخفض</SelectItem>
                    <SelectItem value='MEDIUM'>متوسط</SelectItem>
                    <SelectItem value='HIGH'>عالي</SelectItem>
                    <SelectItem value='URGENT'>عاجل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-bold text-muted-foreground'>تفاصيل المشكلة *</Label>
              <Textarea
                placeholder='اشرح المشكلة بالتفصيل...'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={4}
              />
            </div>
          </div>

          <SheetFooter className='flex items-center justify-end gap-2 border-t border-border bg-muted/20 px-6 py-3.5'>
            <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button
              type='submit'
              disabled={submitting}
              className='bg-[#e15200] text-white hover:bg-[#c84800]'
            >
              {submitting ? 'جارٍ الفتح...' : 'فتح التذكرة'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
