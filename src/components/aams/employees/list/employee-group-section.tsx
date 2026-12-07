'use client';

import { useRouter } from 'next/navigation';
import {
  BadgeCheck,
  Bike,
  Building2,
  ChevronDown,
  Edit2,
  ShieldCheck,
  Trash2,
  Wrench
} from 'lucide-react';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { isAbscondedOrResigned } from '@/lib/aams/employee-status';
import {
  getAppDisplayInfo,
  matchIdentifierRecord,
  parseEmployeeIdentifiers
} from '@/lib/aams/employee-identifiers';
import { cn } from '@/lib/utils';
import type { Employee, Role } from '@/types/aams';
import type { IdentifierPerformance } from '@/types/target';
import {
  DepartmentPill,
  EmployeeAvatar,
  WorkStatusBadge,
  getWhatsAppURL,
  type BranchGroup
} from './employee-list-helpers';

const BRANCH_PASTELS = [
  'bg-[#e0f2fe] dark:bg-sky-900/40',
  'bg-[#dcfce7] dark:bg-emerald-900/40',
  'bg-[#f3e8ff] dark:bg-purple-900/40',
  'bg-[#fef3c7] dark:bg-amber-900/40'
];

interface EmployeeGroupSectionProps {
  group: BranchGroup;
  groupIdx: number;
  isCollapsed: boolean;
  highlightedEmployeeId?: string | null;
  search: string;
  rolesList: Role[];
  identifiersList: IdentifierPerformance[];
  onToggleGroup: (id: string) => void;
  onOpenPermissionSheet: (emp: Employee) => void;
  onSelectDeleteTarget: (emp: Employee) => void;
}

