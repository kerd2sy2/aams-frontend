'use client';

import { motion } from 'motion/react';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { CorbelCount } from '@/components/aams/corbel/corbel-sales-dashboard';
import { InventoryItemSheet } from '@/components/aams/inventory/inventory-item-sheet';
import { InventoryStockSheet } from '@/components/aams/inventory/inventory-stock-sheet';
import {
  InventoryPurchaseSheet,
  InvoicePreviewDialog
} from '@/components/aams/inventory/inventory-purchase-sheet';
import { InventoryItemsTab } from '@/components/aams/inventory/inventory-items-tab';
import { InventoryInvoicesTab } from '@/components/aams/inventory/inventory-invoices-tab';
import { InventoryTransactionsTab } from '@/components/aams/inventory/inventory-transactions-tab';
import { InventoryDeleteDialogs } from '@/components/aams/inventory/inventory-delete-dialogs';
import { useInventoryPage } from '@/components/aams/inventory/use-inventory-page';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import { AlertTriangle, Droplet, History, Package, Plus, Receipt, RefreshCw } from 'lucide-react';

export default function InventoryPage() {
  const inv = useInventoryPage();

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col gap-5' dir='rtl'>
        {/* Clean Minimal Page Header */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <div className='flex size-10 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Package className='size-5' strokeWidth={2.2} />
            </div>
            <div>
              <h1 className='text-lg font-black tracking-tight text-foreground'>
                المخزون وقطع الغيار
              </h1>
              <p className='text-xs font-medium text-muted-foreground'>
                إدارة الأصناف، رصيد الزيوت، فواتير المشتريات، وسجل التوريد والصرف
              </p>
            </div>

            {inv.isSuperAdmin && inv.branches.length > 0 && (
              <div className='ms-1 inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
                <button
                  type='button'
                  onClick={() => inv.setBranchId(null)}
                  className={cn(
                    'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                    !inv.branchId
                      ? 'text-white dark:text-[#141416]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {!inv.branchId && (
                    <motion.span
                      layoutId='inv-branch-pill'
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                    />
                  )}
                  <span className='relative z-10'>كل الفروع</span>
                </button>
                {inv.branches.map((b) => {
                  const active = inv.branchId === b.id;
                  return (
                    <button
                      key={b.id}
                      type='button'
                      onClick={() => inv.setBranchId(b.id)}
                      className={cn(
                        'relative min-h-7 cursor-pointer rounded-full px-3 py-0.5 text-xs font-bold transition-colors',
                        active
                          ? 'text-white dark:text-[#141416]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId='inv-branch-pill'
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                        />
                      )}
                      <span className='relative z-10'>{b.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <button
              type='button'
              onClick={inv.invalidateAll}
              disabled={inv.isRefreshing}
              title='تحديث البيانات'
              className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:opacity-60'
            >
              <RefreshCw className={cn('size-3.5', inv.isRefreshing && 'animate-spin')} />
            </button>

            <Button
              type='button'
              variant='outline'
              onClick={() => inv.setPurchaseSheetOpen(true)}
              className='h-9 gap-1.5 rounded-full px-4 text-xs font-bold'
            >
              <Receipt className='size-3.5' />
              <span>فاتورة مشتريات</span>
            </Button>

            <Button
              type='button'
              variant='brand'
              onClick={() => {
                inv.setEditingItem(null);
                inv.setItemSheetOpen(true);
              }}
              className='h-9 gap-1.5 rounded-full px-4 text-xs font-extrabold'
            >
              <Plus className='size-4' />
              <span>إضافة صنف</span>
            </Button>
          </div>
        </div>

        {/* 4 Clean Corbel Bento KPI Cards */}
        <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              inv.setActiveTab('items');
              inv.setItemFilter('all');
            }}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>إجمالي الأصناف</span>
              <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-foreground'>
                <CorbelCount value={inv.kpis.itemsCount} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
              <Package className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>

          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              inv.setActiveTab('items');
              inv.setItemFilter('oil');
            }}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>رصيد الزيوت</span>
              <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-sky-600 dark:text-sky-400'>
                <CorbelCount value={inv.kpis.oilQty} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
              <Droplet className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>

          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              inv.setActiveTab('items');
              inv.setItemFilter('low');
            }}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>تنبيهات النفاد</span>
              <span
                className={cn(
                  'mt-1 block font-mono text-2xl font-black tabular-nums',
                  inv.kpis.lowCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'
                )}
              >
                <CorbelCount value={inv.kpis.lowCount} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe4e6] text-[#212121] dark:bg-rose-500/20 dark:text-[#f5f5f5]'>
              <AlertTriangle className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>

          <motion.button
            type='button'
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => inv.setActiveTab('purchases')}
            className={cn(
              CARD_SURFACE,
              'flex cursor-pointer items-center justify-between p-4 text-right transition-colors hover:border-foreground/25'
            )}
          >
            <div>
              <span className='block text-xs font-bold text-muted-foreground'>
                فواتير المشتريات
              </span>
              <span className='mt-1 block font-mono text-2xl font-black tabular-nums text-foreground'>
                <CorbelCount value={inv.kpis.purchasesTotal} duration={0.4} />
              </span>
            </div>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
              <Receipt className='size-4' strokeWidth={2.2} />
            </div>
          </motion.button>
        </div>

        {/* Main Unified Card with Sliding Tabs */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className={cn(CARD_SURFACE, 'flex flex-1 flex-col overflow-hidden')}
        >
          <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5'>
            <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-1'>
              {(
                [
                  { id: 'items', label: `الأصناف والأرصدة (${inv.allItems.length})`, icon: Package },
                  {
                    id: 'purchases',
                    label: `فواتير المشتريات (${inv.purchasesTotal})`,
                    icon: Receipt
                  },
                  { id: 'transactions', label: `سجل الحركات (${inv.txTotal})`, icon: History }
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = inv.activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type='button'
                    onClick={() => inv.setActiveTab(tab.id)}
                    className={cn(
                      'relative inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold transition-colors',
                      active
                        ? 'text-white dark:text-[#141416]'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='inv-main-tab-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-[#212121] dark:bg-[#f5f5f5]'
                      />
                    )}
                    <Icon className='relative z-10 size-3.5' />
                    <span className='relative z-10'>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {inv.activeTab === 'items' && (
              <div className='inline-flex items-center gap-1'>
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'oil', label: 'زيوت' },
                    { id: 'spare_part', label: 'قطع غيار' },
                    { id: 'low', label: 'قارب النفاد' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type='button'
                    onClick={() => inv.setItemFilter(opt.id)}
                    className={cn(
                      'h-8 cursor-pointer rounded-full px-3 text-xs font-bold transition-colors',
                      inv.itemFilter === opt.id
                        ? 'bg-[#ffe2ce] text-[#c94700] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'
                        : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {inv.activeTab === 'transactions' && (
              <div className='flex flex-wrap items-center gap-2'>
                <NativeSelect
                  value={inv.txItemFilter}
                  onChange={(e) => inv.setTxItemFilter(e.target.value)}
                  className='h-8 w-44 rounded-full text-xs'
                >
                  <option value='all'>كل الأصناف</option>
                  {inv.allItems.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name}
                    </option>
                  ))}
                </NativeSelect>
                <div className='inline-flex items-center gap-0.5 rounded-full bg-muted p-0.5'>
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'in', label: 'وارد' },
                      { id: 'out', label: 'صرف' }
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type='button'
                      onClick={() => inv.setTxTypeFilter(opt.id)}
                      className={cn(
                        'h-7 cursor-pointer rounded-full px-2.5 text-[11px] font-bold transition-colors',
                        inv.txTypeFilter === opt.id
                          ? 'bg-card text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {inv.activeTab === 'items' && (
            <InventoryItemsTab
              isLoading={inv.itemsLoading}
              items={inv.filteredItems}
              onCreateNew={() => {
                inv.setEditingItem(null);
                inv.setItemSheetOpen(true);
              }}
              onStockAction={inv.setStockTarget}
              onEditItem={(item) => {
                inv.setEditingItem(item);
                inv.setItemSheetOpen(true);
              }}
              onDeleteItem={inv.setDeleteItemTarget}
            />
          )}

          {inv.activeTab === 'purchases' && (
            <InventoryInvoicesTab
              isLoading={inv.purchasesLoading}
              purchases={inv.purchases}
              total={inv.purchasesTotal}
              page={inv.purchasePage}
              totalPages={inv.purchasesTotalPages}
              onPageChange={inv.setPurchasePage}
              onCreatePurchase={() => inv.setPurchaseSheetOpen(true)}
              onPreviewInvoice={inv.setPreviewInvoice}
              onDeleteInvoice={inv.setDeleteInvoiceTarget}
            />
          )}

          {inv.activeTab === 'transactions' && (
            <InventoryTransactionsTab
              isLoading={inv.txLoading}
              isFetching={inv.txFetching}
              transactions={inv.transactions}
              branchNameById={inv.branchNameById}
              total={inv.txTotal}
              page={inv.txPage}
              totalPages={inv.txTotalPages}
              onPageChange={inv.setTxPage}
              onDeleteTransaction={inv.setDeleteTxTarget}
            />
          )}
        </motion.section>
      </div>

      <InventoryItemSheet
        open={inv.itemSheetOpen}
        onOpenChange={(open) => {
          inv.setItemSheetOpen(open);
          if (!open) inv.setEditingItem(null);
        }}
        editingItem={inv.editingItem}
        branches={inv.branches}
        defaultBranchId={inv.branchId ?? inv.branches[0]?.id}
        isSubmitting={inv.createItemMut.isPending || inv.updateItemMut.isPending}
        onSubmitCreate={(payload) => inv.createItemMut.mutate(payload)}
        onSubmitUpdate={(id, payload) => inv.updateItemMut.mutate({ id, data: payload })}
      />

      <InventoryStockSheet
        target={inv.stockTarget}
        onClose={() => inv.setStockTarget(null)}
        branches={inv.branches}
        employees={inv.employees.filter((e) => !isAbscondedOrResigned(e))}
        defaultBranchId={inv.branchId ?? inv.branches[0]?.id}
        isSubmitting={inv.stockMut.isPending}
        onSubmit={(payload) => inv.stockMut.mutate(payload)}
      />

      <InventoryPurchaseSheet
        open={inv.purchaseSheetOpen}
        onOpenChange={inv.setPurchaseSheetOpen}
        items={inv.allItems}
        branches={inv.branches}
        defaultBranchId={inv.branchId ?? inv.branches[0]?.id}
        isSubmitting={inv.createPurchaseMut.isPending}
        onSubmit={(payload) => inv.createPurchaseMut.mutate(payload)}
      />

      <InvoicePreviewDialog
        invoice={inv.previewInvoice}
        onClose={() => inv.setPreviewInvoice(null)}
      />

      <InventoryDeleteDialogs
        deleteItemTarget={inv.deleteItemTarget}
        onCloseDeleteItem={() => inv.setDeleteItemTarget(null)}
        isDeletingItem={inv.deleteItemMut.isPending}
        onConfirmDeleteItem={(id) => inv.deleteItemMut.mutate(id)}
        deleteInvoiceTarget={inv.deleteInvoiceTarget}
        onCloseDeleteInvoice={() => inv.setDeleteInvoiceTarget(null)}
        isDeletingInvoice={inv.deletePurchaseMut.isPending}
        onConfirmDeleteInvoice={(id) => inv.deletePurchaseMut.mutate(id)}
        deleteTxTarget={inv.deleteTxTarget}
        onCloseDeleteTx={() => inv.setDeleteTxTarget(null)}
        isDeletingTx={inv.deleteTxMut.isPending}
        onConfirmDeleteTx={(id) => inv.deleteTxMut.mutate(id)}
      />
    </PageContainer>
  );
}
