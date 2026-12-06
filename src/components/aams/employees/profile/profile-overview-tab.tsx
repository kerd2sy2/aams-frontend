'use client';

import { motion } from 'motion/react';
import {
  Bike,
  Calendar,
  Check,
  Copy,
  FileCheck,
  Globe,
  IdCard,
  KeyRound,
  Phone
} from 'lucide-react';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import {
  getAppDisplayInfo,
  matchIdentifierRecord,
  type EmployeeAssignedIdentifier
} from '@/lib/aams/employee-identifiers';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/aams';
import type { IdentifierPerformance } from '@/types/target';
import { getExpiryMeta } from './profile-helpers';

interface ProfileOverviewTabProps {
  employee: Employee;
  isDriver: boolean;
  empPhone: string;
  employeeIdentifiers: EmployeeAssignedIdentifier[];
  identifiersList: IdentifierPerformance[];
  copiedField: string | null;
  onCopy: (text: string, field: string) => void;
}

export function ProfileOverviewTab({
  employee,
  isDriver,
  empPhone,
  employeeIdentifiers,
  identifiersList,
  copiedField,
  onCopy
}: ProfileOverviewTabProps) {
  const iqamaMeta = getExpiryMeta(employee.iqama_expiration_date);
  const licenseMeta = getExpiryMeta(employee.license_expiration_date);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
      className={cn(CARD_SURFACE, 'p-5 sm:p-6')}
    >
      <div className='mb-5 flex items-center gap-2.5'>
        <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
          <IdCard className='size-4' strokeWidth={2.2} />
        </div>
        <h2 className='text-[15px] font-extrabold text-foreground'>البيانات الشخصية والتشغيلية</h2>
      </div>

      <div className='grid grid-cols-1 gap-x-8 divide-y divide-border/50 sm:grid-cols-2 lg:grid-cols-3 lg:divide-y-0'>
        <button
          type='button'
          onClick={() => employee.national_id && onCopy(employee.national_id, 'nid')}
          className='flex cursor-pointer items-center justify-between gap-2 border-b border-border/50 py-4 text-right transition-colors hover:opacity-80'
        >
          <div className='flex min-w-0 items-center gap-3'>
            <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
              <IdCard className='size-4' strokeWidth={2} />
            </div>
            <div className='min-w-0'>
              <span className='block text-[11px] font-medium text-muted-foreground'>
                الهوية / الإقامة
              </span>
              <span className='block truncate font-mono text-sm font-extrabold text-foreground'>
                {employee.national_id || '—'}
              </span>
            </div>
          </div>
          {copiedField === 'nid' ? (
            <Check className='size-4 shrink-0 text-emerald-600' />
          ) : (
            <Copy className='size-3.5 shrink-0 text-muted-foreground/45' />
          )}
        </button>

        <button
          type='button'
          onClick={() => empPhone && onCopy(empPhone, 'phone')}
          className='flex cursor-pointer items-center justify-between gap-2 border-b border-border/50 py-4 text-right transition-colors hover:opacity-80'
        >
          <div className='flex min-w-0 items-center gap-3'>
            <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
              <Phone className='size-4' strokeWidth={2} />
            </div>
            <div className='min-w-0'>
              <span className='block text-[11px] font-medium text-muted-foreground'>
                رقم الجوال
              </span>
              <span
                className='block truncate font-mono text-sm font-extrabold text-foreground'
                dir='ltr'
              >
                {empPhone || '—'}
              </span>
            </div>
          </div>
          {copiedField === 'phone' ? (
            <Check className='size-4 shrink-0 text-emerald-600' />
          ) : (
            <Copy className='size-3.5 shrink-0 text-muted-foreground/45' />
          )}
        </button>

        {isDriver && (
          <div className='flex flex-col justify-center gap-2 border-b border-border/50 py-3.5'>
            <span className='text-[11px] font-medium text-muted-foreground'>
              {employeeIdentifiers.length > 1
                ? `المعرّفات (${employeeIdentifiers.length})`
                : 'المعرّف'}
            </span>
            {employeeIdentifiers.length === 0 ? (
              <span className='text-sm font-extrabold text-foreground'>—</span>
            ) : (
              <div className='flex flex-col gap-2'>
                {employeeIdentifiers.map((entry) => {
                  const matched = matchIdentifierRecord(entry, identifiersList);
                  const info = getAppDisplayInfo(entry.appType);
                  const displayName = matched?.name_ar || matched?.name || entry.code || info.label;
                  const copyKey = `appid-${entry.appType}-${entry.code}`;
                  return (
                    <button
                      key={copyKey}
                      type='button'
                      title={`نسخ رقم المعرّف: ${entry.code}`}
                      onClick={() => entry.code && onCopy(entry.code, copyKey)}
                      className='flex cursor-pointer items-center justify-between gap-2 text-right transition-opacity hover:opacity-80'
                    >
                      <div className='flex min-w-0 items-center gap-2.5'>
                        <div className='relative size-9 shrink-0'>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={matched?.avatar || info.logo}
                            alt={displayName}
                            referrerPolicy='no-referrer'
                            className='size-full rounded-full border border-border/70 bg-white object-cover'
                          />
                          {matched?.avatar && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={info.logo}
                              alt={info.label}
                              className='absolute -right-0.5 -bottom-0.5 size-4 rounded-full border border-background bg-white object-cover shadow-xs'
                            />
                          )}
                        </div>
                        <span className='truncate text-sm font-extrabold text-foreground'>
                          {displayName}
                        </span>
                      </div>
                      {copiedField === copyKey ? (
                        <Check className='size-4 shrink-0 text-emerald-600' />
                      ) : (
                        <Copy className='size-3.5 shrink-0 text-muted-foreground/45' />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {isDriver && (
          <div className='flex items-center justify-between gap-3 border-b border-border/50 py-3'>
            <div className='flex min-w-0 items-center gap-3'>
              <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                <Bike className='size-4' strokeWidth={2} />
              </div>
              <div className='min-w-0'>
                <span className='block text-[11px] font-medium text-muted-foreground'>
                  المركبة المسندة
                </span>
                {!employee.motorcycle_number && (
                  <span className='block truncate text-sm font-extrabold text-foreground'>
                    بدون مركبة
                  </span>
                )}
              </div>
            </div>
            {employee.motorcycle_number && (
              <SaudiPlate plate={employee.motorcycle_number} size='xs' />
            )}
          </div>
        )}

        {isDriver && (
          <div className='flex items-center gap-3 border-b border-border/50 py-4'>
            <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0e7ff] text-[#212121] dark:bg-indigo-500/20 dark:text-[#f5f5f5]'>
              <KeyRound className='size-4' strokeWidth={2} />
            </div>
            <div className='min-w-0'>
              <span className='block text-[11px] font-medium text-muted-foreground'>
                رقم المفتاح
              </span>
              <span className='block truncate font-mono text-sm font-extrabold text-foreground'>
                {employee.key_number || '—'}
              </span>
            </div>
          </div>
        )}

        <div className='flex items-center gap-3 border-b border-border/50 py-4'>
          <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#212121] dark:bg-amber-500/20 dark:text-[#f5f5f5]'>
            <Globe className='size-4' strokeWidth={2} />
          </div>
          <div className='min-w-0'>
            <span className='block text-[11px] font-medium text-muted-foreground'>الجنسية</span>
            <span className='block truncate text-sm font-extrabold text-foreground'>
              {employee.nationality || '—'}
            </span>
          </div>
        </div>

        <div className='flex items-center gap-3 border-b border-border/50 py-4'>
          <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
            <Calendar className='size-4' strokeWidth={2} />
          </div>
          <div className='min-w-0'>
            <span className='block text-[11px] font-medium text-muted-foreground'>
              تاريخ الميلاد
            </span>
            <span className='block truncate font-mono text-sm font-extrabold text-foreground'>
              {employee.date_of_birth?.slice(0, 10) || '—'}
            </span>
          </div>
        </div>

        <div className='flex items-center justify-between gap-2 py-4'>
          <div className='flex min-w-0 items-center gap-3'>
            <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
              <FileCheck className='size-4' strokeWidth={2} />
            </div>
            <div className='min-w-0'>
              <span className='block text-[11px] font-medium text-muted-foreground'>
                انتهاء الإقامة
              </span>
              <span className='block truncate font-mono text-sm font-extrabold text-foreground'>
                {employee.iqama_expiration_date?.slice(0, 10) || '—'}
              </span>
            </div>
          </div>
          {employee.iqama_expiration_date && (
            <span
              className={cn(
                'shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                iqamaMeta.badgeCls
              )}
            >
              {iqamaMeta.label}
            </span>
          )}
        </div>

        {isDriver && (
          <div className='flex items-center justify-between gap-2 py-4'>
            <div className='flex min-w-0 items-center gap-3'>
              <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
                <FileCheck className='size-4' strokeWidth={2} />
              </div>
              <div className='min-w-0'>
                <span className='block text-[11px] font-medium text-muted-foreground'>
                  انتهاء الرخصة
                </span>
                <span className='block truncate font-mono text-sm font-extrabold text-foreground'>
                  {employee.license_expiration_date?.slice(0, 10) || '—'}
                </span>
              </div>
            </div>
            {employee.license_expiration_date && (
              <span
                className={cn(
                  'shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                  licenseMeta.badgeCls
                )}
              >
                {licenseMeta.label}
              </span>
            )}
          </div>
        )}
      </div>
    </motion.section>
  );
}