export function EmployeeGroupSection({
  group,
  groupIdx,
  isCollapsed,
  highlightedEmployeeId,
  search,
  rolesList,
  identifiersList,
  onToggleGroup,
  onOpenPermissionSheet,
  onSelectDeleteTarget
}: EmployeeGroupSectionProps) {
  const router = useRouter();
  const visibleCount = search.trim()
    ? group.employees.length
    : group.employees.filter((e) => !isAbscondedOrResigned(e)).length;

  const groupIconBg =
    group.id === 'supervisors'
      ? 'bg-[#e0e7ff] dark:bg-indigo-900/40'
      : group.id === 'maintenance_cleaners'
        ? 'bg-[#ffedd5] dark:bg-orange-900/40'
        : BRANCH_PASTELS[groupIdx % BRANCH_PASTELS.length];

  return (
    <section className='overflow-hidden rounded-[20px] border border-border/60 bg-card'>
      <button
        type='button'
        onClick={() => onToggleGroup(group.id)}
        className='flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-right transition-colors hover:bg-muted/20'
      >
        <div className='flex min-w-0 items-center gap-3'>
          <div
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-full text-[#212121] dark:text-[#f5f5f5]',
              groupIconBg
            )}
          >
            {group.id === 'supervisors' ? (
              <ShieldCheck className='size-4' />
            ) : group.id === 'maintenance_cleaners' ? (
              <Wrench className='size-4' />
            ) : (
              <Building2 className='size-4' />
            )}
          </div>
          <div className='min-w-0'>
            <h2 className='truncate text-sm font-extrabold text-foreground md:text-base'>
              {group.name}
            </h2>
            <p className='truncate text-xs text-muted-foreground'>{group.subtitle}</p>
          </div>
        </div>

        <div className='flex shrink-0 items-center gap-2'>
          <Badge
            variant='secondary'
            className='tabular-nums rounded-full px-2.5 py-0.5 text-xs font-bold'
          >
            {visibleCount} موظف
          </Badge>
          <ChevronDown
            className={cn(
              'size-4 text-muted-foreground transition-transform duration-200',
              isCollapsed && 'rotate-180'
            )}
          />
        </div>
      </button>

      {!isCollapsed && (
        <div className='border-t border-border/60'>
          {/* Desktop Clean 6-Column Table */}
          <div className='hidden overflow-x-auto md:block'>
            <Table>
              <TableHeader>
                <TableRow className='bg-muted/35 hover:bg-muted/35'>
                  <TableHead className='w-[76px] text-center text-xs font-bold'>المفتاح</TableHead>
                  <TableHead className='min-w-[230px] text-right text-xs font-bold'>
                    الموظف
                  </TableHead>
                  <TableHead className='text-right text-xs font-bold'>
                    {group.isSupport ? 'الوظيفة والصلاحية' : 'التطبيق والمعرف'}
                  </TableHead>
                  <TableHead className='text-center text-xs font-bold'>المركبة</TableHead>
                  <TableHead className='text-center text-xs font-bold'>الوردية</TableHead>
                  <TableHead className='w-[150px] text-end text-xs font-bold'>إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.employees.map((emp, idx) => {
                  const phoneNum = emp.phone || emp.employee_number || '';
                  const waUrl = getWhatsAppURL(phoneNum, `السلام عليكم ${emp.name} `);
                  const isOut = isAbscondedOrResigned(emp);
                  const matchedRole = rolesList.find((r) => r.id === emp.role_id);

                  const isHighlighted =
                    Boolean(highlightedEmployeeId) &&
                    String(highlightedEmployeeId) === String(emp.id);

                  return (
                    <TableRow
                      key={emp.id}
                      data-employee-id={emp.id}
                      onClick={() => router.push(`/dashboard/employees/${emp.id}`)}
                      className={cn(
                        'cursor-pointer transition-colors hover:bg-muted/30',
                        isOut && 'opacity-65',
                        isHighlighted &&
                          'bg-[#e15200]/[0.08] ring-2 ring-inset ring-[#e15200]/70 hover:bg-[#e15200]/[0.12]'
                      )}
                    >
                      <TableCell className='text-center'>
                        {emp.key_number ? (
                          <span className='tabular-nums inline-flex rounded-lg border border-[#e15200]/25 bg-[#e15200]/10 px-2 py-0.5 font-mono text-xs font-extrabold text-[#e15200] dark:text-[#ff8d4c]'>
                            #{emp.key_number}
                          </span>
                        ) : (
                          <span className='tabular-nums font-mono text-xs text-muted-foreground'>
                            {idx + 1}
                          </span>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className='flex items-center gap-3'>
                          <EmployeeAvatar emp={emp} />
                          <div className='min-w-0'>
                            <div className='flex flex-wrap items-center gap-1.5'>
                              <span className='truncate text-sm font-bold text-foreground'>
                                {emp.name}
                              </span>
                              {emp.is_verified && (
                                <BadgeCheck
                                  className='size-4 shrink-0 fill-[#1d9bf0] text-white'
                                  aria-label='حساب موثّق'
                                />
                              )}
                              <WorkStatusBadge emp={emp} />
                            </div>
                            <div className='mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground'>
                              {phoneNum && (
                                <span className='font-mono' dir='ltr'>
                                  {phoneNum}
                                </span>
                              )}
                              {emp.national_id && (
                                <span className='font-mono opacity-80'>· {emp.national_id}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        {group.isSupport ||
                        (emp.job_role && emp.job_role.toUpperCase() !== 'DRIVER') ? (
                          <div className='flex flex-wrap items-center gap-1.5'>
                            <DepartmentPill role={emp.job_role} />
                            {(matchedRole || emp.role_name) && (
                              <span className='inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary'>
                                <ShieldCheck className='size-3' />
                                {matchedRole?.display_name || emp.role_name}
                              </span>
                            )}
                          </div>
                        ) : (
                          (() => {
                            const empIdents = parseEmployeeIdentifiers(emp);
                            if (empIdents.length === 0) {
                              return <span className='text-xs text-muted-foreground'>—</span>;
                            }
                            return (
                              <div className='flex flex-col gap-1.5'>
                                {empIdents.map((entry) => {
                                  const matchedIdent = matchIdentifierRecord(
                                    entry,
                                    identifiersList
                                  );
                                  const info = getAppDisplayInfo(entry.appType);
                                  const identName =
                                    matchedIdent?.name_ar ||
                                    matchedIdent?.name ||
                                    entry.code ||
                                    info.label;
                                  return (
                                    <div
                                      key={`${entry.appType}::${entry.code}`}
                                      className='flex items-center gap-2'
                                      title={`${info.label} · ${entry.code}`}
                                    >
                                      <div className='relative size-7 shrink-0'>
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                          src={matchedIdent?.avatar || info.logo}
                                          alt={identName}
                                          referrerPolicy='no-referrer'
                                          className='size-full rounded-full border border-border/70 bg-white object-cover'
                                        />
                                        {matchedIdent?.avatar && (
                                          // eslint-disable-next-line @next/next/no-img-element
                                          <img
                                            src={info.logo}
                                            alt={info.label}
                                            className='absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border border-background bg-white object-cover'
                                          />
                                        )}
                                      </div>
                                      <span className='truncate text-xs font-extrabold text-foreground'>
                                        {identName}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })()
                        )}
                      </TableCell>

                      <TableCell className='text-center'>
                        {emp.motorcycle_number ? (
                          <span className='inline-flex items-center gap-1 rounded-lg bg-muted/60 px-2 py-1 font-mono text-xs font-semibold text-foreground'>
                            <Bike className='size-3 text-muted-foreground' />
                            {emp.motorcycle_number}
                          </span>
                        ) : (
                          <span className='text-xs text-muted-foreground'>—</span>
                        )}
                      </TableCell>

                      <TableCell className='text-center'>
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                            emp.shift === 'flexible'
                              ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                              : emp.shift === 'evening' || emp.shift === 'night'
                                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          )}
                        >
                          {emp.shift === 'flexible'
                            ? 'مرن (كيتا)'
                            : emp.shift === 'evening' || emp.shift === 'night'
                              ? 'مسائي'
                              : 'صباحي'}
                        </span>
                      </TableCell>

                      <TableCell className='text-end' onClick={(e) => e.stopPropagation()}>
                        <div className='inline-flex items-center justify-end gap-1'>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target='_blank'
                              rel='noopener noreferrer'
                              title='واتساب'
                              className='flex size-8 items-center justify-center rounded-full text-[#212121]/75 transition-colors hover:bg-muted hover:text-[#212121] dark:text-[#f5f5f5]/75 dark:hover:text-[#f5f5f5]'
                            >
                              <Icons.whatsapp className='size-4' />
                            </a>
                          )}
                          <DashboardLink
                            href={`/dashboard/employees/${emp.id}/edit`}
                            title='تعديل الموظف'
                            className='flex size-8 items-center justify-center rounded-full text-[#212121]/75 transition-colors hover:bg-muted hover:text-[#212121] dark:text-[#f5f5f5]/75 dark:hover:text-[#f5f5f5]'
                          >
                            <Edit2 className='size-3.5' />
                          </DashboardLink>
                          <button
                            type='button'
                            onClick={() => onOpenPermissionSheet(emp)}
                            title='القسم والصلاحيات'
                            className='flex size-8 cursor-pointer items-center justify-center rounded-full text-[#212121]/75 transition-colors hover:bg-muted hover:text-[#212121] dark:text-[#f5f5f5]/75 dark:hover:text-[#f5f5f5]'
                          >
                            <ShieldCheck className='size-4' />
                          </button>
                          <button
                            type='button'
                            onClick={() => onSelectDeleteTarget(emp)}
                            title='أرشفة الموظف'
                            className='flex size-8 cursor-pointer items-center justify-center rounded-full text-[#212121]/75 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-[#f5f5f5]/75 dark:hover:bg-rose-950/40 dark:hover:text-rose-400'
                          >
                            <Trash2 className='size-3.5' />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Cards (< md) */}
          <div className='divide-y divide-border/60 md:hidden'>
            {group.employees.map((emp) => {
              const phoneNum = emp.phone || emp.employee_number || '';
              const waUrl = getWhatsAppURL(phoneNum, `السلام عليكم ${emp.name} `);
              const isOut = isAbscondedOrResigned(emp);

              const isHighlighted =
                Boolean(highlightedEmployeeId) && String(highlightedEmployeeId) === String(emp.id);

              return (
                <div
                  key={`m-${emp.id}`}
                  data-employee-id={emp.id}
                  onClick={() => router.push(`/dashboard/employees/${emp.id}`)}
                  className={cn(
                    'flex flex-col gap-2.5 p-3.5 active:bg-muted/40',
                    isOut && 'opacity-70',
                    isHighlighted && 'bg-[#e15200]/[0.08] ring-2 ring-inset ring-[#e15200]/70'
                  )}
                >
                  <div className='flex items-start justify-between gap-2'>
                    <div className='flex min-w-0 items-center gap-2.5'>
                      <EmployeeAvatar emp={emp} />
                      <div className='min-w-0'>
                        <div className='flex items-center gap-1'>
                          <p className='truncate text-sm font-bold text-foreground'>{emp.name}</p>
                          {emp.is_verified && (
                            <BadgeCheck
                              className='size-4 shrink-0 fill-[#1d9bf0] text-white'
                              aria-label='حساب موثّق'
                            />
                          )}
                        </div>
                        <p className='truncate font-mono text-xs text-muted-foreground'>
                          {phoneNum || emp.national_id || '—'}
                        </p>
                      </div>
                    </div>
                    {emp.key_number ? (
                      <span className='shrink-0 rounded-lg border border-[#e15200]/25 bg-[#e15200]/10 px-2 py-0.5 font-mono text-xs font-extrabold text-[#e15200] dark:text-[#ff8d4c]'>
                        #{emp.key_number}
                      </span>
                    ) : (
                      <DepartmentPill role={emp.job_role} />
                    )}
                  </div>

                  <div className='flex flex-wrap items-center gap-1.5 text-xs'>
                    <WorkStatusBadge emp={emp} />
                    {parseEmployeeIdentifiers(emp).map((entry) => {
                      const matchedIdent = matchIdentifierRecord(entry, identifiersList);
                      const info = getAppDisplayInfo(entry.appType);
                      const identName =
                        matchedIdent?.name_ar || matchedIdent?.name || entry.code || info.label;
                      return (
                        <span
                          key={`m-id-${entry.appType}-${entry.code}`}
                          className='inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-foreground'
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={matchedIdent?.avatar || info.logo}
                            alt=''
                            referrerPolicy='no-referrer'
                            className='size-4 rounded-full bg-white object-cover'
                          />
                          <span className='max-w-[140px] truncate'>{identName}</span>
                        </span>
                      );
                    })}
                    {emp.motorcycle_number && (
                      <span className='inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold'>
                        <Bike className='size-3' />
                        {emp.motorcycle_number}
                      </span>
                    )}
                  </div>

                  <div
                    className='flex items-center gap-2 pt-1'
                    onClick={(e) => e.stopPropagation()}
                  >
                    <DashboardLink
                      href={`/dashboard/employees/${emp.id}/edit`}
                      className='flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#e0f2fe] text-xs font-bold text-[#212121] transition-colors hover:bg-[#bae6fd] dark:bg-sky-900/40 dark:text-[#f5f5f5]'
                    >
                      <Edit2 className='size-3.5' />
                      تعديل
                    </DashboardLink>
                    <button
                      type='button'
                      onClick={() => onOpenPermissionSheet(emp)}
                      className='flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#f3e8ff] text-xs font-bold text-[#212121] transition-colors hover:bg-[#e9d5ff] dark:bg-purple-900/40 dark:text-[#f5f5f5]'
                    >
                      <ShieldCheck className='size-3.5' />
                      الصلاحية
                    </button>
                    {waUrl && (
                      <a
                        href={waUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] transition-colors hover:bg-[#bbf7d0] dark:bg-emerald-900/40 dark:text-[#f5f5f5]'
                        title='واتساب'
                      >
                        <Icons.whatsapp className='size-4' />
                      </a>
                    )}
                    <button
                      type='button'
                      onClick={() => onSelectDeleteTarget(emp)}
                      className='flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-xl bg-[#ffe4e6] text-[#212121] transition-colors hover:bg-[#fecdd3] dark:bg-rose-900/40 dark:text-[#f5f5f5]'
                      title='أرشفة'
                    >
                      <Trash2 className='size-4' />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
