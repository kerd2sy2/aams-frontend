'use client';

import React from 'react';
import { Edit, Eye, EyeOff, Mail, Phone, Plus, User as UserIcon } from 'lucide-react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import type { Admin, Branch, Role } from '@/types/aams';
import type { UserFormData } from './user-helpers';

interface UserFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingUser: Admin | null;
  formData: UserFormData;
  onFormDataChange: (data: UserFormData) => void;
  showPassword: boolean;
  onTogglePassword: () => void;
  roles: Role[];
  branches: Branch[];
  isPending: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function UserFormSheet({
  open,
  onOpenChange,
  editingUser,
  formData,
  onFormDataChange,
  showPassword,
  onTogglePassword,
  roles,
  branches,
  isPending,
  onSubmit
}: UserFormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='sm:max-w-lg flex flex-col w-full p-0'>
        <SheetHeader className='p-6'>
          <SheetTitle className='flex items-center gap-2'>
            {editingUser ? (
              <Edit className='size-5 text-primary' />
            ) : (
              <Plus className='size-5 text-primary' />
            )}
            {editingUser ? 'تعديل بيانات المستخدم' : 'إضافة مستخدم جديد'}
          </SheetTitle>
          <SheetDescription>
            {editingUser
              ? `تعديل الحساب والدور الوظيفي والفرع للمستخدم «${editingUser.name}».`
              : 'أدخل البيانات لإنشاء حساب جديد وتعيين الصلاحيات والفرع.'}
          </SheetDescription>
        </SheetHeader>

        <form
          id='user-form'
          onSubmit={onSubmit}
          className='flex-1 overflow-y-auto space-y-4 px-6 py-5 min-h-0'
        >
          {/* Full Name */}
          <div className='space-y-1.5'>
            <Label className='text-xs font-semibold'>
              الاسم الكامل <span className='text-destructive'>*</span>
            </Label>
            <div className='relative'>
              <UserIcon className='absolute right-3 top-2.5 size-4 text-muted-foreground' />
              <Input
                required
                placeholder='مثال: محمد علي الأحمد'
                value={formData.name}
                onChange={(e) => onFormDataChange({ ...formData, name: e.target.value })}
                className='pr-9'
              />
            </div>
          </div>

          {/* Email */}
          <div className='space-y-1.5'>
            <Label className='text-xs font-semibold'>
              البريد الإلكتروني <span className='text-destructive'>*</span>
            </Label>
            <div className='relative'>
              <Mail className='absolute right-3 top-2.5 size-4 text-muted-foreground' />
              <Input
                required
                type='email'
                placeholder='name@domain.com'
                value={formData.email}
                onChange={(e) => onFormDataChange({ ...formData, email: e.target.value })}
                className='pr-9 font-mono'
                dir='ltr'
              />
            </div>
          </div>

          {/* Username (only editable or set on create) */}
          <div className='space-y-1.5'>
            <Label className='text-xs font-semibold'>
              اسم المستخدم (لتسجيل الدخول){' '}
              {!editingUser && <span className='text-destructive'>*</span>}
            </Label>
            <Input
              required={!editingUser}
              disabled={!!editingUser}
              placeholder='username'
              value={formData.username}
              onChange={(e) => onFormDataChange({ ...formData, username: e.target.value })}
              className='font-mono'
              dir='ltr'
            />
            {editingUser && (
              <p className='text-[11px] text-muted-foreground'>
                اسم المستخدم مرتبط بمعرف الحساب ولا يمكن تغييره.
              </p>
            )}
          </div>

          {/* Phone */}
          <div className='space-y-1.5'>
            <Label className='text-xs font-semibold'>رقم الهاتف</Label>
            <div className='relative'>
              <Phone className='absolute right-3 top-2.5 size-4 text-muted-foreground' />
              <Input
                placeholder='05xxxxxxxx'
                value={formData.phone}
                onChange={(e) => onFormDataChange({ ...formData, phone: e.target.value })}
                className='pr-9 font-mono'
                dir='ltr'
              />
            </div>
          </div>

          {/* Role Selection */}
          <div className='space-y-1.5'>
            <div className='flex items-center justify-between'>
              <Label className='text-xs font-semibold'>
                الدور الوظيفي <span className='text-destructive'>*</span>
              </Label>
              <DashboardLink
                href='/dashboard/roles'
                className='text-primary text-[11px] hover:underline flex items-center gap-0.5'
              >
                + أدوار مخصصة
              </DashboardLink>
            </div>
            <Select
              value={formData.roleId}
              onValueChange={(v) => {
                if (v) onFormDataChange({ ...formData, roleId: v });
              }}
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder='اختر الدور الوظيفي'>
                  {formData.roleId
                    ? (() => {
                        const r = roles.find((role) => role.id === formData.roleId);
                        return r ? `${r.display_name} (${r.name})` : 'اختر الدور الوظيفي';
                      })()
                    : null}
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

          {/* Branch Selection */}
          <div className='space-y-1.5'>
            <Label className='text-xs font-semibold'>الفرع التابع</Label>
            <Select
              value={formData.branchId || 'NONE'}
              onValueChange={(v) => {
                onFormDataChange({ ...formData, branchId: v === 'NONE' || !v ? '' : v });
              }}
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder='كافة الفروع (إدارة عامة)'>
                  {!formData.branchId || formData.branchId === 'NONE'
                    ? 'كافة الفروع (إدارة عامة)'
                    : branches.find((b) => b.id === formData.branchId)?.name ||
                      'كافة الفروع (إدارة عامة)'}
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

          {/* Password */}
          <div className='space-y-1.5'>
            <Label className='text-xs font-semibold'>
              {editingUser ? 'تغيير كلمة المرور (اختياري)' : 'كلمة المرور'}{' '}
              {!editingUser && <span className='text-destructive'>*</span>}
            </Label>
            <div className='relative'>
              <Input
                required={!editingUser}
                type={showPassword ? 'text' : 'password'}
                placeholder={
                  editingUser ? 'اتركه فارغاً للاحتفاظ بكلمة المرور الحالية' : 'أدخل كلمة مرور قوية'
                }
                value={formData.password}
                onChange={(e) => onFormDataChange({ ...formData, password: e.target.value })}
                className='pl-9 font-mono'
                dir='ltr'
              />
              <button
                type='button'
                onClick={onTogglePassword}
                className='absolute left-3 top-2.5 text-muted-foreground hover:text-foreground'
              >
                {showPassword ? <EyeOff className='size-4' /> : <Eye className='size-4' />}
              </button>
            </div>
          </div>
        </form>

        <SheetFooter className='p-4 border-t bg-muted/20 flex items-center justify-end gap-2'>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            إلغاء
          </Button>
          <Button
            type='submit'
            form='user-form'
            disabled={isPending}
            className='gap-2 font-medium shadow-sm'
          >
            {isPending && <Icons.spinner className='size-4 animate-spin' />}
            {editingUser ? 'حفظ التعديلات' : 'إضافة المستخدم'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
