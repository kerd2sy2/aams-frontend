'use client';

import PageContainer from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { CustodyReceiptLightbox } from '@/components/aams/custody-receipt-gallery';
import { useCustodyPage } from '@/components/aams/custody/use-custody-page';
import { CustodyHeroCard } from '@/components/aams/custody/custody-hero-card';
import { CustodyLedgerSection } from '@/components/aams/custody/custody-ledger-section';
import { CustodyDialogs } from '@/components/aams/custody/custody-dialogs';

export default function CustodyPage() {
  const c = useCustodyPage();

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col gap-4' dir='rtl'>
        <CustodyHeroCard
          todayStr={c.todayStr}
          isSuperAdmin={c.isSuperAdmin}
          branches={c.branches}
          branchId={c.branchId}
          onSelectBranch={c.setBranchId}
          isLoading={c.isLoading}
          days={c.days}
          todayDay={c.todayDay}
          activeDay={c.activeDay}
          carriedBalance={c.carriedBalance}
          spentPct={c.spentPct}
          onSelectDay={(date) => {
            c.setSelectedDate(date);
            c.setCategoryFilter('ALL');
          }}
          onOpenDaySheet={() => c.setOpenDaySheetOpen(true)}
          onOpenExtraSheet={() => c.setExtraSheetOpen(true)}
          onOpenExpenseSheet={() => {
            c.setExpenseSheetOpen(true);
            setTimeout(() => c.amountRef.current?.focus(), 180);
          }}
          onOpenLedgerImage={(item) => c.setLightboxState({ items: [item], index: 0 })}
        />

        {c.isLoading ? (
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-12'>
            <Skeleton className='h-72 rounded-[22px] lg:col-span-8' />
            <Skeleton className='h-72 rounded-[22px] lg:col-span-4' />
          </div>
        ) : c.activeDay ? (
          <CustodyLedgerSection
            activeExpenses={c.activeExpenses}
            filteredExpenses={c.filteredExpenses}
            galleryItems={c.galleryItems}
            categoryBreakdown={c.categoryBreakdown}
            imagesCount={c.imagesCount}
            viewMode={c.viewMode}
            onViewModeChange={c.setViewMode}
            onlyWithImages={c.onlyWithImages}
            onToggleOnlyWithImages={() => c.setOnlyWithImages((v) => !v)}
            categoryFilter={c.categoryFilter}
            onCategoryFilterChange={c.setCategoryFilter}
            onOpenReceiptById={c.openReceiptById}
            onSelectGalleryIndex={(idx) =>
              c.setLightboxState({ items: c.galleryItems, index: idx })
            }
            onDeleteExpense={(id) => c.delExpMut.mutate(id)}
            isDeletingExpense={c.delExpMut.isPending}
          />
        ) : null}
      </div>

      <CustodyDialogs
        todayStr={c.todayStr}
        activeDay={c.activeDay}
        carriedBalance={c.carriedBalance}
        amountRef={c.amountRef}
        receiptInputRef={c.receiptInputRef}
        expenseSheetOpen={c.expenseSheetOpen}
        onExpenseSheetOpenChange={c.setExpenseSheetOpen}
        activeCategory={c.activeCategory}
        onActiveCategoryChange={c.setActiveCategory}
        expAmount={c.expAmount}
        onExpAmountChange={c.setExpAmount}
        expDetail={c.expDetail}
        onExpDetailChange={c.setExpDetail}
        expImageUrl={c.expImageUrl}
        onExpImageUrlChange={c.setExpImageUrl}
        uploadingReceipt={c.uploadingReceipt}
        onReceiptFileChange={c.handleReceiptFileChange}
        isAddingExpense={c.addExpMut.isPending}
        onSubmitExpense={(day) => c.addExpMut.mutate(day)}
        openDaySheetOpen={c.openDaySheetOpen}
        onOpenDaySheetOpenChange={c.setOpenDaySheetOpen}
        openAmount={c.openAmount}
        onOpenAmountChange={c.setOpenAmount}
        isOpeningDay={c.createDayMut.isPending}
        onSubmitOpenDay={(v) => c.createDayMut.mutate(v)}
        extraSheetOpen={c.extraSheetOpen}
        onExtraSheetOpenChange={c.setExtraSheetOpen}
        extraAmount={c.extraAmount}
        onExtraAmountChange={c.setExtraAmount}
        isAddingExtra={c.addExtraMut.isPending}
        onSubmitExtra={(v) => c.addExtraMut.mutate(v)}
      />

      <CustodyReceiptLightbox
        items={c.lightboxState?.items ?? []}
        activeIndex={c.lightboxState?.index ?? null}
        onChangeIndex={(index) => c.setLightboxState((prev) => (prev ? { ...prev, index } : null))}
        onClose={() => c.setLightboxState(null)}
      />
    </PageContainer>
  );
}
