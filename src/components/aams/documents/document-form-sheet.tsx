'use client';

import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import type { Employee, EmployeeDocument } from '@/types/aams';

interface DocumentFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingDoc: EmployeeDocument | null;
  employees: Employee[];
  employeeId: string;
  onEmployeeIdChange: (val: string) => void;
  docType: string;
  onDocTypeChange: (val: string) => void;
  title: string;
  onTitleChange: (val: string) => void;
  docNumber: string;
  onDocNumberChange: (val: string) => void;
  fileUrl: string;
  onFileUrlChange: (val: string) => void;
  fileName: string;
  onClearFile: () => void;
  issueDate: string;
  onIssueDateChange: (val: string) => void;
  expiryDate: string;
  onExpiryDateChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  uploading: boolean;
  submitting: boolean;
  onFileUpload: (file: File) => Promise<void>;
  onSubmit: (e: React.FormEvent) => void;
}

export function DocumentFormSheet({
  open,
  onOpenChange,
  editingDoc,
  employees,
  employeeId,
  onEmployeeIdChange,
  docType,
  onDocTypeChange,
  title,
  onTitleChange,
  docNumber,
  onDocNumberChange,
  fileUrl,
  onFileUrlChange,
  fileName,
  onClearFile,
  issueDate,
  onIssueDateChange,
  expiryDate,
  onExpiryDateChange,
  notes,
  onNotesChange,
  uploading,
  submitting,
  onFileUpload,
  onSubmit
}: DocumentFormSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='sm:max-w-lg w-full p-0 flex flex-col'>
        <SheetHeader className='p-6'>
          <SheetTitle>{editingDoc ? 'تعديل المستند' : 'إضافة مستند جديد'}</SheetTitle>
          <SheetDescription>أدخل تفاصيل الوثيقة والمندوب وتاريخ الانتهاء</SheetDescription>
        </SheetHeader>

        <form onSubmit={onSubmit} className='flex-1 flex flex-col min-h-0'>
          <div className='flex-1 overflow-y-auto px-6 py-5 space-y-4'>
            <div className='space-y-1.5'>
              <Label className='text-xs font-medium text-muted-foreground'>المندوب المعني *</Label>
              <EmployeeSearchSelect
                employees={employees}
                value={employeeId}
                onChange={(val) => onEmployeeIdChange(val || '')}
                placeholder='اختر المندوب (اكتب أول حرفين للبحث)...'
              />
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-medium text-muted-foreground'>نوع الوثيقة *</Label>
                <Select value={docType} onValueChange={(val) => onDocTypeChange(val || '')}>
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='نوع الوثيقة' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='CONTRACT'>عقد عمل</SelectItem>
                    <SelectItem value='PROMISSORY_NOTE'>سند لأمر</SelectItem>
                    <SelectItem value='DRIVING_LICENSE'>رخصة قيادة</SelectItem>
                    <SelectItem value='VEHICLE_REGISTRATION'>استمارة مركبة</SelectItem>
                    <SelectItem value='CRIMINAL_RECORD'>شهادة خلو سوابق</SelectItem>
                    <SelectItem value='MEDICAL_INSURANCE'>تأمين طبي</SelectItem>
                    <SelectItem value='OTHER'>مستند آخر</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-1.5'>
                <Label className='text-xs font-medium text-muted-foreground'>عنوان الوثيقة *</Label>
                <Input
                  value={title}
                  onChange={(e) => onTitleChange(e.target.value)}
                  placeholder='مثال: رخصة قيادة خصوصي'
                  required
                />
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-medium text-muted-foreground'>
                  رقم الوثيقة / السجل
                </Label>
                <Input
                  value={docNumber}
                  onChange={(e) => onDocNumberChange(e.target.value)}
                  placeholder='مثال: 108477289'
                />
              </div>
              <div className='space-y-1.5'>
                <Label className='text-xs font-medium text-muted-foreground'>
                  رابط الملف (URL اختياري)
                </Label>
                <Input
                  value={fileUrl}
                  onChange={(e) => onFileUrlChange(e.target.value)}
                  placeholder='https://...'
                  dir='ltr'
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-medium text-muted-foreground'>رفع ملف مرفق</Label>
              <div
                className={`relative border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                  uploading
                    ? 'border-primary/50 bg-primary/5'
                    : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
                }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={async (e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.files[0];
                  if (dropped) await onFileUpload(dropped);
                }}
              >
                <input
                  ref={fileInputRef}
                  type='file'
                  className='hidden'
                  accept='image/*,.pdf,.mp4,.mov,.avi,.mkv,.webm,.doc,.docx,.xls,.xlsx'
                  onChange={async (e) => {
                    const picked = e.target.files?.[0];
                    if (picked) await onFileUpload(picked);
                    e.target.value = '';
                  }}
                />
                {uploading ? (
                  <div className='flex flex-col items-center gap-2 py-2'>
                    <div className='size-8 rounded-full border-2 border-primary border-t-transparent animate-spin' />
                    <p className='text-sm text-muted-foreground'>جارٍ رفع الملف...</p>
                  </div>
                ) : fileName ? (
                  <div className='flex items-center justify-between px-2'>
                    <div className='flex items-center gap-2 text-sm'>
                      <Icons.page className='size-4 text-primary' />
                      <span className='font-medium truncate max-w-[200px]'>{fileName}</span>
                    </div>
                    <button
                      type='button'
                      className='text-xs text-red-500 hover:underline'
                      onClick={(e) => {
                        e.stopPropagation();
                        onClearFile();
                      }}
                    >
                      حذف
                    </button>
                  </div>
                ) : (
                  <div className='flex flex-col items-center gap-1 py-2'>
                    <Icons.upload className='size-6 text-muted-foreground' />
                    <p className='text-sm text-muted-foreground'>ادفع ملفاً أو اضغط للاختيار</p>
                    <p className='text-xs text-muted-foreground/60'>صور، PDF، فيديو حتى 50 ميجا</p>
                  </div>
                )}
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label className='text-xs font-medium text-muted-foreground'>تاريخ الإصدار</Label>
                <Input
                  type='date'
                  value={issueDate}
                  onChange={(e) => onIssueDateChange(e.target.value)}
                />
              </div>
              <div className='space-y-1.5'>
                <Label className='text-xs font-medium text-muted-foreground'>تاريخ الانتهاء</Label>
                <Input
                  type='date'
                  value={expiryDate}
                  onChange={(e) => onExpiryDateChange(e.target.value)}
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs font-medium text-muted-foreground'>ملاحظات</Label>
              <Textarea
                value={notes}
                onChange={(e) => onNotesChange(e.target.value)}
                placeholder='أي ملاحظات حول الوثيقة...'
                rows={3}
              />
            </div>
          </div>

          <SheetFooter className='p-4 border-t bg-muted/20 flex items-center justify-end gap-2'>
            <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button
              type='submit'
              disabled={submitting}
              className='bg-emerald-600 hover:bg-emerald-700 text-white'
            >
              {submitting ? 'جارٍ الحفظ...' : editingDoc ? 'حفظ التعديلات' : 'إضافة الوثيقة'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
