'use client';

import { Users, User, Check, X } from 'lucide-react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { InvestigationState } from './use-investigation-state';

export function DrawerEmployeeSelector({ state }: { state: InvestigationState }) {
  return (
    <>
      {!state.editingId && (
        <div className='flex items-center justify-between p-1 bg-muted/60 rounded-xl border border-border/60'>
          <button
            type='button'
            onClick={() => {
              state.setIsBulkMode(false);
              state.setEmployeeSearch('');
            }}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer',
              !state.isBulkMode
                ? 'bg-background text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <User className='size-3.5' />
            موظف فردي
          </button>
          <button
            type='button'
            onClick={() => {
              state.setIsBulkMode(true);
              state.setEmployeeSearch('');
            }}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer',
              state.isBulkMode
                ? 'bg-background text-foreground shadow-xs border-blue-500/30'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Users className='size-3.5 text-blue-600' />
            تقرير مجمع (عدة موظفين)
            {state.selectedEmployees.length > 0 && (
              <span className='bg-blue-600 text-white rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none'>
                {state.selectedEmployees.length}
              </span>
            )}
          </button>
        </div>
      )}

      {state.isBulkMode ? (
        <div className='space-y-3 rounded-xl bg-blue-50/40 dark:bg-blue-950/20 p-3.5 border border-blue-200/60 dark:border-blue-800/40'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-1.5'>
              <Users className='size-4 text-blue-600' />
              <Label className='text-xs font-bold text-foreground'>
                الموظفون المشمولون بالتقرير:
              </Label>
            </div>
            {state.selectedEmployees.length > 0 && (
              <button
                type='button'
                onClick={state.clearAllSelectedEmployees}
                className='text-[11px] text-destructive hover:underline font-bold cursor-pointer'
              >
                مسح الكل ({state.selectedEmployees.length})
              </button>
            )}
          </div>

          <div className='relative'>
            <Icons.search className='text-muted-foreground pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 start-3' />
            <Input
              placeholder='ابحث عن موظف بالاسم أو رقم الهوية لإضافته...'
              value={state.employeeSearch}
              onChange={(e) => state.setEmployeeSearch(e.target.value)}
              className='ps-9 text-xs bg-background'
            />
          </div>

          {state.searching && (
            <div className='text-muted-foreground py-1.5 text-center text-xs'>
              <Icons.spinner className='inline-block size-3.5 animate-spin mr-1' />
              جارٍ البحث...
            </div>
          )}

          {state.searchResults && state.searchResults.length > 0 && (
            <div className='rounded-lg border bg-background max-h-48 overflow-y-auto shadow-sm divide-y divide-border'>
              <div className='p-2 bg-muted/40 flex items-center justify-between text-[11px] text-muted-foreground font-bold'>
                <span>نتائج البحث ({state.searchResults.length}):</span>
                <button
                  type='button'
                  onClick={state.selectAllFromSearchResults}
                  className='text-blue-600 hover:underline cursor-pointer'
                >
                  + إضافة كل النتائج
                </button>
              </div>
              {state.searchResults.map((emp) => {
                const isSelected = state.selectedEmployees.some((e) => e.id === emp.id);
                return (
                  <button
                    key={emp.id}
                    type='button'
                    onClick={() => state.toggleEmployeeSelection(emp)}
                    className={cn(
                      'flex w-full items-center justify-between p-2 text-start text-xs transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-bold'
                        : 'hover:bg-muted/50'
                    )}
                  >
                    <div className='flex items-center gap-2'>
                      <div
                        className={cn(
                          'size-4 rounded flex items-center justify-center border text-[10px]',
                          isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300'
                        )}
                      >
                        {isSelected && <Check className='size-3 stroke-[3]' />}
                      </div>
                      <span>{emp.name}</span>
                    </div>
                    <span className='text-muted-foreground font-mono text-[11px]'>
                      {emp.national_id}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {state.selectedEmployees.length > 0 ? (
            <div className='space-y-1.5'>
              <div className='flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1 border rounded-lg bg-background/60'>
                {state.selectedEmployees.map((emp) => (
                  <div
                    key={emp.id}
                    className='inline-flex items-center gap-1.5 bg-background border border-blue-200 dark:border-blue-800 rounded-lg px-2.5 py-1 text-xs shadow-2xs'
                  >
                    <span className='font-bold text-foreground'>{emp.name}</span>
                    <span className='text-muted-foreground font-mono text-[10px]'>
                      ({emp.national_id})
                    </span>
                    <button
                      type='button'
                      onClick={() => state.removeSelectedEmployee(emp.id)}
                      className='text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded size-4 flex items-center justify-center transition-colors cursor-pointer'
                      title='إزالة'
                    >
                      <X className='size-3' />
                    </button>
                  </div>
                ))}
              </div>
              <p className='text-[10.5px] text-blue-700 dark:text-blue-300 font-medium px-1'>
                💡 سيتم حفظ التقرير وإضافته في سجل كل موظف من المحددين أعلاه بشكل رسمي ومستقل.
              </p>
            </div>
          ) : (
            <div className='text-center py-4 px-2 border border-dashed rounded-lg text-xs text-muted-foreground bg-background/50'>
              <Users className='size-6 mx-auto mb-1 opacity-40 text-blue-600' />
              <p className='font-medium'>لم يتم اختيار موظفين بعد</p>
              <p className='text-[10px] opacity-70'>
                ابحث بالاسم أو الهوية أعلاه واضغط لإضافة الموظفين إلى التقرير المجمع
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className='space-y-2.5 rounded-xl bg-muted/30 p-3.5 border border-border/60'>
          <Label className='text-xs font-bold text-foreground'>الموظف / المندوب:</Label>
          <div className='relative'>
            <Icons.search className='text-muted-foreground pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 start-3' />
            <Input
              placeholder='ابحث عن الموظف بالاسم أو رقم الهوية...'
              value={state.employeeSearch}
              onChange={(e) => {
                state.setEmployeeSearch(e.target.value);
                if (state.selectedEmployee) state.setSelectedEmployee(null);
              }}
              className='ps-9 text-xs'
            />
          </div>

          {state.searching && (
            <div className='text-muted-foreground py-2 text-center text-xs'>
              <Icons.spinner className='inline-block size-3.5 animate-spin mr-1' />
              جارٍ البحث...
            </div>
          )}

          {state.searchResults && state.searchResults.length > 0 && !state.selectedEmployee && (
            <div className='divide-y divide-border rounded-lg border bg-background max-h-36 overflow-y-auto shadow-sm'>
              {state.searchResults.map((emp) => (
                <button
                  key={emp.id}
                  type='button'
                  onClick={() => state.handleSelectEmployee(emp)}
                  className='flex w-full items-center justify-between p-2 text-start text-xs hover:bg-muted/50 transition-colors cursor-pointer'
                >
                  <span className='font-bold'>{emp.name}</span>
                  <span className='text-muted-foreground font-mono'>{emp.national_id}</span>
                </button>
              ))}
            </div>
          )}

          {state.selectedEmployee && (
            <div className='flex items-center justify-between p-2.5 rounded-lg bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 mt-2'>
              <div className='flex items-center gap-2'>
                <User className='size-4 text-blue-600' />
                <div>
                  <p className='font-bold text-xs text-foreground'>{state.selectedEmployee.name}</p>
                  <p className='text-[10px] text-muted-foreground font-mono'>
                    رقم الهوية: {state.selectedEmployee.national_id || '—'}
                  </p>
                </div>
              </div>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={() => {
                  state.setSelectedEmployee(null);
                  state.setEmployeeName('');
                  state.setNationalId('');
                  state.setEmployeeSearch('');
                }}
                className='h-7 text-xs text-destructive hover:bg-destructive/10'
              >
                تغيير
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
