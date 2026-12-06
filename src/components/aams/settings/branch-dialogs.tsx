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
import type { Branch } from '@/types/aams';

interface BranchDialogsProps {
  addBranchOpen: boolean;
  onAddBranchOpenChange: (open: boolean) => void;
  newBranchName: string;
  onNewBranchNameChange: (val: string) => void;
  isCreating: boolean;
  onCreateBranch: (name: string) => void;
  editBranchOpen: boolean;
  onEditBranchOpenChange: (open: boolean) => void;
  editingBranch: Branch | null;
  onEditingBranchChange: (branch: Branch | null) => void;
  isUpdating: boolean;
  onUpdateBranch: (payload: { id: string; name: string }) => void;
  deletingBranch: Branch | null;
  onDeletingBranchChange: (branch: Branch | null) => void;
  isDeleting: boolean;
  onDeleteBranch: (id: string) => void;
}

export function BranchDialogs({
  addBranchOpen,
  onAddBranchOpenChange,
  newBranchName,
  onNewBranchNameChange,
  isCreating,
  onCreateBranch,
  editBranchOpen,
  onEditBranchOpenChange,
  editingBranch,
  onEditingBranchChange,
  isUpdating,
  onUpdateBranch,
  deletingBranch,
  onDeletingBranchChange,
  isDeleting,
  onDeleteBranch
}: BranchDialogsProps) {
  return (
    <>
      <Dialog
        open={addBranchOpen}
        onOpenChange={(o) => !o && !isCreating && onAddBranchOpenChange(o)}
      >
        <DialogContent dir='rtl'>
          <DialogHeader>
            <DialogTitle>إضافة فرع جديد</DialogTitle>
            <DialogDescription>أدخل اسم الفرع الذي تريد إضافته للنظام.</DialogDescription>
          </DialogHeader>
          <div className='space-y-2 py-2'>
            <Label className='text-xs font-bold text-muted-foreground'>اسم الفرع</Label>
            <Input
              value={newBranchName}
              onChange={(e) => onNewBranchNameChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isCreating && newBranchName.trim()) {
                  onCreateBranch(newBranchName.trim());
                }
              }}
              placeholder='مثال: فرع الخبر الشمالي'
              className='h-10 rounded-xl text-sm'
              autoFocus
            />
          </div>
          <DialogFooter className='gap-2'>
            <Button
              variant='outline'
              onClick={() => {
                onAddBranchOpenChange(false);
                onNewBranchNameChange('');
              }}
              disabled={isCreating}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => newBranchName.trim() && onCreateBranch(newBranchName.trim())}
              disabled={isCreating || !newBranchName.trim()}
              className='bg-[#e15200] text-white hover:bg-[#c84800]'
            >
              {isCreating ? 'جارٍ الإنشاء...' : 'حفظ الفرع'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editBranchOpen}
        onOpenChange={(o) => !o && !isUpdating && onEditBranchOpenChange(o)}
      >
        <DialogContent dir='rtl'>
          <DialogHeader>
            <DialogTitle>تعديل اسم الفرع</DialogTitle>
            <DialogDescription>قم بتعديل اسم الفرع الحالي.</DialogDescription>
          </DialogHeader>
          <div className='space-y-2 py-2'>
            <Label className='text-xs font-bold text-muted-foreground'>اسم الفرع</Label>
            <Input
              value={editingBranch?.name || ''}
              onChange={(e) =>
                onEditingBranchChange(
                  editingBranch ? { ...editingBranch, name: e.target.value } : null
                )
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isUpdating && editingBranch?.name?.trim()) {
                  onUpdateBranch({ id: editingBranch.id, name: editingBranch.name.trim() });
                }
              }}
              className='h-10 rounded-xl text-sm'
              autoFocus
            />
          </div>
          <DialogFooter className='gap-2'>
            <Button
              variant='outline'
              onClick={() => {
                onEditBranchOpenChange(false);
                onEditingBranchChange(null);
              }}
              disabled={isUpdating}
            >
              إلغاء
            </Button>
            <Button
              onClick={() =>
                editingBranch?.name?.trim() &&
                onUpdateBranch({ id: editingBranch.id, name: editingBranch.name.trim() })
              }
              disabled={isUpdating || !editingBranch?.name?.trim()}
              className='bg-[#e15200] text-white hover:bg-[#c84800]'
            >
              {isUpdating ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deletingBranch)}
        onOpenChange={(o) => !o && !isDeleting && onDeletingBranchChange(null)}
      >
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف فرع &quot;{deletingBranch?.name}&quot;؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم إزالة الفرع من القائمة. أي موظف مرتبط به سيبقى بياناته محفوظة بدون فرع حتى يتم
              إسناده لفرع آخر.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2 sm:justify-start'>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={() => deletingBranch && onDeleteBranch(deletingBranch.id)}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {isDeleting ? 'جارٍ الحذف...' : 'نعم، احذف الفرع'}
            </AlertDialogAction>
            <AlertDialogCancel>تراجع</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
