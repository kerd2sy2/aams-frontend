'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { IdentifierPerformance } from '@/types/target';
import { getAppMeta, getIdentifierState, getLinkedEmployees } from './identifier-types';
import { IdentifierStatusBadge } from './identifier-card';
import { Ban, Edit2, Link2Off, RotateCcw, UserPlus } from 'lucide-react';

interface IdentifierListProps {
  items: IdentifierPerformance[];
  linkingId: string | null;
  onToggleBlock: (item: IdentifierPerformance) => void;
  onEdit: (item: IdentifierPerformance) => void;
  onOpenLink: (item: IdentifierPerformance) => void;
  onUnlink: (item: IdentifierPerformance, employeeId?: string) => void;
}

export function IdentifierList({
  items,
  linkingId,
  onToggleBlock,
  onEdit,
  onOpenLink,
  onUnlink
}: IdentifierListProps) {
  return (
    <div className='overflow-hidden rounded-2xl border border-border/80 bg-card'>
      {/* Desktop & Tablet Table View (md+) */}
      <div className='hidden overflow-x-auto md:block'>
        <table className='w-full border-collapse text-right text-sm'>
          <thead>
            <tr className='border-b border-border/70 bg-muted/35 text-xs font-extrabold text-muted-foreground'>
              <th className='px-4 py-3'>المعرّف</th>
              <th className='px-3 py-3'>التطبيق</th>
              <th className='px-3 py-3'>الكود / الرقم</th>
              <th className='px-3 py-3'>الحالة</th>
              <th className='px-3 py-3'>المناديب المرتبطين</th>
              <th className='px-4 py-3 text-left'>إجراءات</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-border/60'>
            {items.map((item) => {
              const appMeta = getAppMeta(item.app_name);
              const state = getIdentifierState(item);
              const isBlocked = state === 'BLOCKED';
              const displayName = item.name_ar || item.name || item.code || 'معرّف';
              const displayCode = item.code || item.ninja_id || item.mobile || '—';
              const linkedList = getLinkedEmployees(item);

              return (
                <tr
                  key={item.id}
                  className={cn(
                    'transition-colors hover:bg-muted/25',
                    isBlocked && 'bg-red-500/[0.025]'
                  )}
                >
                  {/* Identifier Name + Avatar */}
                  <td className='px-4 py-2.5'>
                    <div className='flex items-center gap-2.5'>
                      <Avatar className='size-9 shrink-0 border border-border'>
                        {item.avatar ? <AvatarImage src={item.avatar} alt={displayName} /> : null}
                        <AvatarFallback className='bg-muted text-[11px] font-extrabold text-foreground'>
                          {displayName.slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <span className='font-extrabold text-foreground'>{displayName}</span>
                    </div>
                  </td>

                  {/* App */}
                  <td className='px-3 py-2.5 whitespace-nowrap'>
                    <div className='inline-flex items-center gap-1.5'>
                      {appMeta.logo && (
                        <img
                          src={appMeta.logo}
                          alt={appMeta.label}
                          className='size-4 rounded-sm bg-white object-contain p-0.5'
                        />
                      )}
                      <span className='text-xs font-extrabold' style={{ color: appMeta.color }}>
                        {appMeta.label}
                      </span>
                    </div>
                  </td>

                  {/* Code */}
                  <td className='px-3 py-2.5 font-mono text-xs text-muted-foreground whitespace-nowrap'>
                    {displayCode}
                  </td>

                  {/* 3-State Status */}
                  <td className='px-3 py-2.5 whitespace-nowrap'>
                    <IdentifierStatusBadge item={item} />
                  </td>

                  {/* Linked Drivers */}
                  <td className='px-3 py-2.5'>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      {linkedList.map((emp) => (
                        <span
                          key={emp.id}
                          className='inline-flex items-center gap-1.5 rounded-lg border border-border/75 bg-muted/40 py-1 ps-2.5 pe-1 text-xs font-bold text-foreground'
                        >
                          <span>{emp.name}</span>
                          {emp.key_number && (
                            <span className='rounded bg-background px-1 font-mono text-[10px] text-muted-foreground'>
                              #{emp.key_number}
                            </span>
                          )}
                          <button
                            type='button'
                            disabled={linkingId === item.id}
                            onClick={() => onUnlink(item, emp.id)}
                            className='inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive'
                            title='فك ربط المندوب'
                            aria-label='فك ربط المندوب'
                          >
                            <Link2Off className='size-3' />
                          </button>
                        </span>
                      ))}

                      <button
                        type='button'
                        disabled={linkingId === item.id}
                        onClick={() => onOpenLink(item)}
                        className='inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-dashed border-border px-2.5 py-1 text-[11px] font-extrabold text-[#e15200] transition-colors hover:border-[#e15200]/60 hover:bg-[#e15200]/10 dark:text-[#ff8d4c]'
                      >
                        <UserPlus className='size-3.5' />
                        <span>{linkedList.length > 0 ? 'إضافة مندوب' : 'ربط بمندوب'}</span>
                      </button>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className='px-4 py-2.5 whitespace-nowrap'>
                    <div className='flex items-center justify-end gap-1'>
                      <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        onClick={() => onToggleBlock(item)}
                        className={cn(
                          'h-9 cursor-pointer gap-1 rounded-xl px-2.5 text-xs font-bold',
                          isBlocked
                            ? 'text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400'
                            : 'text-muted-foreground hover:bg-red-500/10 hover:text-red-600'
                        )}
                      >
                        {isBlocked ? (
                          <>
                            <RotateCcw className='size-3.5' />
                            <span>فك الحظر</span>
                          </>
                        ) : (
                          <>
                            <Ban className='size-3.5' />
                            <span>حظر</span>
                          </>
                        )}
                      </Button>

                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        onClick={() => onEdit(item)}
                        className='size-9 cursor-pointer rounded-xl text-muted-foreground hover:text-foreground'
                        title='تعديل'
                        aria-label='تعديل'
                      >
                        <Edit2 className='size-4' />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Compact Mobile List Rows (< 768px) */}
      <div className='divide-y divide-border/60 md:hidden'>
        {items.map((item) => {
          const appMeta = getAppMeta(item.app_name);
          const state = getIdentifierState(item);
          const isBlocked = state === 'BLOCKED';
          const displayName = item.name_ar || item.name || item.code || 'معرّف';
          const displayCode = item.code || item.ninja_id || item.mobile || '';
          const linkedList = getLinkedEmployees(item);

          return (
            <div
              key={item.id}
              className={cn('flex flex-col gap-2.5 p-3.5', isBlocked && 'bg-red-500/[0.025]')}
            >
              <div className='flex items-center justify-between gap-2'>
                <div className='flex min-w-0 flex-1 items-center gap-2.5'>
                  <Avatar className='size-9 shrink-0 border border-border'>
                    {item.avatar ? <AvatarImage src={item.avatar} alt={displayName} /> : null}
                    <AvatarFallback className='bg-muted text-[11px] font-extrabold text-foreground'>
                      {displayName.slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className='min-w-0 flex-1'>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <span className='truncate text-sm font-extrabold text-foreground'>
                        {displayName}
                      </span>
                      <IdentifierStatusBadge item={item} />
                    </div>
                    <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                      <span className='font-bold' style={{ color: appMeta.color }}>
                        {appMeta.label}
                      </span>
                      {displayCode && (
                        <>
                          <span>·</span>
                          <span className='font-mono'>{displayCode}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className='flex shrink-0 items-center gap-1'>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    onClick={() => onToggleBlock(item)}
                    className={cn(
                      'size-10 cursor-pointer rounded-xl touch-manipulation',
                      isBlocked
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-muted-foreground hover:text-red-600'
                    )}
                    aria-label={isBlocked ? 'فك الحظر' : 'حظر'}
                  >
                    {isBlocked ? <RotateCcw className='size-4' /> : <Ban className='size-4' />}
                  </Button>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    onClick={() => onEdit(item)}
                    className='size-10 cursor-pointer rounded-xl text-muted-foreground touch-manipulation'
                    aria-label='تعديل'
                  >
                    <Edit2 className='size-4' />
                  </Button>
                </div>
              </div>

              <div className='flex flex-wrap items-center gap-1.5'>
                {linkedList.map((emp) => (
                  <span
                    key={emp.id}
                    className='inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border/75 bg-muted/40 py-1 ps-2.5 pe-1.5 text-xs font-bold text-foreground'
                  >
                    <span>{emp.name}</span>
                    {emp.key_number && (
                      <span className='rounded bg-background px-1 font-mono text-[10px] text-muted-foreground'>
                        #{emp.key_number}
                      </span>
                    )}
                    <button
                      type='button'
                      disabled={linkingId === item.id}
                      onClick={() => onUnlink(item, emp.id)}
                      className='inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground touch-manipulation hover:bg-destructive/15 hover:text-destructive'
                      aria-label='فك ربط المندوب'
                    >
                      <Link2Off className='size-3.5' />
                    </button>
                  </span>
                ))}

                <button
                  type='button'
                  disabled={linkingId === item.id}
                  onClick={() => onOpenLink(item)}
                  className='inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-dashed border-border px-3 py-1 text-xs font-extrabold text-[#e15200] touch-manipulation dark:text-[#ff8d4c]'
                >
                  <UserPlus className='size-3.5' />
                  <span>{linkedList.length > 0 ? 'إضافة مندوب' : 'ربط بمندوب'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
