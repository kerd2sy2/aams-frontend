'use client';

import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import { PERMISSION_GROUPS } from '@/lib/aams/permissions';
import type { Role } from '@/types/aams';

interface RoleCardProps {
  role: Role;
  totalPermissionsCount: number;
  onEdit: (role: Role) => void;
  onDelete: (role: Role) => void;
}

export function RoleCard({ role, totalPermissionsCount, onEdit, onDelete }: RoleCardProps) {
  const isSuper = role.permissions?.includes('*') || role.name === 'SUPER_ADMIN';
  const permsCount = isSuper ? totalPermissionsCount : (role.permissions || []).length;
  const permsPercentage = Math.round((permsCount / (totalPermissionsCount || 1)) * 100);

  const matchedGroups = isSuper
    ? []
    : PERMISSION_GROUPS.filter((g) => g.permissions.some((p) => role.permissions?.includes(p.key)));

  return (
    <Card className='flex flex-col justify-between transition-all hover:border-primary/40 hover:shadow-md'>
      <CardHeader className='pb-3'>
        <div className='flex items-start justify-between gap-2'>
          <div>
            <CardTitle className='text-lg font-bold'>{role.display_name}</CardTitle>
            <span className='text-muted-foreground font-mono text-xs'>{role.name}</span>
          </div>
          <Badge variant={role.is_system ? 'secondary' : 'default'} className='shrink-0 text-xs'>
            {role.is_system ? 'أساسي' : 'مخصص'}
          </Badge>
        </div>
        {role.description && (
          <CardDescription className='mt-2 line-clamp-2 text-xs leading-relaxed'>
            {role.description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className='space-y-4 pb-3'>
        <div className='rounded-lg bg-muted/50 p-3'>
          <div className='flex items-center justify-between text-xs font-medium'>
            <span className='text-muted-foreground'>المستخدمين المسجلين بهذا الدور:</span>
            <Badge variant='outline' className='font-bold'>
              {role.users_count || 0} مستخدم
            </Badge>
          </div>

          <div className='mt-3'>
            <div className='flex items-center justify-between text-xs'>
              <span className='text-muted-foreground'>الصلاحيات الممنوحة:</span>
              <span className='font-semibold text-primary'>
                {isSuper ? 'كامل الصلاحيات (100%)' : `${permsCount} من ${totalPermissionsCount}`}
              </span>
            </div>
            <div className='mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted'>
              <div
                className='h-full bg-primary transition-all'
                style={{ width: `${isSuper ? 100 : permsPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className='flex flex-wrap gap-1.5'>
          {isSuper ? (
            <Badge variant='default' className='bg-emerald-600 text-[11px] hover:bg-emerald-700'>
              ⚡ وصول كامل لكافة الصلاحيات
            </Badge>
          ) : (
            matchedGroups.slice(0, 4).map((g) => (
              <Badge key={g.group} variant='outline' className='text-[11px]'>
                {g.label}
              </Badge>
            ))
          )}
          {!isSuper && matchedGroups.length > 4 && (
            <Badge variant='secondary' className='text-[11px]'>
              +{matchedGroups.length - 4} أقسام إضافية
            </Badge>
          )}
        </div>
      </CardContent>

      <CardFooter className='flex items-center justify-between border-t pt-3'>
        <Button
          variant='outline'
          size='sm'
          className='gap-1.5 text-xs'
          onClick={() => onEdit(role)}
        >
          <Icons.edit className='size-3.5' />
          <span>تعديل الصلاحيات</span>
        </Button>

        {!role.is_system && (
          <Button
            variant='ghost'
            size='sm'
            className='text-destructive hover:bg-destructive/10 hover:text-destructive text-xs'
            onClick={() => onDelete(role)}
          >
            <Icons.trash className='size-3.5' />
            <span>حذف</span>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
