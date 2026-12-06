'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PERMISSION_GROUPS } from '@/lib/aams/permissions';
import type { PermissionGroup } from '@/types/aams';

interface PermissionsSelectorProps {
  title: string;
  selectedPermissions: string[];
  allPermissionKeys: string[];
  onSelectAll: () => void;
  onClearAll: () => void;
  onTogglePermission: (key: string) => void;
  onToggleGroup: (group: PermissionGroup) => void;
}

export function PermissionsSelector({
  title,
  selectedPermissions,
  allPermissionKeys,
  onSelectAll,
  onClearAll,
  onTogglePermission,
  onToggleGroup
}: PermissionsSelectorProps) {
  return (
    <div className='space-y-3'>
      <div className='flex items-center justify-between border-b pb-2'>
        <div>
          <h3 className='font-bold text-sm'>{title}</h3>
          <p className='text-muted-foreground text-xs'>
            تم تحديد ({selectedPermissions.length}) من أصل ({allPermissionKeys.length}) صلاحية
          </p>
        </div>
        <div className='flex gap-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={onSelectAll}
            className='text-xs'
          >
            تحديد الكل
          </Button>
          <Button type='button' variant='ghost' size='sm' onClick={onClearAll} className='text-xs'>
            إلغاء التحديد
          </Button>
        </div>
      </div>

      <div className='grid gap-4 md:grid-cols-2'>
        {PERMISSION_GROUPS.map((group) => {
          const groupKeys = group.permissions.map((p) => p.key);
          const selectedInGroup = groupKeys.filter((k) => selectedPermissions.includes(k)).length;
          const isAllInGroup = selectedInGroup === groupKeys.length;

          return (
            <Card key={group.group} className='border shadow-sm'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 p-3.5 pb-2'>
                <div>
                  <CardTitle className='text-sm font-semibold'>{group.label}</CardTitle>
                  {group.description && (
                    <CardDescription className='text-[11px]'>{group.description}</CardDescription>
                  )}
                </div>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={() => onToggleGroup(group)}
                  className='h-7 text-xs text-primary'
                >
                  {isAllInGroup ? 'إلغاء القسم' : 'تحديد القسم'}
                </Button>
              </CardHeader>

              <CardContent className='space-y-2 p-3.5 pt-0'>
                {group.permissions.map((perm) => {
                  const isChecked = selectedPermissions.includes(perm.key);
                  return (
                    <div
                      key={perm.key}
                      onClick={() => onTogglePermission(perm.key)}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-md p-2 transition-colors ${
                        isChecked ? 'bg-primary/10' : 'hover:bg-muted/60'
                      }`}
                    >
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() => onTogglePermission(perm.key)}
                        className='mt-0.5'
                      />
                      <div className='space-y-0.5'>
                        <div className='text-xs font-medium'>{perm.label}</div>
                        <div className='text-muted-foreground text-[11px]'>{perm.description}</div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
