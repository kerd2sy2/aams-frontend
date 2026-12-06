'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { branchApi, employeeApi } from '@/lib/aams/services';
import type { Branch, EmployeeLocation, GatheringZone } from '@/types/aams';

const DelegateMap = dynamic(() => import('@/components/aams/delegate-map'), {
  ssr: false,
  loading: () => (
    <div className='flex h-full w-full flex-col items-center justify-center gap-3 rounded-[20px] border border-border/80 bg-card shadow-sm'>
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
    <div className='h-[calc(100svh-4.5rem)] w-full overflow-hidden px-3 pt-1.5 pb-2.5 sm:px-4 md:px-6'>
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
    </div>
  );
}
