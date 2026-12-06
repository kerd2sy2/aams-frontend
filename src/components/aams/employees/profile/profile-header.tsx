'use client';

import { motion } from 'motion/react';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Clock,
  Edit,
  KeyRound,
  MessageCircle,
  Package,
  ShieldCheck,
  Trash2,
  User
} from 'lucide-react';
import { DashboardLink, setEmployeeOrdersIntent } from '@/components/aams/dashboard-link';
import { CARD_SURFACE } from '@/lib/aams/ui-constants';
import { cn } from '@/lib/utils';
import type { Employee } from '@/types/aams';
import {
  EmployeeDocImage,
  getRoleLabel,
  getShiftLabel,
  getWorkStatusMeta
} from './profile-helpers';

interface ProfileHeaderProps {
  id: string;
  employee: Employee;
  isDriver: boolean;
  personalImg: string;
  waUrl: string | null;
  activeTab: 'overview' | 'documents';
  lastResetPassword: string | null;
  copiedField: string | null;
  isTogglingVerify: boolean;
  onBack: () => void;
  onToggleVerify: () => void;
  onOpenPasswordSheet: () => void;
  onOpenDeleteModal: () => void;
  onOpenLightbox: (src: string, alt: string) => void;
  onChangeTab: (tab: 'overview' | 'documents') => void;
  onCopy: (text: string, field: string) => void;
}

