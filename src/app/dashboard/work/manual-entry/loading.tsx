import { ManualEntryPageSkeleton } from '@/components/aams/dashboard-skeleton';

export default function ManualEntryLoading() {
  return (
    <div
      className='flex min-w-0 w-full max-w-full flex-1 flex-col px-3 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-4 md:px-6 md:pt-4'
      dir='rtl'
    >
      <ManualEntryPageSkeleton />
    </div>
  );
}
