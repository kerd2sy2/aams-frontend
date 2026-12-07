'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { IdentifierPerformance } from '@/types/target';
import { getAppMeta } from './identifier-types';
import { Ban, CheckCircle2, Edit2, Link2, Link2Off, Phone, UserPlus } from 'lucide-react';

interface IdentifierCardProps {
  item: IdentifierPerformance;
  linkingId: string | null;
  onToggleBlock: (item: IdentifierPerformance) => void;
  onEdit: (item: IdentifierPerformance) => void;
  onOpenLink: (item: IdentifierPerformance) => void;
  onUnlink: (item: IdentifierPerformance, employeeId?: string) => void;
}

export function IdentifierCard({
  item,
  linkingId,
  onToggleBlock,
  onEdit,
  onOpenLink,
  onUnlink
}: IdentifierCardProps) {
  const appMeta = getAppMeta(item.app_name);
  const isBlocked = Boolean(item.is_blocked);
  const displayName = item.name_ar || item.name || item.code || 'معرّف';
  const displayCode = item.code || item.ninja_id || item.mobile || '';

  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all',
        isBlocked
          ? 'border-red-500/35 bg-red-500/[0.03]'
          : 'border-border/80 bg-card hover:border-[#e15200]/35'
      )}
    >
      {/* Top Row: Avatar + Name + App + Status Toggle */}
      <div className='flex items-start justify-between gap-3'>
        <div className='flex min-w-0 flex-1 items-center gap-3'>
          <div className='relative shrink-0'>
            <Avatar className='size-12 border border-border'>
              {item.avatar ? <AvatarImage src={item.avatar} alt={displayName} /> : null}
              <AvatarFallback className='bg-muted text-xs font-extrabold text-foreground'>
                {displayName.slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            {appMeta.logo && (
              <img
                src={appMeta.logo}
                alt={appMeta.label}
                className='absolute -bottom-0.5 -end-0.5 size-5 rounded-md border border-background bg-white object-contain p-0.5 shadow-xs'
              />
            )}
          </div>

          <div className='min-w-0 flex-1'>
            <p className='truncate text-sm font-extrabold text-foreground'>{displayName}</p>
            <div className='mt-0.5 flex flex-wrap items-center gap-1.5 text-xs'>
              <span className='font-bold' style={{ color: appMeta.color }}>
                {appMeta.label}
              </span>
              {displayCode && (
                <>
                  <span className='text-muted-foreground'>·</span>
                  <span className='inline-flex items-center gap-1 font-mono text-muted-foreground'>
                    <Phone className='size-3' />
                    {displayCode}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick Edit + Active/Blocked Toggle */}
        <div className='flex shrink-0 items-center gap-1'>
          <button
            type='button'
            onClick={() => onToggleBlock(item)}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition-colors',
              isBlocked
                ? 'border-red-500/40 bg-red-500/15 text-red-700 hover:bg-red-500/25 dark:text-red-300'
                : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
            )}
            title={isBlocked ? 'اضغط لفك الحظر' : 'اضغط لحظر المعرّف'}
          >
            {isBlocked ? (
              <>
                <Ban className='size-3' />
                <span>محظور</span>
              </>
            ) : (
              <>
                <CheckCircle2 className='size-3' />
                <span>متاح</span>
              </>
            )}
          </button>

          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={() => onEdit(item)}
            className='size-8 rounded-lg text-muted-foreground hover:text-foreground'
            aria-label='تعديل'
          >
            <Edit2 className='size-3.5' />
          </Button>
        </div>
      </div>

      {/* Bottom Row: Multi-Driver Linked List + Add Another Driver Button */}
      {(() => {
        const linkedList =
          item.linked_employees && item.linked_employees.length > 0
            ? item.linked_employees
            : item.employee
              ? [item.employee]
              : [];

        if (linkedList.length === 0) {
          return (
            <button
              type='button'
              onClick={() => onOpenLink(item)}
              className='flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/90 bg-muted/20 text-xs font-bold text-muted-foreground transition-colors hover:border-[#e15200]/50 hover:bg-[#e15200]/5 hover:text-[#e15200]'
            >
              <UserPlus className='size-3.5' />
              <span>ربط بمندوب</span>
            </button>
          );
        }

        return (
          <div className='flex flex-col gap-1.5'>
            {linkedList.map((emp) => (
              <div
                key={emp.id}
                className='flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-1.5'
              >
                <div className='flex min-w-0 items-center gap-2'>
                  <Link2 className='size-3.5 shrink-0 text-[#e15200]' />
                  <span className='truncate text-xs font-bold text-foreground'>{emp.name}</span>
                  {emp.key_number && (
                    <span className='shrink-0 rounded-md bg-background px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground'>
                      #{emp.key_number}
                    </span>
                  )}
                </div>
                <button
                  type='button'
                  disabled={linkingId === item.id}
                  onClick={() => onUnlink(item, emp.id)}
                  className='cursor-pointer rounded-lg p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive'
                  title='فك ربط هذا المندوب'
                >
                  <Link2Off className='size-3.5' />
                </button>
              </div>
            ))}

            <button
              type='button'
              disabled={linkingId === item.id}
              onClick={() => onOpenLink(item)}
              className='flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/80 bg-muted/15 text-[11px] font-extrabold text-[#e15200] transition-colors hover:border-[#e15200]/60 hover:bg-[#e15200]/10 dark:text-[#ff8d4c]'
            >
              <UserPlus className='size-3.5' />
              <span>إضافة مندوب آخر ({linkedList.length})</span>
            </button>
          </div>
        );
      })()}
    </div>
  );
}
