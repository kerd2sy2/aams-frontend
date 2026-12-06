'use client';

import type React from 'react';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import type { Employee } from '@/types/aams';

interface DocumentActionsModalProps {
  docTitle: string;
  employees: Employee[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  editModalOpen: boolean;
  onEditModalOpenChange: (open: boolean) => void;
  editTitle: string;
  onEditTitleChange: (v: string) => void;
  editDocType: string;
  onEditDocTypeChange: (v: string) => void;
  editDocNumber: string;
  onEditDocNumberChange: (v: string) => void;
  editEmployeeId: string;
  onEditEmployeeIdChange: (v: string) => void;
  editIssueDate: string;
  onEditIssueDateChange: (v: string) => void;
  editExpiryDate: string;
  onEditExpiryDateChange: (v: string) => void;
  editStatus: string;
  onEditStatusChange: (v: string) => void;
  editNotes: string;
  onEditNotesChange: (v: string) => void;
  editFileUrl: string;
  onEditFileUrlChange: (v: string) => void;
  editFileName: string;
  onClearFile: () => void;
  uploading: boolean;
  onFileUpload: (file: File) => Promise<void>;
  onSaveEdit: (e: React.FormEvent) => void;
  isUpdating: boolean;
  deleteModalOpen: boolean;
  onDeleteModalOpenChange: (open: boolean) => void;
  isDeleting: boolean;
  onConfirmDelete: () => void;
}

export function DocumentActionsModal({
  docTitle,
  employees,
  fileInputRef,
  editModalOpen,
  onEditModalOpenChange,
  editTitle,
  onEditTitleChange,
  editDocType,
  onEditDocTypeChange,
  editDocNumber,
  onEditDocNumberChange,
  editEmployeeId,
  onEditEmployeeIdChange,
  editIssueDate,
  onEditIssueDateChange,
  editExpiryDate,
  onEditExpiryDateChange,
  editStatus,
  onEditStatusChange,
  editNotes,
  onEditNotesChange,
  editFileUrl,
  onEditFileUrlChange,
  editFileName,
  onClearFile,
  uploading,
  onFileUpload,
  onSaveEdit,
  isUpdating,
  deleteModalOpen,
  onDeleteModalOpenChange,
  isDeleting,
  onConfirmDelete
}: DocumentActionsModalProps) {
  return (
    <>
      <Sheet open={editModalOpen} onOpenChange={onEditModalOpenChange}>
        <SheetContent className='sm:max-w-[540px] overflow-y-auto' dir='rtl'>
          <SheetHeader>
            <SheetTitle>تعديل بيانات المستند</SheetTitle>
            <SheetDescription>
              تحديث معلومات الوثيقة، تواريخ الصلاحية، أو استبدال الملف المرفق
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={onSaveEdit} className='space-y-4 py-4'>
            <div className='space-y-1.5'>
              <Label>المندوب المعني</Label>
              <EmployeeSearchSelect
                employees={employees}
                value={editEmployeeId}
                onChange={(val) => onEditEmployeeIdChange(val || '')}
                placeholder='اختر المندوب (اكتب أول حرفين للبحث)...'
              />
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>نوع الوثيقة *</Label>
                <Select
                  value={editDocType}
                  onValueChange={(val) => onEditDocTypeChange(val || 'CONTRACT')}
                >
                  <SelectTrigger>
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
                <Label>عنوان الوثيقة *</Label>
                <Input
                  value={editTitle}
                  onChange={(e) => onEditTitleChange(e.target.value)}
                  placeholder='مثال: رخصة قيادة خصوصي'
                  required
                />
              </div>
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>رقم الوثيقة / السجل</Label>
                <Input
                  value={editDocNumber}
                  onChange={(e) => onEditDocNumberChange(e.target.value)}
                  placeholder='مثال: 108477289'
                />
              </div>

              <div className='space-y-1.5'>
                <Label>الحالة</Label>
                <Select
                  value={editStatus}
                  onValueChange={(val) => onEditStatusChange(val || 'VALID')}
                >
                  <SelectTrigger>
                    <SelectValue placeholder='الحالة' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='VALID'>سارية (VALID)</SelectItem>
                    <SelectItem value='EXPIRED'>منتهية (EXPIRED)</SelectItem>
                    <SelectItem value='REVOKED'>ملغية (REVOKED)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='space-y-2'>
              <Label>الملف المرفق</Label>
              <div
                className={`relative border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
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
                    <Icons.spinner className='size-7 text-primary animate-spin' />
                    <p className='text-sm text-muted-foreground'>جارٍ رفع الملف...</p>
                  </div>
                ) : editFileName || editFileUrl ? (
                  <div className='flex items-center justify-between px-2'>
                    <div className='flex items-center gap-2 text-sm'>
                      <Icons.page className='size-5 text-primary' />
                      <span className='font-medium truncate max-w-[220px]'>
                        {editFileName || editFileUrl}
                      </span>
                    </div>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='text-rose-600 hover:text-rose-700'
                      onClick={(e) => {
                        e.stopPropagation();
                        onClearFile();
                      }}
                    >
                      حذف الملف
                    </Button>
                  </div>
                ) : (
                  <div className='flex flex-col items-center gap-1.5 py-2'>
                    <Icons.upload className='size-6 text-muted-foreground' />
                    <p className='text-sm font-medium text-muted-foreground'>
                      اسحب ملفاً هنا أو اضغط للاختيار
                    </p>
                    <p className='text-xs text-muted-foreground/60'>
                      صور، PDF، مستندات حتى 50 ميجا
                    </p>
                  </div>
                )}
              </div>

              <div className='space-y-1'>
                <Label className='text-xs text-muted-foreground'>
                  أو أدخل رابط الملف المباشر (URL)
                </Label>
                <Input
                  value={editFileUrl}
                  onChange={(e) => onEditFileUrlChange(e.target.value)}
                  placeholder='https://...'
                  dir='ltr'
                  className='text-xs font-mono'
                />
              </div>
            </div>

            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1.5'>
                <Label>تاريخ الإصدار</Label>
                <Input
                  type='date'
                  value={editIssueDate}
                  onChange={(e) => onEditIssueDateChange(e.target.value)}
                />
              </div>
              <div className='space-y-1.5'>
                <Label>تاريخ الانتهاء</Label>
                <Input
                  type='date'
                  value={editExpiryDate}
                  onChange={(e) => onEditExpiryDateChange(e.target.value)}
                />
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label>ملاحظات ومحتوى المستند</Label>
              <Textarea
                value={editNotes}
                onChange={(e) => onEditNotesChange(e.target.value)}
                placeholder='أي ملاحظات أو بنود نصية تابعة للوثيقة...'
                rows={3}
              />
            </div>

            <SheetFooter className='gap-2 pt-4'>
              <Button
                type='button'
                variant='outline'
                onClick={() => onEditModalOpenChange(false)}
                className='w-full'
              >
                إلغاء
              </Button>
              <Button type='submit' disabled={isUpdating} className='w-full font-bold'>
                {isUpdating ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <Dialog open={deleteModalOpen} onOpenChange={onDeleteModalOpenChange}>
        <DialogContent className='max-w-md' dir='rtl'>
          <DialogHeader>
            <div className='size-12 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center mb-2'>
              <Icons.warning className='size-6' />
            </div>
            <DialogTitle>تأكيد حذف المستند</DialogTitle>
            <DialogDescription>
              هل أنت متأكد من رغبتك في حذف هذا المستند ({docTitle}) نهائياً؟ لا يمكن التراجع عن هذا
              الإجراء.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className='gap-2 sm:gap-0'>
            <Button variant='outline' onClick={() => onDeleteModalOpenChange(false)}>
              إلغاء
            </Button>
            <Button variant='destructive' disabled={isDeleting} onClick={onConfirmDelete}>
              {isDeleting ? 'جارٍ الحذف...' : 'نعم، احذف المستند'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
