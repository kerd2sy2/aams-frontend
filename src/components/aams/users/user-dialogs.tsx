'use client';

import React from 'react';
import { Sparkles, Trash2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import { EmployeeSearchSelect } from '@/components/aams/employee-search-select';
import { IndividualPermissionsDialog } from '@/components/aams/individual-permissions-dialog';
import type { Admin, Branch, Employee, Role } from '@/types/aams';

interface UserDialogsProps {
  deleteTarget: Admin | null;
  onCloseDelete: () => void;
  onConfirmDelete: (id: string) => void;
  isDeleting: boolean;

  promoteOpen: boolean;
  onPromoteOpenChange: (open: boolean) => void;
  onPromoteSubmit: (e: React.FormEvent) => void;
  isPromoting: boolean;
  employeeList: Employee[];
  isEmployeesLoading: boolean;
  selectedEmployeeId: string;
  onSelectEmployee: (id: string, emp?: Employee) => void;
  promoteRole: string;
  promoteRoleId: string;
  onSelectPromoteRole: (val: string) => void;
  promoteBranchId: string;
  onPromoteBranchChange: (val: string) => void;
  promotePhone: string;
  onPromotePhoneChange: (val: string) => void;
  roles: Role[];
  branches: Branch[];

  permModalUser: Admin | null;
  onClosePermModal: () => void;
  selectedPerms: string[];
  onSelectedPermsChange: (perms: string[]) => void;
  onSavePerms: (id: string, permissions: string[]) => void;
  isSavingPerms: boolean;
}

export function UserDialogs({
  deleteTarget,
  onCloseDelete,
  onConfirmDelete,
  isDeleting,
  promoteOpen,
  onPromoteOpenChange,
  onPromoteSubmit,
  isPromoting,
  employeeList,
  isEmployeesLoading,
  selectedEmployeeId,
  onSelectEmployee,
  promoteRole,
  promoteRoleId,
  onSelectPromoteRole,
  promoteBranchId,
  onPromoteBranchChange,
  promotePhone,
  onPromotePhoneChange,
  roles,
  branches,
  permModalUser,
  onClosePermModal,
  selectedPerms,
  onSelectedPermsChange,
  onSavePerms,
  isSavingPerms
}: UserDialogsProps) {
  return (
    <>
      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && onCloseDelete()}>
        <DialogContent className='sm:max-w-md' dir='rtl'>
          <DialogHeader className='text-right'>
            <DialogTitle className='text-destructive flex items-center gap-2'>
              <Trash2 className='size-5' />
              تأكيد حذف المستخدم
            </DialogTitle>
            <DialogDescription className='text-sm mt-2'>
              {deleteTarget ? (
                <>
                  هل أنت متأكد من رغبتك في حذف المستخدم{' '}
                  <strong className='text-foreground font-bold'>«{deleteTarget.name}»</strong>؟
                  <br />
                  سيتم سحب كافة الصلاحيات وإلغاء وصول الحساب نهائياً.
                </>
              ) : (
                'هل أنت متأكد من حذف هذا الحساب؟'
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className='gap-2 sm:justify-start'>
            <Button variant='outline' onClick={onCloseDelete} disabled={isDeleting}>
              إلغاء
            </Button>
            <Button
              variant='destructive'
              disabled={isDeleting}
              onClick={() => deleteTarget && onConfirmDelete(deleteTarget.id)}
              className='gap-2 font-bold'
            >
              {isDeleting && <Icons.spinner className='size-4 animate-spin' />}
              تأكيد الحذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Promote Employee Dialog */}
      <Dialog open={promoteOpen} onOpenChange={onPromoteOpenChange}>
        <DialogContent className='sm:max-w-lg' dir='rtl'>
          <DialogHeader className='text-right'>
            <DialogTitle className='text-emerald-600 dark:text-emerald-400 flex items-center gap-2'>
              <UserPlus className='size-5' />
              ترقية موظف وإنشاء / ربط حسابه
            </DialogTitle>
            <DialogDescription className='text-xs'>
              اختر موظفاً من قائمة الموظفين لترقيته إلى مشرف أو إدارة أو حسابات، وربط حسابه الحالي
              بملفه الوظيفي.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onPromoteSubmit} className='space-y-4 py-2'>
            {/* Employee Selection */}
            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold'>
                الموظف المراد ترقيته <span className='text-destructive'>*</span>
              </Label>
              <EmployeeSearchSelect
                employees={employeeList}
                value={selectedEmployeeId}
                loading={isEmployeesLoading}
                onChange={(val, emp) => onSelectEmployee(val || '', emp)}
                placeholder='اختر الموظف المراد ترقيته (اكتب أول حرفين)...'
              />
            </div>

            {/* Target Role */}
            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold'>
                الدور الوظيفي الجديد <span className='text-destructive'>*</span>
              </Label>
              <Select
                value={promoteRoleId || promoteRole}
                onValueChange={(val) => onSelectPromoteRole(val || '')}
              >
                <SelectTrigger className='w-full'>
                  <SelectValue placeholder='اختر الدور'>
                    {roles.find((r) => r.id === promoteRoleId || r.name === promoteRole)
                      ?.display_name || promoteRole}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {roles.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.display_name} ({r.name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Target Branch */}
            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold'>الفرع المعين له</Label>
              <Select
                value={promoteBranchId || 'NONE'}
                onValueChange={(val) => onPromoteBranchChange(!val || val === 'NONE' ? '' : val)}
              >
                <SelectTrigger className='w-full'>
                  <SelectValue placeholder='كافة الفروع (إدارة عامة)'>
                    {!promoteBranchId || promoteBranchId === 'NONE'
                      ? 'كافة الفروع (إدارة عامة)'
                      : branches.find((b) => b.id === promoteBranchId)?.name || 'كافة الفروع'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='NONE'>كافة الفروع (إدارة عامة)</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Phone for login */}
            <div className='space-y-1.5'>
              <Label className='text-xs font-semibold'>رقم الجوال لتسجيل الدخول</Label>
              <Input
                placeholder='05xxxxxxxx'
                value={promotePhone}
                onChange={(e) => onPromotePhoneChange(e.target.value)}
                className='font-mono'
                dir='ltr'
              />
              <p className='text-[11px] text-muted-foreground'>
                إذا كان الحساب جديداً، ستكون كلمة المرور المؤقتة هي آخر 4 أرقام من هذا الرقم، وسيلزمه
                النظام بتغييرها عند أول دخول.
              </p>
            </div>

            {/* Notice Banner */}
            <div className='p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2'>
              <Sparkles className='size-4 text-emerald-600 shrink-0 mt-0.5' />
              <div className='space-y-1'>
                <p className='font-bold'>ربط ذكي بدون تكرار السجلات:</p>
                <p className='text-[11px] leading-relaxed'>
                  إذا كان للموظف حساب سابق في النظام فسيتم تحديث دوره وبياناته فقط دون تكرار الحساب.
                </p>
              </div>
            </div>

            <DialogFooter className='gap-2 sm:justify-start pt-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => onPromoteOpenChange(false)}
                disabled={isPromoting}
              >
                إلغاء
              </Button>
              <Button
                type='submit'
                disabled={isPromoting || !selectedEmployeeId}
                className='gap-2 font-bold bg-emerald-600 hover:bg-emerald-700 text-white'
              >
                {isPromoting && <Icons.spinner className='size-4 animate-spin' />}
                تأكيد الترقية والربط
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Individual Permissions Dialog */}
      <IndividualPermissionsDialog
        user={permModalUser}
        open={permModalUser !== null}
        onOpenChange={(open) => !open && onClosePermModal()}
        selectedPerms={selectedPerms}
        onSelectedPermsChange={onSelectedPermsChange}
        onSave={onSavePerms}
        isSaving={isSavingPerms}
      />
    </>
  );
}
