'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { IdentifierPerformance } from '@/types/target';
import { getAppMeta, getIdentifierState, getLinkedEmployees } from './identifier-types';
import { Ban, Edit2, Link2, Link2Off, Phone, RotateCcw, UserPlus } from 'lucide-react';

interface IdentifierCardProps {
  item: IdentifierPerformance;
  linkingId: string | null;
  onToggleBlock: (item: IdentifierPerformance) => void;
  onEdit: (item: IdentifierPerformance) => void;
  onOpenLink: (item: IdentifierPerformance) => void;
  onUnlink: (item: IdentifierPerformance, employeeId?: string) => void;
}

export function IdentifierStatusBadge({ item }: { item: IdentifierPerformance }) {
  const state = getIdentifierState(item);
  if (state === 'BLOCKED') {
    return (
      <span className='inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-extrabold text-red-700 dark:text-red-300'>
        <span className='size-1.5 rounded-full bg-red-500' />
        محظور
      </span>
    );
  }
  if (state === 'ACTIVE') {
    return (
      <span className='inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300'>
        <span className='size-1.5 rounded-full bg-emerald-500' />
        نشط
      </span>
    );
  }
  return (
    <span className='inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-700 dark:text-sky-300'>
      <span className='size-1.5 rounded-full bg-sky-500' />
      متبقي
    </span>
  );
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
  const state = getIdentifierState(item);
  const isBlocked = state === 'BLOCKED';
  const displayName = item.name_ar || item.name || item.code || 'معرّف';
  const displayCode = item.code || item.ninja_id || item.mobile || '';
  const linkedList = getLinkedEmployees(item);

  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all',
        isBlocked
          ? 'border-red-500/30 bg-red-500/[0.03]'
          : state === 'AVAILABLE'
            ? 'border-sky-500/25 bg-card hover:border-sky-500/45'
            : 'border-border/80 bg-card hover:border-[#e15200]/35'
      )}
    >
      {/* Top Row: Avatar + Name + Status Badge + Actions */}
      <div className='flex items-start justify-between gap-2.5'>
        <div className='flex min-w-0 flex-1 items-center gap-3'>
          <div className='relative shrink-0'>
            <Avatar className='size-11 border border-border'>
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
            <div className='flex flex-wrap items-center gap-1.5'>
              <p className='truncate text-sm font-extrabold text-foreground'>{displayName}</p>
              <IdentifierStatusBadge item={item} />
            </div>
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

        {/* Actions: Block/Unblock + Edit */}
        <div className='flex shrink-0 items-center gap-1'>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={() => onToggleBlock(item)}
            className={cn(
              'size-9 cursor-pointer rounded-xl touch-manipulation',
              isBlocked
                ? 'text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400'
                : 'text-muted-foreground hover:bg-red-500/10 hover:text-red-600'
            )}
            title={isBlocked ? 'فك الحظر وتفعيل المعرّف' : 'حظر المعرّف'}
            aria-label={isBlocked ? 'فك الحظر' : 'حظر المعرّف'}
          >
            {isBlocked ? <RotateCcw className='size-4' /> : <Ban className='size-4' />}
          </Button>

          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={() => onEdit(item)}
            className='size-9 cursor-pointer rounded-xl text-muted-foreground touch-manipulation hover:text-foreground'
            title='تعديل بيانات المعرّف'
            aria-label='تعديل'
          >
            <Edit2 className='size-4' />
          </Button>
        </div>
      </div>

      {/* Bottom Row: Multi-Driver Linked List + Link Driver Button */}
      {linkedList.length === 0 ? (
        <button
          type='button'
          onClick={() => onOpenLink(item)}
          className='flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/90 bg-muted/20 text-xs font-bold text-muted-foreground transition-colors touch-manipulation hover:border-[#e15200]/50 hover:bg-[#e15200]/5 hover:text-[#e15200] active:scale-[0.99]'
        >
          <UserPlus className='size-3.5' />
          <span>ربط بمندوب</span>
        </button>
      ) : (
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
                className='inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors touch-manipulation hover:bg-destructive/10 hover:text-destructive'
                title='فك ربط هذا المندوب'
                aria-label='فك ربط المندوب'
              >
                <Link2Off className='size-3.5' />
              </button>
            </div>
          ))}

          <button
            type='button'
            disabled={linkingId === item.id}
            onClick={() => onOpenLink(item)}
            className='flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/80 bg-muted/15 text-[11px] font-extrabold text-[#e15200] transition-colors touch-manipulation hover:border-[#e15200]/60 hover:bg-[#e15200]/10 dark:text-[#ff8d4c]'
          >
            <UserPlus className='size-3.5' />
            <span>إضافة مندوب آخر ({linkedList.length})</span>
          </button>
        </div>
      )}
    </div>
  );
}
