'use client';

import { RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { Branch, Role } from '@/types/aams';

interface UserFiltersBarProps {
  roles: Role[];
  branches: Branch[];
  selectedRoleFilter: string;
  onRoleFilterChange: (value: string) => void;
  selectedBranchFilter: string;
  onBranchFilterChange: (value: string) => void;
  isLoading: boolean;
  onResetAndRefresh: () => void;
}

export function UserFiltersBar({
  roles,
  branches,
  selectedRoleFilter,
  onRoleFilterChange,
  selectedBranchFilter,
  onBranchFilterChange,
  isLoading,
  onResetAndRefresh
}: UserFiltersBarProps) {
  return (
    <Card className='border shadow-xs'>
      <CardContent className='p-3.5'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          {/* Filters (Search is in Header) */}
          <div className='flex flex-wrap items-center gap-2'>
            {/* Role Filter */}
            <Select
              value={selectedRoleFilter}
              onValueChange={(v) => onRoleFilterChange(v || 'ALL')}
            >
              <SelectTrigger className='w-[160px] h-9 text-xs'>
                <SelectValue placeholder='الدور الوظيفي'>
                  {selectedRoleFilter === 'ALL'
                    ? 'كافة الأدوار'
                    : roles.find((r) => r.id === selectedRoleFilter)?.display_name ||
                      'الدور الوظيفي'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>كافة الأدوار</SelectItem>
                {roles.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.display_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Branch Filter */}
            <Select
              value={selectedBranchFilter}
              onValueChange={(v) => onBranchFilterChange(v || 'ALL')}
            >
              <SelectTrigger className='w-[160px] h-9 text-xs'>
                <SelectValue placeholder='الفرع'>
                  {selectedBranchFilter === 'ALL'
                    ? 'كافة الفروع'
                    : selectedBranchFilter === 'HEADQUARTERS'
                      ? 'الإدارة العامة'
                      : branches.find((b) => b.id === selectedBranchFilter)?.name || 'الفرع'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ALL'>كافة الفروع</SelectItem>
                <SelectItem value='HEADQUARTERS'>الإدارة العامة (بدون فرع)</SelectItem>
                {branches.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant='outline'
              size='sm'
              onClick={onResetAndRefresh}
              className='h-9 gap-1.5'
              title='إعادة تعيين وتحديث'
            >
              <RefreshCw className={cn('size-3.5', isLoading && 'animate-spin')} />
              <span className='hidden sm:inline'>تحديث</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
