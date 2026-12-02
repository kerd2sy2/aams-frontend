import PageContainer from '@/components/layout/page-container';
import { DashboardSkeleton } from '@/components/aams/dashboard-skeleton';

export default function DashboardLoading() {
  return (
    <PageContainer>
      <DashboardSkeleton />
    </PageContainer>
  );
}
