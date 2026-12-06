'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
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
import type { Employee, Role } from '@/types/aams';

interface EmployeeListDialogsProps {
  dir: 'rtl' | 'ltr';
  rolesList: Role[];
  permissionTarget: Employee | null;
  modalJobRole: string;
  modalRoleId: string;
  isUpdatingRole: boolean;
  onClosePermission: () => void;
  onChangeJobRole: (role: string) => void;
  onChangeRoleId: (roleId: string) => void;
  onSaveRole: () => void;
  deleteTarget: Employee | null;
  isDeleting: boolean;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
}

export function EmployeeListDialogs({
  dir,
  rolesList,
  permissionTarget,
  modalJobRole,
  modalRoleId,
  isUpdatingRole,
  onClosePermission,
  onChangeJobRole,
  onChangeRoleId,
  onSaveRole,
  deleteTarget,
  isDeleting,
  onCloseDelete,
  onConfirmDelete
}: EmployeeListDialogsProps) {
  return (
    <>
      <Sheet open={!!permissionTarget} onOpenChange={(open) => !open && onClosePermission()}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
          dir={dir}
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>{permissionTarget?.name}</SheetTitle>
            <SheetDescription>تحديد القسم الوظيفي وصلاحيات النظام</SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-5 overflow-y-auto py-5'>
            <div className='space-y-2'>
              <Label className='text-xs font-bold text-muted-foreground'>القسم / الوظيفة</Label>
              <select
                value={modalJobRole}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeJobRole(val);
                  if (val === 'DRIVER' || val === 'CLEANER' || val === 'MECHANIC') {
                    onChangeRoleId('');
                  }
                }}
                className='h-11 w-full rounded-xl border border-input bg-background px-3 text-base font-semibold md:text-sm'
              >
                <option value='DRIVER'>مندوب توصيل (سائق)</option>
                <option value='SUPERVISOR'>مشرف وردية / ميداني</option>
                <option value='MECHANIC'>ميكانيكي</option>
                <option value='CLEANER'>كلينر (عامل نظافة)</option>
                <option value='ACCOUNTANT'>حسابات / إدارة مالية</option>
                <option value='OWNER'>مالك المؤسسة</option>
              </select>
            </div>

            {modalJobRole !== 'DRIVER' &&
              modalJobRole !== 'CLEANER' &&
              modalJobRole !== 'MECHANIC' && (
                <div className='space-y-2'>
                  <Label className='text-xs font-bold text-muted-foreground'>
                    الدور الإداري المخصص
                  </Label>
                  <select
                    value={modalRoleId}
                    onChange={(e) => onChangeRoleId(e.target.value)}
                    className='h-11 w-full rounded-xl border border-input bg-background px-3 text-base font-semibold md:text-sm'
                  >
                    <option value=''>-- بدون دور إداري خاص --</option>
                    {rolesList.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.display_name} ({r.name})
                      </option>
                    ))}
                  </select>
                </div>
              )}
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1'
              onClick={onClosePermission}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              className='min-h-11 flex-1 font-bold'
              disabled={isUpdatingRole}
              onClick={onSaveRole}
            >
              {isUpdatingRole ? <Icons.spinner className='me-1.5 size-4 animate-spin' /> : null}
              حفظ التعديلات
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && onCloseDelete()}>
        <AlertDialogContent dir={dir}>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد أرشفة الموظف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من أرشفة الموظف{' '}
              <strong className='text-foreground'>{deleteTarget?.name}</strong>؟ ستبقى جميع طلباته
              ومخالفاته وسجلاته محفوظة ويمكن استرجاعه في أي وقت من صفحة الأرشيف.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={isDeleting}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                onConfirmDelete();
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {isDeleting ? 'جاري الأرشفة...' : 'نعم، أرشف الموظف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