export function ProfileHeader({
  id,
  employee,
  isDriver,
  personalImg,
  waUrl,
  activeTab,
  lastResetPassword,
  copiedField,
  isTogglingVerify,
  onBack,
  onToggleVerify,
  onOpenPasswordSheet,
  onOpenDeleteModal,
  onOpenLightbox,
  onChangeTab,
  onCopy
}: ProfileHeaderProps) {
  const roleLabel = getRoleLabel(employee.job_role);
  const shiftLabel = getShiftLabel(employee.shift);
  const workStatus = getWorkStatusMeta((employee as { work_status?: string }).work_status);

  return (
    <>
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={cn(CARD_SURFACE, 'overflow-hidden border-0')}
      >
        <div className='relative overflow-hidden bg-gradient-to-br from-[#ff7a29] via-[#e15200] to-[#b53d00] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-6 sm:pb-7'>
          <div
            className='pointer-events-none absolute inset-0 opacity-[0.1]'
            style={{
              backgroundImage:
                'radial-gradient(circle at 15% 20%, #ffffff 1px, transparent 1px), radial-gradient(circle at 85% 75%, #ffffff 1px, transparent 1px)',
              backgroundSize: '28px 28px'
            }}
          />

          <div className='relative z-10 mb-6 flex flex-wrap items-center justify-between gap-3'>
            <div className='flex items-center gap-2.5'>
              <button
                type='button'
                onClick={onBack}
                className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition-colors hover:bg-white/25'
                title='العودة للموظفين'
              >
                <ArrowRight className='size-4' />
              </button>
              <span className='text-xs font-semibold text-white/80'>الموظفون / الملف الشخصي</span>
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              {waUrl && (
                <a
                  href={waUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  title='مراسلة واتساب'
                  className='flex size-9 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition-colors hover:bg-white/25'
                >
                  <MessageCircle className='size-4' />
                </a>
              )}
              <button
                type='button'
                disabled={isTogglingVerify}
                onClick={onToggleVerify}
                title={employee.is_verified ? 'إلغاء التوثيق' : 'توثيق حساب الموظف'}
                className={cn(
                  'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors',
                  employee.is_verified
                    ? 'border-white/40 bg-white text-[#1d9bf0] hover:bg-white/90'
                    : 'border-white/25 bg-white/15 text-white hover:bg-white/25'
                )}
              >
                <BadgeCheck className='size-4' />
                <span>{employee.is_verified ? 'موثّق' : 'توثيق'}</span>
              </button>
              <button
                type='button'
                onClick={onOpenPasswordSheet}
                title='كلمة مرور التطبيق'
                className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition-colors hover:bg-white/25'
              >
                <KeyRound className='size-4' />
              </button>
              <DashboardLink
                href='/dashboard/employee-orders'
                onClick={() =>
                  setEmployeeOrdersIntent({
                    employeeId: String(employee.id),
                    search: employee.name
                  })
                }
                className='inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 text-xs font-bold text-white transition-colors hover:bg-white/25'
              >
                <Package className='size-3.5' />
                <span>سجل الطلبات</span>
              </DashboardLink>
              <DashboardLink
                href={`/dashboard/employees/${id}/edit`}
                className='inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#c94700] transition-colors hover:bg-white/90'
              >
                <Edit className='size-3.5' />
                <span>تعديل البيانات</span>
              </DashboardLink>
              <button
                type='button'
                onClick={onOpenDeleteModal}
                title='أرشفة الموظف'
                className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/15 text-white/85 transition-colors hover:bg-black/30 hover:text-white'
              >
                <Trash2 className='size-3.5' />
              </button>
            </div>
          </div>

          <div className='relative z-10 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end'>
            <div className='flex min-w-0 items-center gap-4 sm:gap-5'>
              <button
                type='button'
                onClick={() => personalImg && onOpenLightbox(personalImg, employee.name)}
                className={cn(
                  'relative flex size-20 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 ring-4 ring-white/15 sm:size-24',
                  personalImg && 'cursor-pointer transition-transform hover:scale-[1.03]'
                )}
              >
                <span className='flex size-full items-center justify-center overflow-hidden rounded-full'>
                  {personalImg ? (
                    <EmployeeDocImage
                      src={personalImg}
                      alt={employee.name}
                      className='size-full object-cover'
                    />
                  ) : (
                    <User className='size-9 text-white/85' />
                  )}
                </span>
                {isDriver && (
                  <span
                    className={cn(
                      'absolute right-1 bottom-1 size-4 rounded-full ring-[3px] ring-[#d64c00]',
                      workStatus.dot
                    )}
                    title={workStatus.label}
                  />
                )}
              </button>

              <div className='min-w-0 space-y-2'>
                <div className='flex flex-wrap items-center gap-2'>
                  <h1 className='truncate text-xl font-black tracking-tight text-white sm:text-2xl'>
                    {employee.name}
                  </h1>
                  {employee.is_verified && (
                    <span
                      title='حساب موثّق'
                      className='inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-[#1d9bf0] shadow-xs'
                    >
                      <BadgeCheck className='size-4 fill-[#1d9bf0] text-white' />
                    </span>
                  )}
                </div>

                <div className='flex flex-wrap items-center gap-2 text-xs'>
                  {isDriver && (
                    <span className='inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/15 px-2.5 py-0.5 font-bold text-white'>
                      <span className={cn('size-1.5 rounded-full', workStatus.dot)} />
                      {workStatus.label}
                    </span>
                  )}
                  <span className='inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white'>
                    {roleLabel}
                  </span>
                  {employee.branch?.name && (
                    <span className='inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white'>
                      <Building2 className='size-3 opacity-85' />
                      {employee.branch.name}
                    </span>
                  )}
                  <span className='inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white'>
                    <Clock className='size-3 opacity-85' />
                    وردية {shiftLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className='inline-flex shrink-0 items-center gap-0.5 rounded-full bg-black/15 p-1'>
              {(
                [
                  { id: 'overview', label: 'نظرة عامة' },
                  { id: 'documents', label: 'المستندات الرسمية' }
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type='button'
                    onClick={() => onChangeTab(tab.id)}
                    className={cn(
                      'relative min-h-8 cursor-pointer rounded-full px-4 py-1 text-xs font-bold transition-colors',
                      active ? 'text-[#c94700]' : 'text-white/85 hover:text-white'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId='profile-view-tab-pill'
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className='absolute inset-0 rounded-full bg-white'
                      />
                    )}
                    <span className='relative z-10'>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.section>

      {lastResetPassword && (
        <div className='flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3 text-xs'>
          <div className='flex items-center gap-2'>
            <ShieldCheck className='size-4 text-emerald-600' />
            <span className='font-bold text-emerald-800 dark:text-emerald-300'>
              كلمة المرور الجديدة للتطبيق:
            </span>
            <span className='font-mono text-sm font-black text-emerald-900 dark:text-emerald-200'>
              {lastResetPassword}
            </span>
          </div>
          <button
            type='button'
            onClick={() => onCopy(lastResetPassword, 'pwd')}
            className='cursor-pointer rounded-full bg-background px-3.5 py-1 font-bold text-emerald-700 hover:opacity-80 dark:text-emerald-300'
          >
            {copiedField === 'pwd' ? 'تم النسخ' : 'نسخ'}
          </button>
        </div>
      )}
    </>
  );
}
