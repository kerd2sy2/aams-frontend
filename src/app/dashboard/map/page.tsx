'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { branchApi, employeeApi } from '@/lib/aams/services';
import type { Branch, EmployeeLocation, GatheringZone } from '@/types/aams';

const DelegateMap = dynamic(() => import('@/components/aams/delegate-map'), {
  ssr: false,
  loading: () => (
    <div className='flex h-[calc(100vh-140px)] min-h-[580px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card'>
      <Loader2 className='h-8 w-8 animate-spin text-primary' />
      <p className='text-sm font-medium text-muted-foreground'>جاري تحميل الخريطة المباشرة...</p>
    </div>
  )
});

export default function LiveDelegatesMapPage() {
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');

  const { data: branches = [] } = useQuery<Branch[]>({
    queryKey: ['branches-list'],
    queryFn: () => branchApi.getAll(),
    staleTime: 5 * 60_000
  });

  const {
    data: employees = [],
    isLoading,
    isFetching,
    refetch
  } = useQuery<EmployeeLocation[]>({
    queryKey: ['employee-locations', selectedBranchId],
    queryFn: () => employeeApi.getLocations(selectedBranchId || undefined),
    refetchInterval: 25_000,
    staleTime: 10_000
  });

  const { data: gatherings = [], refetch: refetchGatherings } = useQuery<GatheringZone[]>({
    queryKey: ['employee-gatherings', selectedBranchId],
    queryFn: () => employeeApi.getGatherings(selectedBranchId || undefined),
    refetchInterval: 30_000,
    staleTime: 15_000
  });

  return (
    <PageContainer
      pageTitle='خريطة المناديب المباشرة'
      pageDescription='تتبع فوري لمواقع المناديب النشطين، خط السير، المسافة المقطوعة، والتجمعات'
    >
      <DelegateMap
        employees={employees}
        gatherings={gatherings}
        branches={branches}
        isLoading={isLoading || isFetching}
        onRefresh={() => {
          void refetch();
          void refetchGatherings();
        }}
        selectedBranchId={selectedBranchId}
        onSelectBranchId={setSelectedBranchId}
      />
    </PageContainer>
  );
}
