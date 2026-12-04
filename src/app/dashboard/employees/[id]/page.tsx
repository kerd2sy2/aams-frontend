'use client';

import React, { use, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { employeeApi } from '@/lib/aams/services';
import { targetWebApi } from '@/lib/aams/target-api';
import { DetailSkeleton } from '@/components/aams/skeletons';
import { SaudiPlate } from '@/components/aams/saudi-plate';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { getWhatsAppURL, cn } from '@/lib/utils';
import PageContainer from '@/components/layout/page-container';
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck,
  Globe,
  IdCard,
  KeyRound,
  MessageCircle,
  Package,
  Phone,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
  X
} from 'lucide-react';

const CARD_SURFACE =
  'rounded-[22px] border border-border bg-card shadow-[0_2px_12px_-4px_rgba(20,20,22,0.06)] dark:shadow-none';

function resolveEmployeeImageUrl(rawUrl?: string, useDirectBackend = false): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;

  const backendBase = (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'https://api.kerd2sy.com'
  ).replace(/\/+$/, '');

  const uploadsMatch = trimmed.match(/(?:\/api\/v1)?(\/uploads\/[^\s?#]+)/i);
  if (uploadsMatch && uploadsMatch[1]) {
    const cleanPath = uploadsMatch[1];
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }

  if (trimmed.startsWith('uploads/')) {
    const cleanPath = `/${trimmed}`;
    return useDirectBackend ? `${backendBase}${cleanPath}` : cleanPath;
  }

  return trimmed;
}

function EmployeeDocImage({
  src,
  alt,
  className
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [useDirectBackend, setUseDirectBackend] = useState(false);
  const resolvedSrc = resolveEmployeeImageUrl(src, useDirectBackend);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy='no-referrer'
      onError={() => {
        if (!useDirectBackend) setUseDirectBackend(true);
      }}
      className={className}
    />
  );
}

function getAppVisual(appType?: string, appId?: string) {
  const raw = `${appType || ''} ${appId || ''}`.toLowerCase();
  if (raw.includes('keeta') || raw.includes('كيتا')) return { label: 'كيتا', logo: '/keeta.png' };
  if (raw.includes('ninja') || raw.includes('نينجا')) return { label: 'نينجا', logo: '/ninja.png' };
  if (raw.includes('hunger') || raw.includes('هنجر') || raw.includes('هنقر')) {
    return { label: 'هنقرستيشن', logo: '/hungerstation.png' };
  }
  if (raw.includes('toyou') || raw.includes('toyo') || raw.includes('تو يو')) {
    return { label: 'تو يو', logo: '/toyou.png' };
  }
  if (raw.includes('jahez') || raw.includes('جاهز')) return { label: 'جاهز', logo: '' };
  if (raw.includes('mrsool') || raw.includes('مرسول')) return { label: 'مرسول', logo: '' };
  if (raw.includes('shgardi') || raw.includes('شقردي')) return { label: 'شقردي', logo: '' };
  return { label: appType?.trim() || '—', logo: '' };
}

function getWorkStatusMeta(wsRaw?: string) {
  const ws = String(wsRaw || 'ACTIVE').toUpperCase();
  if (ws === 'SICK_LEAVE') {
    return {
      label: 'مريض / حادث',
      dot: 'bg-amber-400',
      pill: 'bg-amber-400/15 text-amber-200 border-amber-400/25'
    };
  }
  if (ws === 'DOC_ISSUE') {
    return {
      label: 'مشكلة رخصة / إقامة',
      dot: 'bg-rose-400',
      pill: 'bg-rose-400/15 text-rose-200 border-rose-400/25'
    };
  }
  if (ws === 'ABSCONDED_RESIGNED') {
    return {
      label: 'هروب / استقالة',
      dot: 'bg-zinc-400',
      pill: 'bg-white/10 text-zinc-300 border-white/15'
    };
  }
  return {
    label: 'نشط في الميدان',
    dot: 'bg-emerald-400',
    pill: 'bg-emerald-400/15 text-emerald-200 border-emerald-400/25'
  };
}

function getExpiryMeta(dateStr?: string | null) {
  if (!dateStr) {
    return {
      label: 'غير محدد',
      badgeCls: 'bg-muted text-muted-foreground'
    };
  }
  const parsed = new Date(dateStr.slice(0, 10));
  if (Number.isNaN(parsed.getTime())) {
    return {
      label: 'غير محدد',
      badgeCls: 'bg-muted text-muted-foreground'
    };
  }
  const days = Math.ceil((parsed.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days < 0) {
    return {
      label: `منتهية (${Math.abs(days)} يوم)`,
      badgeCls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
    };
  }
  if (days <= 30) {
    return {
      label: `متبقي ${days} يوم`,
      badgeCls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
    };
  }
  return {
    label: 'سارية',
    badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
  };
}

export default function EmployeeDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'overview' | 'documents'>('overview');
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [passwordSheetOpen, setPasswordSheetOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [lastResetPassword, setLastResetPassword] = useState<string | null>(null);

  const {
    data: employee,
    isLoading,
    isError,
    error,
    refetch
  } = useOfflineQuery({
    queryKey: ['employee', id],
    queryFn: () => employeeApi.getById(id),
    cacheKey: `employee_${id}`
  });

  const isDriver = !employee?.job_role || employee.job_role === 'DRIVER';

  const { data: identifiersList = [] } = useQuery({
    queryKey: ['identifiers-performance'],
    queryFn: () => targetWebApi.listIdentifiers(),
    enabled: Boolean(employee && isDriver && employee.application_id),
    staleTime: 60_000
  });

  const matchedIdentifier = useMemo(() => {
    const cleanCode = String(employee?.application_id || '').trim();
    if (!cleanCode || !Array.isArray(identifiersList) || identifiersList.length === 0) return null;
    const rawType = String(employee?.application_type || '').toUpperCase();
    const normCat = (s?: string) => {
      const u = String(s || '').toUpperCase();
      if (u.includes('KEETA') || u.includes('كيتا')) return 'KEETA';
      if (u.includes('HUNGER') || u.includes('هنجر') || u.includes('هنقر')) return 'HUNGER';
      if (u.includes('TOYOU') || u.includes('TOYO')) return 'TOYOU';
      if (u.includes('NINJA') || u.includes('نينجا')) return 'NINJA';
      return '';
    };
    const empCat = normCat(rawType);
    const codeEq = (it: (typeof identifiersList)[number]) =>
      String(it.code || it.ninja_id || '').trim() === cleanCode;
    if (empCat) {
      const exact = identifiersList.find((it) => codeEq(it) && normCat(it.app_name) === empCat);
      if (exact) return exact;
    }
    return identifiersList.find(codeEq) || null;
  }, [employee?.application_id, employee?.application_type, identifiersList]);

  const resetPasswordMutation = useMutation({
    mutationFn: (newPass: string) => employeeApi.resetPassword(id, newPass),
    onSuccess: () => {
      toast.success('تم تحديث كلمة مرور الموظف بنجاح');
      setLastResetPassword(newPassword || employee?.national_id || null);
      setPasswordSheetOpen(false);
      setNewPassword('');
    },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { error?: string } } };
      toast.error(e?.response?.data?.error || 'فشل في تحديث كلمة المرور');
    }
  });

  const toggleVerifyMutation = useMutation({
    mutationFn: (nextVerified: boolean) =>
      employeeApi.update(id, { is_verified: nextVerified }),
    onSuccess: (_data, nextVerified) => {
      clearOfflineMemoryCache();
      queryClient.invalidateQueries({ queryKey: ['employee', id] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      toast.success(nextVerified ? 'تم توثيق حساب الموظف بنجاح' : 'تم إلغاء توثيق حساب الموظف');
    },
    onError: () => toast.error('فشل في تحديث حالة التوثيق')
  });

  const deleteMutation = useMutation({
    mutationFn: () => employeeApi.delete(id),
    onSuccess: () => {
      clearOfflineMemoryCache();
      toast.success('تم أرشفة الموظف مع الاحتفاظ بجميع طلباته وسجلاته');
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      router.push('/dashboard/employees');
    },
    onError: () => toast.error('حدث خطأ أثناء أرشفة الموظف')
  });

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success('تم النسخ');
    setTimeout(() => setCopiedField(null), 1800);
  };

  if (isLoading) {
    return (
      <PageContainer>
        <DetailSkeleton />
      </PageContainer>
    );
  }

  if (isError || !employee || !employee.id) {
    const e = error as { response?: { data?: { error?: string } }; message?: string } | null;
    const errorMsg = e?.response?.data?.error || e?.message || 'الموظف غير موجود أو متعذر التحميل';
    return (
      <PageContainer>
        <div className='space-y-4 p-8 text-center' dir='rtl'>
          <p className='text-base font-bold text-destructive'>{errorMsg}</p>
          <div className='flex items-center justify-center gap-2'>
            <Button variant='outline' onClick={() => refetch()}>
              إعادة المحاولة
            </Button>
            <Button onClick={() => router.push('/dashboard/employees')}>
              العودة لقائمة الموظفين
            </Button>
          </div>
        </div>
      </PageContainer>
    );
  }

  const personalImg = employee.personal_image || '';
  const nationalImg = employee.national_id_image || '';
  const licenseImg = employee.driving_license_image || '';

  const empPhone = employee.phone || employee.employee_number || '';
  const waUrl = empPhone ? getWhatsAppURL(empPhone) : null;

  const roleLabel =
    employee.job_role === 'SUPERVISOR'
      ? 'مشرف وردية'
      : employee.job_role === 'MECHANIC'
        ? 'ميكانيكي'
        : employee.job_role === 'ACCOUNTANT'
          ? 'حسابات'
          : employee.job_role === 'OWNER' || employee.job_role === 'MANAGEMENT'
            ? 'إدارة'
            : employee.job_role === 'CLEANER' || employee.job_role === 'WORKER'
              ? 'كلينر'
              : 'مندوب توصيل';

  const shiftLabel =
    employee.shift === 'evening' ? 'مسائي' : employee.shift === 'night' ? 'ليلي' : 'صباحي';

  const appVis = getAppVisual(employee.application_type, employee.application_id);
  const workStatus = getWorkStatusMeta((employee as { work_status?: string }).work_status);
  const iqamaMeta = getExpiryMeta(employee.iqama_expiration_date);
  const licenseMeta = getExpiryMeta(employee.license_expiration_date);

  const docs = [
    {
      key: 'nid',
      label: 'الهوية الوطنية / الإقامة',
      src: nationalImg,
      expiry: employee.iqama_expiration_date?.slice(0, 10) || '',
      meta: iqamaMeta
    },
    ...(isDriver
      ? [
          {
            key: 'license',
            label: 'رخصة القيادة',
            src: licenseImg,
            expiry: employee.license_expiration_date?.slice(0, 10) || '',
            meta: licenseMeta
          }
        ]
      : [])
  ];

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-4 pb-10' dir='rtl'>
        {/* Executive Brand Orange Gradient Profile Header Card */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={cn(CARD_SURFACE, 'overflow-hidden border-0')}
        >
          <div className='relative overflow-hidden bg-gradient-to-br from-[#ff7a29] via-[#e15200] to-[#b53d00] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-6 sm:pb-7'>
            {/* Subtle architectural dot pattern */}
            <div
              className='pointer-events-none absolute inset-0 opacity-[0.1]'
              style={{
                backgroundImage:
                  'radial-gradient(circle at 15% 20%, #ffffff 1px, transparent 1px), radial-gradient(circle at 85% 75%, #ffffff 1px, transparent 1px)',
                backgroundSize: '28px 28px'
              }}
            />

            {/* Top Action Row */}
            <div className='relative z-10 mb-6 flex flex-wrap items-center justify-between gap-3'>
              <div className='flex items-center gap-2.5'>
                <button
                  type='button'
                  onClick={() => router.push('/dashboard/employees')}
                  className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition-colors hover:bg-white/25'
                  title='العودة للموظفين'
                >
                  <ArrowRight className='size-4' />
                </button>
                <span className='text-xs font-semibold text-white/80'>
                  الموظفون / الملف الشخصي
                </span>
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
                  disabled={toggleVerifyMutation.isPending}
                  onClick={() => toggleVerifyMutation.mutate(!Boolean(employee.is_verified))}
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
                  onClick={() => setPasswordSheetOpen(true)}
                  title='كلمة مرور التطبيق'
                  className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition-colors hover:bg-white/25'
                >
                  <KeyRound className='size-4' />
                </button>
                <Link
                  href={`/dashboard/employee-orders?employeeId=${employee.id}`}
                  className='inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 text-xs font-bold text-white transition-colors hover:bg-white/25'
                >
                  <Package className='size-3.5' />
                  <span>سجل الطلبات</span>
                </Link>
                <Link
                  href={`/dashboard/employees/${id}/edit`}
                  className='inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#c94700] transition-colors hover:bg-white/90'
                >
                  <Edit className='size-3.5' />
                  <span>تعديل البيانات</span>
                </Link>
                <button
                  type='button'
                  onClick={() => setDeleteModalOpen(true)}
                  title='أرشفة الموظف'
                  className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/15 text-white/85 transition-colors hover:bg-black/30 hover:text-white'
                >
                  <Trash2 className='size-3.5' />
                </button>
              </div>
            </div>

            {/* Identity Row */}
            <div className='relative z-10 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end'>
              <div className='flex min-w-0 items-center gap-4 sm:gap-5'>
                <button
                  type='button'
                  onClick={() =>
                    personalImg && setLightbox({ src: personalImg, alt: employee.name })
                  }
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

              {/* Sliding Pill Tab Switcher */}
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
                      onClick={() => setActiveTab(tab.id)}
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
              onClick={() => copyToClipboard(lastResetPassword, 'pwd')}
              className='cursor-pointer rounded-full bg-background px-3.5 py-1 font-bold text-emerald-700 hover:opacity-80 dark:text-emerald-300'
            >
              {copiedField === 'pwd' ? 'تم النسخ' : 'نسخ'}
            </button>
          </div>
        )}

        {/* TAB 1: Clean Personal & Work Profile Card */}
        {activeTab === 'overview' && (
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
              <h2 className='text-[15px] font-extrabold text-foreground'>
                البيانات الشخصية والتشغيلية
              </h2>
            </div>

            <div className='grid grid-cols-1 gap-x-8 divide-y divide-border/50 sm:grid-cols-2 lg:grid-cols-3 lg:divide-y-0'>
              {/* National ID */}
              <button
                type='button'
                onClick={() => employee.national_id && copyToClipboard(employee.national_id, 'nid')}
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

              {/* Phone */}
              <button
                type='button'
                onClick={() => empPhone && copyToClipboard(empPhone, 'phone')}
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

              {/* App & Identifier (Shows Identifier Image & Name instead of raw ID number) */}
              {isDriver && (
                <button
                  type='button'
                  title={employee.application_id ? `نسخ رقم المعرّف: ${employee.application_id}` : undefined}
                  onClick={() =>
                    employee.application_id && copyToClipboard(employee.application_id, 'appid')
                  }
                  className='flex cursor-pointer items-center justify-between gap-2 border-b border-border/50 py-4 text-right transition-colors hover:opacity-80'
                >
                  <div className='flex min-w-0 items-center gap-3'>
                    {matchedIdentifier?.avatar ? (
                      <div className='relative size-10 shrink-0'>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={matchedIdentifier.avatar}
                          alt={matchedIdentifier.name_ar || matchedIdentifier.name || appVis.label}
                          referrerPolicy='no-referrer'
                          className='size-full rounded-full border border-border/70 object-cover'
                        />
                        {appVis.logo && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={appVis.logo}
                            alt={appVis.label}
                            className='absolute -right-0.5 -bottom-0.5 size-4 rounded-full border border-background bg-white object-cover shadow-xs'
                          />
                        )}
                      </div>
                    ) : appVis.logo ? (
                      <div className='flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/60 bg-white'>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={appVis.logo}
                          alt={appVis.label}
                          className='size-full object-cover'
                        />
                      </div>
                    ) : (
                      <div className='flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                        <Smartphone className='size-4' strokeWidth={2} />
                      </div>
                    )}
                    <div className='min-w-0'>
                      <span className='block text-[11px] font-medium text-muted-foreground'>
                        المعرّف
                      </span>
                      <span className='block truncate text-sm font-extrabold text-foreground'>
                        {matchedIdentifier?.name_ar ||
                          matchedIdentifier?.name ||
                          employee.application_id ||
                          '—'}
                      </span>
                    </div>
                  </div>
                  {copiedField === 'appid' ? (
                    <Check className='size-4 shrink-0 text-emerald-600' />
                  ) : (
                    <Copy className='size-3.5 shrink-0 text-muted-foreground/45' />
                  )}
                </button>
              )}

              {/* Vehicle */}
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

              {/* Key Number */}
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

              {/* Nationality */}
              <div className='flex items-center gap-3 border-b border-border/50 py-4'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#212121] dark:bg-amber-500/20 dark:text-[#f5f5f5]'>
                  <Globe className='size-4' strokeWidth={2} />
                </div>
                <div className='min-w-0'>
                  <span className='block text-[11px] font-medium text-muted-foreground'>
                    الجنسية
                  </span>
                  <span className='block truncate text-sm font-extrabold text-foreground'>
                    {employee.nationality || '—'}
                  </span>
                </div>
              </div>

              {/* Date of Birth */}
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

              {/* Iqama Expiry */}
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

              {/* License Expiry */}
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
        )}

        {/* TAB 2: Full Documents Gallery */}
        {activeTab === 'documents' && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={cn(CARD_SURFACE, 'p-5')}
          >
            <div className='mb-4 flex items-center justify-between gap-3'>
              <div className='flex items-center gap-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                  <FileCheck className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>المستندات الرسمية</h2>
              </div>
              <span className='text-xs font-medium text-muted-foreground'>
                اضغط على أي مستند للتكبير بملء الشاشة
              </span>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              {docs.map((doc) => (
                <div
                  key={doc.key}
                  className='flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-muted/30'
                >
                  {doc.src ? (
                    <button
                      type='button'
                      onClick={() => setLightbox({ src: doc.src, alt: doc.label })}
                      className='group relative flex h-64 w-full cursor-pointer items-center justify-center overflow-hidden bg-background'
                    >
                      <EmployeeDocImage
                        src={doc.src}
                        alt={doc.label}
                        className='size-full object-contain p-3 transition-transform duration-200 group-hover:scale-105'
                      />
                      <div className='absolute inset-0 flex items-center justify-center gap-1.5 bg-black/45 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100'>
                        <ExternalLink className='size-4' />
                        <span>تكبير الصورة</span>
                      </div>
                    </button>
                  ) : (
                    <div className='flex h-64 flex-col items-center justify-center gap-2 bg-background/60 text-xs text-muted-foreground'>
                      <FileCheck className='size-8 opacity-30' />
                      <span>لم يتم رفع الصورة</span>
                    </div>
                  )}

                  <div className='flex items-center justify-between gap-2 border-t border-border/60 px-4 py-3.5'>
                    <div>
                      <p className='text-sm font-extrabold text-foreground'>{doc.label}</p>
                      <p className='mt-0.5 font-mono text-xs text-muted-foreground'>
                        {doc.expiry ? `تاريخ الانتهاء: ${doc.expiry}` : 'تاريخ الانتهاء غير محدد'}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1 text-xs font-bold',
                        doc.meta.badgeCls
                      )}
                    >
                      {doc.meta.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.section>
        )}
      </div>

      {/* Left-Sliding Sheet for Password Reset */}
      <Sheet open={passwordSheetOpen} onOpenChange={setPasswordSheetOpen}>
        <SheetContent
          side='left'
          showCloseButton={false}
          className='flex w-full flex-col sm:max-w-md'
          dir='rtl'
        >
          <SheetHeader className='border-b border-border/60 pb-4 text-right'>
            <SheetTitle>تعيين كلمة مرور جديدة</SheetTitle>
            <SheetDescription>
              للموظف {employee.name} (اتركه فارغاً لإعادتها إلى رقم الهوية)
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 py-5'>
            <div className='space-y-2'>
              <Label htmlFor='reset-pass' className='text-xs font-bold text-muted-foreground'>
                كلمة المرور الجديدة
              </Label>
              <div className='relative'>
                <Input
                  id='reset-pass'
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={employee.national_id || 'أدخل كلمة المرور الجديدة'}
                  className='h-11 rounded-xl pe-10 text-base md:text-sm'
                />
                <button
                  type='button'
                  onClick={() => setShowPassword((v) => !v)}
                  className='absolute end-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground'
                >
                  {showPassword ? <EyeOff className='size-4' /> : <Eye className='size-4' />}
                </button>
              </div>
            </div>
          </div>

          <SheetFooter className='flex-row gap-2 border-t border-border/60 pt-4'>
            <Button
              type='button'
              variant='outline'
              className='min-h-11 flex-1'
              onClick={() => setPasswordSheetOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              type='button'
              variant='brand'
              className='min-h-11 flex-1 font-bold'
              disabled={resetPasswordMutation.isPending}
              onClick={() => resetPasswordMutation.mutate(newPassword.trim())}
            >
              {resetPasswordMutation.isPending ? 'جاري التحديث...' : 'حفظ كلمة المرور'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Archive Confirmation Dialog */}
      <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <AlertDialogContent dir='rtl'>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد أرشفة الموظف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من أرشفة <strong className='text-foreground'>{employee.name}</strong>؟
              ستبقى جميع طلباته ومخالفاته وسجلاته محفوظة ويمكن استرجاعه في أي وقت من صفحة الأرشيف.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className='gap-2'>
            <AlertDialogCancel disabled={deleteMutation.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                deleteMutation.mutate();
              }}
              className='bg-rose-600 text-white hover:bg-rose-700'
            >
              {deleteMutation.isPending ? 'جاري الأرشفة...' : 'نعم، أرشف الموظف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Document Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs'
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className='relative max-h-[90vh] max-w-4xl overflow-hidden rounded-[22px] bg-card p-3'
          >
            <div className='mb-2 flex items-center justify-between gap-4 px-1'>
              <span className='text-sm font-bold text-foreground'>{lightbox.alt}</span>
              <button
                type='button'
                onClick={() => setLightbox(null)}
                className='flex size-8 cursor-pointer items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80'
              >
                <X className='size-4' />
              </button>
            </div>
            <EmployeeDocImage
              src={lightbox.src}
              alt={lightbox.alt}
              className='max-h-[78vh] w-auto rounded-xl object-contain'
            />
          </div>
        </div>
      )}
    </PageContainer>
  );
}
