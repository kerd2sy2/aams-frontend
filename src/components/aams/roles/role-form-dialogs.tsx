'use client';

import React from 'react';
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
import { Icons } from '@/components/icons';
import type { PermissionGroup, Role } from '@/types/aams';
import { PermissionsSelector } from './permissions-selector';

interface CreateRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  onNameChange: (val: string) => void;
  displayName: string;
  onDisplayNameChange: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  permissions: string[];
  allPermissionKeys: string[];
  onSetPermissions: (perms: string[]) => void;
  onTogglePermission: (key: string) => void;
  onToggleGroup: (group: PermissionGroup) => void;
  isPending: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function CreateRoleDialog({
  open,
  onOpenChange,
  name,
  onNameChange,
  displayName,
  onDisplayNameChange,
  description,
  onDescriptionChange,
  permissions,
  allPermissionKeys,
  onSetPermissions,
  onTogglePermission,
  onToggleGroup,
  isPending,
  onSubmit
}: CreateRoleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] max-w-4xl overflow-y-auto'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-xl'>
            <Icons.key className='text-primary size-5' />
            <span>إضافة دور وظيفي جديد</span>
          </DialogTitle>
          <DialogDescription>
            أدخل اسم الدور وحدد الصلاحيات المتاحة للمستخدمين الذين يحملون هذا الدور.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className='space-y-6 pt-2'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='new-display-name'>
                اسم الدور (بالعربية) <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='new-display-name'
                placeholder='مثال: مشرف فرع الرياض، محاسب عمليات، HR'
                value={displayName}
                onChange={(e) => {
                  onDisplayNameChange(e.target.value);
                  if (!name) {
                    onNameChange(
                      e.target.value
                        .trim()
                        .toUpperCase()
                        .replace(/[^a-zA-Z0-9]/g, '_')
                    );
                  }
                }}
                required
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='new-name'>
                المعرف البرمجي (بالإنجليزي) <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='new-name'
                placeholder='مثال: BRANCH_SUPERVISOR, ACCOUNTANT_SENIOR'
                value={name}
                onChange={(e) => onNameChange(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
                required
              />
            </div>

            <div className='space-y-2 sm:col-span-2'>
              <Label htmlFor='new-description'>وصف الدور والمسؤوليات</Label>
              <Input
                id='new-description'
                placeholder='وصف مختصر للمهام المنوطة بهذا الدور في النظام...'
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
              />
            </div>
          </div>

          <PermissionsSelector
            title='تحديد الصلاحيات الممنوحة'
            selectedPermissions={permissions}
            allPermissionKeys={allPermissionKeys}
            onSelectAll={() => onSetPermissions(allPermissionKeys)}
            onClearAll={() => onSetPermissions([])}
            onTogglePermission={onTogglePermission}
            onToggleGroup={onToggleGroup}
          />

          <DialogFooter className='gap-2 sm:gap-0'>
            <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type='submit' disabled={isPending} className='gap-1.5'>
              {isPending && <Icons.spinner className='size-4 animate-spin' />}
              <span>حفظ وإنشاء الدور</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface EditRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingRole: Role | null;
  displayName: string;
  onDisplayNameChange: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  permissions: string[];
  allPermissionKeys: string[];
  onSetPermissions: (perms: string[]) => void;
  onTogglePermission: (key: string) => void;
  onToggleGroup: (group: PermissionGroup) => void;
  isPending: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function EditRoleDialog({
  open,
  onOpenChange,
  editingRole,
  displayName,
  onDisplayNameChange,
  description,
  onDescriptionChange,
  permissions,
  allPermissionKeys,
  onSetPermissions,
  onTogglePermission,
  onToggleGroup,
  isPending,
  onSubmit
}: EditRoleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] max-w-4xl overflow-y-auto'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-xl'>
            <Icons.edit className='text-primary size-5' />
            <span>تعديل صلاحيات الدور: {editingRole?.display_name}</span>
          </DialogTitle>
          <DialogDescription>
            تعديل المسمى والوصف والصلاحيات الممنوحة لهذا الدور الوظيفي.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className='space-y-6 pt-2'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='edit-display-name'>
                اسم الدور (بالعربية) <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='edit-display-name'
                value={displayName}
                onChange={(e) => onDisplayNameChange(e.target.value)}
                required
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-name'>المعرف البرمجي (غير قابل للتعديل)</Label>
              <Input id='edit-name' value={editingRole?.name || ''} disabled className='bg-muted' />
            </div>

            <div className='space-y-2 sm:col-span-2'>
              <Label htmlFor='edit-description'>وصف الدور والمسؤوليات</Label>
              <Input
                id='edit-description'
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
              />
            </div>
          </div>

          <PermissionsSelector
            title='تعديل الصلاحيات الممنوحة'
            selectedPermissions={permissions}
            allPermissionKeys={allPermissionKeys}
            onSelectAll={() => onSetPermissions(allPermissionKeys)}
            onClearAll={() => onSetPermissions([])}
            onTogglePermission={onTogglePermission}
            onToggleGroup={onToggleGroup}
          />

          <DialogFooter className='gap-2 sm:gap-0'>
            <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type='submit' disabled={isPending} className='gap-1.5'>
              {isPending && <Icons.spinner className='size-4 animate-spin' />}
              <span>حفظ التعديلات</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface DeleteRoleDialogProps {
  deleteTarget: Role | null;
  onClose: () => void;
  isPending: boolean;
  onConfirm: (id: string) => void;
}

export function DeleteRoleDialog({
  deleteTarget,
  onClose,
  isPending,
  onConfirm
}: DeleteRoleDialogProps) {
  return (
    <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-destructive'>
            <Icons.trash className='size-5' />
            <span>حذف الدور الوظيفي</span>
          </DialogTitle>
          <DialogDescription>
            هل أنت متأكد من رغبتك في حذف الدور{' '}
            <span className='font-bold text-foreground'>{deleteTarget?.display_name}</span>؟ لا يمكن
            التراجع عن هذا الإجراء.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className='gap-2 sm:gap-0'>
          <Button variant='outline' onClick={onClose}>
            إلغاء
          </Button>
          <Button
            variant='destructive'
            disabled={isPending}
            onClick={() => deleteTarget && onConfirm(deleteTarget.id)}
          >
            {isPending && <Icons.spinner className='me-2 size-4 animate-spin' />}
            <span>تأكيد الحذف</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
