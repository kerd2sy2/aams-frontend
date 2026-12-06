'use client';

import { Building2, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type { UserStats } from './user-helpers';

interface UserStatsCardsProps {
  stats: UserStats;
}

export function UserStatsCards({ stats }: UserStatsCardsProps) {
  return (
    <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
      <Card className='border shadow-xs hover:border-primary/40 transition-colors'>
        <CardContent className='p-4 flex items-center gap-3.5'>
          <div className='size-11 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0'>
            <Users className='size-5' />
          </div>
          <div className='space-y-0.5'>
            <p className='text-xs text-muted-foreground font-medium'>إجمالي المستخدمين</p>
            <p className='text-2xl font-black tabular-nums'>{stats.total}</p>
          </div>
        </CardContent>
      </Card>

      <Card className='border shadow-xs hover:border-primary/40 transition-colors'>
        <CardContent className='p-4 flex items-center gap-3.5'>
          <div className='size-11 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0'>
            <ShieldCheck className='size-5' />
          </div>
          <div className='space-y-0.5'>
            <p className='text-xs text-muted-foreground font-medium'>المدراء العامون</p>
            <p className='text-2xl font-black tabular-nums'>{stats.superAdmins}</p>
          </div>
        </CardContent>
      </Card>

      <Card className='border shadow-xs hover:border-primary/40 transition-colors'>
        <CardContent className='p-4 flex items-center gap-3.5'>
          <div className='size-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0'>
            <UserCheck className='size-5' />
          </div>
          <div className='space-y-0.5'>
            <p className='text-xs text-muted-foreground font-medium'>مشرفو الورديات</p>
            <p className='text-2xl font-black tabular-nums'>{stats.supervisors}</p>
          </div>
        </CardContent>
      </Card>

      <Card className='border shadow-xs hover:border-primary/40 transition-colors'>
        <CardContent className='p-4 flex items-center gap-3.5'>
          <div className='size-11 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0'>
            <Building2 className='size-5' />
          </div>
          <div className='space-y-0.5'>
            <p className='text-xs text-muted-foreground font-medium'>الفروع المرتبطة</p>
            <p className='text-2xl font-black tabular-nums'>{stats.branchCount}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
