'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import { AlertTriangle } from 'lucide-react';
import type { DedupAction, ExcelImportPreview, ParsedExcelRow } from './target-import-types';

interface TargetImportPreviewProps {
  preview: ExcelImportPreview;
  filteredRows: ParsedExcelRow[];
  dedupAction: DedupAction;
  onDedupActionChange: (action: DedupAction) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
}

export function TargetImportPreview({
  preview,
  filteredRows,
  dedupAction,
  onDedupActionChange,
  searchQuery,
  onSearchQueryChange
}: TargetImportPreviewProps) {
  return (
    <div className='space-y-4 border-t pt-2'>
      {/* KPI Summary Grid */}
      <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
        <div className='bg-muted/40 rounded-xl border p-3 text-center'>
          <p className='text-muted-foreground text-[11px] font-medium'>إجمالي الطلبات</p>
          <p className='text-primary mt-0.5 font-mono text-xl font-bold'>
            {preview.total_orders.toLocaleString('en-US')}
          </p>
        </div>

        <div className='bg-muted/40 rounded-xl border p-3 text-center'>
          <p className='text-muted-foreground text-[11px] font-medium'>عدد المناديب</p>
          <p className='text-foreground mt-0.5 font-mono text-xl font-bold'>
            {preview.drivers_count}
          </p>
        </div>

        <div className='bg-muted/40 rounded-xl border p-3 text-center'>
          <p className='text-muted-foreground text-[11px] font-medium'>المعرفين</p>
          <p className='text-foreground mt-0.5 font-mono text-xl font-bold'>
            {preview.identifiers_count}
          </p>
        </div>

        <div className='bg-muted/40 rounded-xl border p-3 text-center'>
          <p className='text-muted-foreground text-[11px] font-medium'>المكرر</p>
          <p
            className={`mt-0.5 font-mono text-xl font-bold ${
              preview.duplicates_count > 0 ? 'text-amber-500' : 'text-emerald-600'
            }`}
          >
            {preview.duplicates_count}
          </p>
        </div>
      </div>

      {/* Duplication Action Selector */}
      {preview.has_duplicates && (
        <Card className='border-amber-500/40 bg-amber-500/5 shadow-none'>
          <CardHeader className='px-3 pt-3 pb-2'>
            <CardTitle className='flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400'>
              <AlertTriangle className='size-4 shrink-0' />
              تم رصد {preview.duplicates_count} سجل مسجل مسبقاً بنفس التاريخ ({preview.order_date})
            </CardTitle>
          </CardHeader>
          <CardContent className='px-3 pb-3'>
            <div className='flex flex-col gap-2 sm:flex-row'>
              <button
                type='button'
                onClick={() => onDedupActionChange('IGNORE_DUPLICATES')}
                className={`flex-1 rounded-lg border p-2.5 text-start text-[11px] transition-all ${
                  dedupAction === 'IGNORE_DUPLICATES'
                    ? 'border-primary bg-primary/10 text-primary font-bold'
                    : 'border-muted bg-background text-muted-foreground'
                }`}
              >
                <span className='block text-xs font-bold'>تخطي المكرر (مستحسن)</span>
                حفظ السجلات الجديدة فقط
              </button>

              <button
                type='button'
                onClick={() => onDedupActionChange('REPLACE_DUPLICATES')}
                className={`flex-1 rounded-lg border p-2.5 text-start text-[11px] transition-all ${
                  dedupAction === 'REPLACE_DUPLICATES'
                    ? 'border-destructive bg-destructive/10 text-destructive font-bold'
                    : 'border-muted bg-background text-muted-foreground'
                }`}
              >
                <span className='block text-xs font-bold'>استبدال السجلات السابقة</span>
                تحديث سجلات اليوم بالقيم الجديدة
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search & Table */}
      <div className='space-y-2'>
        <div className='flex items-center justify-between gap-2'>
          <span className='text-foreground text-xs font-semibold'>
            معاينة السجلات ({filteredRows.length} من {preview.total_rows})
          </span>
          <div className='relative w-48 sm:w-56'>
            <Icons.search className='text-muted-foreground pointer-events-none absolute start-2 top-1/2 size-3.5 -translate-y-1/2' />
            <Input
              placeholder='بحث بالمندوب أو المعرف...'
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              className='h-7 ps-7 text-xs'
            />
          </div>
        </div>

        <div className='max-h-[300px] overflow-x-auto rounded-lg border'>
          <table className='w-full border-collapse text-start text-[11px]'>
            <thead className='bg-muted/60 sticky top-0 z-10 border-b'>
              <tr>
                <th className='text-muted-foreground p-2 font-semibold'>#</th>
                <th className='text-muted-foreground p-2 font-semibold'>المندوب</th>
                <th className='text-muted-foreground p-2 font-semibold'>المعرف</th>
                <th className='text-muted-foreground p-2 text-center font-semibold'>مسلمة</th>
                <th className='text-muted-foreground p-2 text-center font-semibold'>ملغاة</th>
                <th className='text-muted-foreground p-2 text-center font-semibold'>الإجمالي</th>
                <th className='text-muted-foreground p-2 text-center font-semibold'>الحالة</th>
              </tr>
            </thead>
            <tbody className='divide-y'>
              {filteredRows.slice(0, 100).map((row, idx) => (
                <tr
                  key={idx}
                  className={`hover:bg-muted/30 transition-colors ${
                    row.is_duplicate ? 'bg-amber-500/5' : ''
                  }`}
                >
                  <td className='text-muted-foreground p-2 font-mono'>{row.row_number}</td>
                  <td className='text-foreground p-2 font-semibold'>
                    {row.driver_name}
                    {row.driver_id && (
                      <span className='text-muted-foreground block font-mono text-[9px]'>
                        #{row.driver_id}
                      </span>
                    )}
                  </td>
                  <td className='p-2'>
                    <Badge variant='outline' className='py-0 text-[9px]'>
                      {row.identifier_name || 'افتراضي'}
                    </Badge>
                  </td>
                  <td className='p-2 text-center font-bold text-emerald-600 dark:text-emerald-400'>
                    {row.delivered_count}
                  </td>
                  <td className='text-destructive p-2 text-center font-medium'>
                    {row.cancelled_count}
                  </td>
                  <td className='text-primary p-2 text-center font-bold'>{row.orders_count}</td>
                  <td className='p-2 text-center'>
                    {row.is_duplicate ? (
                      <Badge className='border-amber-500/30 bg-amber-500/15 py-0 text-[9px] text-amber-600 hover:bg-amber-500/20'>
                        مكرر
                      </Badge>
                    ) : (
                      <Badge className='border-emerald-500/30 bg-emerald-500/15 py-0 text-[9px] text-emerald-600 hover:bg-emerald-500/20'>
                        جديد
                      </Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
