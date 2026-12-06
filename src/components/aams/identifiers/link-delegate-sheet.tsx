'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import type { IdentifierPerformance } from '@/types/target';
import type { Employee } from '@/types/aams';
import { Check, KeyRound, Search } from 'lucide-react';

interface LinkDelegateSheetProps {
  linkTarget: IdentifierPerformance | null;
  onClose: () => void;
  delegateSearch: string;
  setDelegateSearch: (v: string) => void;
  driversList: Employee[];
  linkingId: string | null;
  onSelectDelegate: (identifier: IdentifierPerformance, emp: Employee) => void;
}

export function LinkDelegateSheet({
  linkTarget,
  onClose,
  delegateSearch,
  setDelegateSearch,
  driversList,
  linkingId,
  onSelectDelegate
}: LinkDelegateSheetProps) {
  return (
    <Sheet
      open={Boolean(linkTarget)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side='left'
        showCloseButton={false}
        className='flex h-full flex-col gap-3 p-5 sm:max-w-md'
      >
        <SheetHeader className='p-0'>
          <SheetTitle className='text-base font-extrabold'>
            ربط المعرّف «{linkTarget?.name_ar || linkTarget?.name}» بمندوب
          </SheetTitle>
        </SheetHeader>

        <div className='relative'>
          <Search className='pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3' />
          <Input
            type='text'
            value={delegateSearch}
            onChange={(e) => setDelegateSearch(e.target.value)}
            placeholder='ابحث باسم المندوب أو رقم المفتاح...'
            className='h-11 rounded-xl ps-9 text-base md:text-sm'
            autoFocus
          />
        </div>

        <div className='flex flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain'>
          {driversList.slice(0, 60).map((emp) => {
            const isCurrent = linkTarget?.employee_id === emp.id;
            return (
              <button
                key={emp.id}
                type='button'
                disabled={Boolean(linkingId)}
                onClick={() => linkTarget && onSelectDelegate(linkTarget, emp)}
                className={cn(
                  'flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-start transition-colors',
                  isCurrent
                    ? 'border-[#e15200] bg-[#e15200]/10'
                    : 'border-border/70 bg-card hover:bg-muted/50'
                )}
              >
                <div className='flex min-w-0 items-center gap-2.5'>
                  <Avatar className='size-9 shrink-0'>
                    {emp.personal_image ? (
                      <AvatarImage src={emp.personal_image} alt={emp.name} />
                    ) : null}
                    <AvatarFallback className='text-xs font-bold'>
                      {emp.name.slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-bold text-foreground'>{emp.name}</p>
                    {emp.key_number && (
                      <p className='inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground'>
                        <KeyRound className='size-3' />#{emp.key_number}
                      </p>
                    )}
                  </div>
                </div>
                {isCurrent && <Check className='size-4 shrink-0 text-[#e15200]' />}
              </button>
            );
          })}
        </div>

        <div className='flex justify-end'>
          <Button
            type='button'
            variant='outline'
            onClick={onClose}
            className='h-10 rounded-xl px-4 font-bold'
          >
            إلغاء
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
