'use client';

import { formatRiyadh } from '@/lib/aams/riyadh-time';
import { ar } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CheckCircle2 } from 'lucide-react';
import type { EmployeeOrdersRow } from './employee-orders-utils';

interface EmployeeDetailsSheetProps {
  selectedRow: EmployeeOrdersRow | null;
  periodTarget: number;
  isReviewPending: boolean;
  onClose: () => void;
  onReviewSession: (sessionId: string) => void;
}

export function EmployeeDetailsSheet({
  selectedRow,
  periodTarget,
  isReviewPending,
  onClose,
  onReviewSession
}: EmployeeDetailsSheetProps) {
  return (
    <Sheet
      open={Boolean(selectedRow)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side='left'
        showCloseButton={false}
        className='flex h-full flex-col gap-4 overflow-y-auto p-5 sm:max-w-md'
      >
        <SheetHeader className='p-0'>
          <SheetTitle className='text-base font-extrabold'>{selectedRow?.employee_name}</SheetTitle>
        </SheetHeader>

        {selectedRow && (
          <div className='flex flex-col gap-4'>
            <div className='grid grid-cols-3 gap-2 rounded-2xl border border-border bg-muted/35 p-3 text-center'>
              <div>
                <span className='block text-[10px] font-bold text-muted-foreground'>الطلبات</span>
                <span className='font-mono text-lg font-black text-emerald-600 dark:text-emerald-400'>
                  {selectedRow.total_orders}
                </span>
              </div>
              <div>
                <span className='block text-[10px] font-bold text-muted-foreground'>التارجت</span>
                <span className='font-mono text-lg font-black text-[#e15200]'>{periodTarget}</span>
              </div>
              <div>
                <span className='block text-[10px] font-bold text-muted-foreground'>المسافة</span>
                <span className='font-mono text-lg font-black text-foreground'>
                  {selectedRow.total_distance_km.toFixed(0)}
                </span>
              </div>
            </div>

            <div className='flex flex-col gap-2'>
              <h4 className='text-xs font-extrabold text-muted-foreground'>
                الشفتات المسجلة ({selectedRow.sessions.length})
              </h4>
              {selectedRow.sessions.length === 0 ? (
                <p className='rounded-xl border border-dashed py-8 text-center text-xs text-muted-foreground'>
                  لا توجد شفتات في هذه الفترة
                </p>
              ) : (
                selectedRow.sessions.map((s) => (
                  <div
                    key={s.id}
                    className='flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3'
                  >
                    <div className='min-w-0'>
                      <p className='font-mono text-xs font-bold text-foreground'>
                        {formatRiyadh(new Date(s.start_time), 'yyyy-MM-dd · hh:mm a', {
                          locale: ar
                        })}
                      </p>
                      <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                        {Number(s.distance || 0).toFixed(1)} كم ·{' '}
                        {Number(s.fuel_cost || 0).toFixed(1)} ر.س
                      </p>
                    </div>
                    <div className='flex shrink-0 items-center gap-2'>
                      <span className='rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-black text-emerald-700 dark:text-emerald-300'>
                        {s.orders_count ?? 0} طلب
                      </span>
                      {!s.is_reviewed && s.status !== 'ACTIVE' && (
                        <Button
                          type='button'
                          size='sm'
                          onClick={() => onReviewSession(s.id)}
                          disabled={isReviewPending}
                          className='h-8 gap-1 rounded-lg bg-emerald-600 px-2 text-[11px] font-bold text-white hover:bg-emerald-700'
                        >
                          <CheckCircle2 className='size-3.5' />
                          <span>اعتماد</span>
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
