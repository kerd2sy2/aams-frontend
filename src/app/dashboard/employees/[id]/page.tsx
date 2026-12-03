'use client';

import React, { use, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { employeeApi, reportApi } from '@/lib/aams/services';
import { getTodayRiyadh } from '@/lib/aams/riyadh-time';
import { DetailSkeleton } from '@/components/aams/skeletons';
import { CorbelCount } from '@/components/ui/corbel-sales-dashboard';
import type { WorkSessionDetail } from '@/types/aams';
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
  Bike,
  Building2,
  Calendar,
  CalendarCheck,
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
  Route,
  ShieldCheck,
  Smartphone,
  Trash2,
  TrendingUp,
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
      daysText: 'لم يتم إدخال تاريخ الانتهاء',
      pct: 0,
      barCls: 'bg-muted-foreground/30',
      badgeCls: 'bg-muted text-muted-foreground'
    };
  }
  const parsed = new Date(dateStr.slice(0, 10));
  if (Number.isNaN(parsed.getTime())) {
    return {
      label: 'غير محدد',
      daysText: 'تاريخ غير صالح',
      pct: 0,
      barCls: 'bg-muted-foreground/30',
      badgeCls: 'bg-muted text-muted-foreground'
    };
  }
  const days = Math.ceil((parsed.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days < 0) {
    return {
      label: 'منتهية',
      daysText: `منتهية منذ ${Math.abs(days)} يوم`,
      pct: 100,
      barCls: 'bg-rose-500',
      badgeCls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
    };
  }
  if (days <= 30) {
    return {
      label: 'قرب الانتهاء',
      daysText: `متبقي ${days} يوم فقط`,
      pct: Math.max(12, Math.round((days / 365) * 100)),
      barCls: 'bg-amber-500',
      badgeCls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
    };
  }
  return {
    label: 'سارية',
    daysText: `متبقي ${days} يوم`,
    pct: Math.min(100, Math.max(25, Math.round((days / 365) * 100))),
    barCls: 'bg-emerald-500',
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

  // Fetch current month performance for this employee
  const monthBounds = useMemo(() => {
    const today = getTodayRiyadh();
    const [y, m] = today.split('-');
    const days = new Date(Number(y), Number(m), 0).getDate();
    return {
      start: `${y}-${m}-01`,
      end: `${y}-${m}-${String(days).padStart(2, '0')}`
    };
  }, []);

  const { data: monthReportsRes } = useQuery({
    queryKey: ['employee-month-profile-stats', id, monthBounds.start, monthBounds.end],
    queryFn: () =>
      reportApi.getReports({
        employee_id: id,
        start_date: monthBounds.start,
        end_date: monthBounds.end,
        limit: 100
      }),
    enabled: Boolean(employee?.id && isDriver),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false
  });

  const monthStats = useMemo(() => {
    const sessions: WorkSessionDetail[] = Array.isArray(monthReportsRes?.data)
      ? monthReportsRes.data
      : [];
    const byDate = new Map<string, { date: string; orders: number; distance: number }>();
    let totalOrders = 0;
    let totalDistance = 0;

    sessions.forEach((s) => {
      const orders = Number(s.orders_count || 0);
      const dist = Number(s.distance || 0);
      totalOrders += orders;
      totalDistance += dist;
      const dKey = String(s.start_time || '').slice(0, 10);
      if (dKey) {
        const prev = byDate.get(dKey) || { date: dKey, orders: 0, distance: 0 };
        prev.orders += orders;
        prev.distance += dist;
        byDate.set(dKey, prev);
      }
    });

    const recentDays = Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);
    const maxDayOrders = Math.max(1, ...recentDays.map((d) => d.orders));
    const workDays = byDate.size;
    const avgOrders = workDays > 0 ? Math.round(totalOrders / workDays) : 0;

    return {
      totalOrders,
      totalDistance: Math.round(totalDistance),
      workDays,
      avgOrders,
      recentDays,
      maxDayOrders
    };
  }, [monthReportsRes]);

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
        {/* Executive Obsidian-Header Profile Card */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={cn(CARD_SURFACE, 'overflow-hidden')}
        >
          {/* Obsidian Top Banner */}
          <div className='relative overflow-hidden bg-[#161618] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-6 sm:pb-7'>
            {/* Subtle architectural texture (no neon glow) */}
            <div
              className='pointer-events-none absolute inset-0 opacity-[0.07]'
              style={{
                backgroundImage:
                  'radial-gradient(circle at 15% 20%, #ffffff 1px, transparent 1px), radial-gradient(circle at 85% 75%, #ff8d4c 1px, transparent 1px)',
                backgroundSize: '28px 28px'
              }}
            />

            {/* Top Action Row */}
            <div className='relative z-10 mb-6 flex flex-wrap items-center justify-between gap-3'>
              <div className='flex items-center gap-2.5'>
                <button
                  type='button'
                  onClick={() => router.push('/dashboard/employees')}
                  className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20'
                  title='العودة للموظفين'
                >
                  <ArrowRight className='size-4' />
                </button>
                <span className='text-xs font-semibold text-white/60'>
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
                    className='flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20'
                  >
                    <MessageCircle className='size-4' />
                  </a>
                )}
                <button
                  type='button'
                  onClick={() => setPasswordSheetOpen(true)}
                  title='كلمة مرور التطبيق'
                  className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20'
                >
                  <KeyRound className='size-4' />
                </button>
                <Link
                  href={`/dashboard/employee-orders?employeeId=${employee.id}`}
                  className='inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 text-xs font-bold text-white transition-colors hover:bg-white/20'
                >
                  <Package className='size-3.5' />
                  <span>سجل الطلبات</span>
                </Link>
                <Link
                  href={`/dashboard/employees/${id}/edit`}
                  className='inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#161618] transition-colors hover:bg-white/90'
                >
                  <Edit className='size-3.5' />
                  <span>تعديل البيانات</span>
                </Link>
                <button
                  type='button'
                  onClick={() => setDeleteModalOpen(true)}
                  title='أرشفة الموظف'
                  className='flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/70 transition-colors hover:border-rose-400/40 hover:bg-rose-500/20 hover:text-rose-200'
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
                    'relative flex size-20 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 ring-4 ring-white/10 sm:size-24',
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
                      <User className='size-9 text-white/70' />
                    )}
                  </span>
                  {isDriver && (
                    <span
                      className={cn(
                        'absolute right-1 bottom-1 size-4 rounded-full ring-[3px] ring-[#161618]',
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
                    {employee.key_number && (
                      <span className='inline-flex items-center rounded-full bg-[#e15200] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white'>
                        #{employee.key_number}
                      </span>
                    )}
                  </div>

                  <div className='flex flex-wrap items-center gap-2 text-xs'>
                    {isDriver && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-bold',
                          workStatus.pill
                        )}
                      >
                        <span className={cn('size-1.5 rounded-full', workStatus.dot)} />
                        {workStatus.label}
                      </span>
                    )}
                    <span className='inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-white/85'>
                      {roleLabel}
                    </span>
                    {employee.branch?.name && (
                      <span className='inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-white/85'>
                        <Building2 className='size-3 opacity-75' />
                        {employee.branch.name}
                      </span>
                    )}
                    <span className='inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-white/85'>
                      <Clock className='size-3 opacity-75' />
                      وردية {shiftLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Sliding Pill Tab Switcher (exact /dashboard style on dark surface) */}
              <div className='inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/10 p-1'>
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
                        active ? 'text-[#161618]' : 'text-white/75 hover:text-white'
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

          {/* Live Performance KPI Strip (Drivers) */}
          {isDriver && (
            <div className='grid grid-cols-2 divide-y divide-border/60 bg-card lg:grid-cols-4 lg:divide-x lg:divide-y-0 lg:divide-x-reverse'>
              <div className='flex items-center gap-3.5 px-5 py-4 sm:px-6'>
                <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                  <Package className='size-4' strokeWidth={2.2} />
                </div>
                <div className='min-w-0'>
                  <span className='block text-[11px] font-semibold text-muted-foreground'>
                    طلبات الشهر الحالي
                  </span>
                  <div className='flex items-baseline gap-1'>
                    <span className='font-mono text-xl font-black tabular-nums text-foreground'>
                      <CorbelCount value={monthStats.totalOrders} duration={0.55} />
                    </span>
                    <span className='text-[11px] font-semibold text-muted-foreground'>طلب</span>
                  </div>
                </div>
              </div>

              <div className='flex items-center gap-3.5 px-5 py-4 sm:px-6'>
                <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                  <Route className='size-4' strokeWidth={2.2} />
                </div>
                <div className='min-w-0'>
                  <span className='block text-[11px] font-semibold text-muted-foreground'>
                    المسافة هذا الشهر
                  </span>
                  <div className='flex items-baseline gap-1'>
                    <span className='font-mono text-xl font-black tabular-nums text-foreground'>
                      <CorbelCount value={monthStats.totalDistance} duration={0.55} />
                    </span>
                    <span className='text-[11px] font-semibold text-muted-foreground'>كم</span>
                  </div>
                </div>
              </div>

              <div className='flex items-center gap-3.5 px-5 py-4 sm:px-6'>
                <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
                  <CalendarCheck className='size-4' strokeWidth={2.2} />
                </div>
                <div className='min-w-0'>
                  <span className='block text-[11px] font-semibold text-muted-foreground'>
                    أيام العمل
                  </span>
                  <div className='flex items-baseline gap-1'>
                    <span className='font-mono text-xl font-black tabular-nums text-foreground'>
                      <CorbelCount value={monthStats.workDays} duration={0.55} />
                    </span>
                    <span className='text-[11px] font-semibold text-muted-foreground'>يوم</span>
                  </div>
                </div>
              </div>

              <div className='flex items-center gap-3.5 px-5 py-4 sm:px-6'>
                <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                  <TrendingUp className='size-4' strokeWidth={2.2} />
                </div>
                <div className='min-w-0'>
                  <span className='block text-[11px] font-semibold text-muted-foreground'>
                    المتوسط اليومي
                  </span>
                  <div className='flex items-baseline gap-1'>
                    <span className='font-mono text-xl font-black tabular-nums text-foreground'>
                      <CorbelCount value={monthStats.avgOrders} duration={0.55} />
                    </span>
                    <span className='text-[11px] font-semibold text-muted-foreground'>
                      طلب / يوم
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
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

        {/* TAB 1: Overview Bento Workspace */}
        {activeTab === 'overview' && (
          <div className='grid grid-cols-1 items-start gap-4 lg:grid-cols-12'>
            {/* Main Column (7 cols) */}
            <div className='flex flex-col gap-4 lg:col-span-7'>
              {/* Identity & Work Details Card */}
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
                className={cn(CARD_SURFACE, 'p-5')}
              >
                <div className='mb-4 flex items-center gap-2.5'>
                  <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                    <IdCard className='size-4' strokeWidth={2.2} />
                  </div>
                  <h2 className='text-[15px] font-extrabold text-foreground'>
                    بيانات الهوية والتشغيل
                  </h2>
                </div>

                <div className='grid grid-cols-1 gap-x-6 divide-y divide-border/50 sm:grid-cols-2 sm:divide-y-0'>
                  {/* National ID */}
                  <button
                    type='button'
                    onClick={() =>
                      employee.national_id && copyToClipboard(employee.national_id, 'nid')
                    }
                    className='flex cursor-pointer items-center justify-between gap-2 border-b border-border/50 py-3.5 text-right transition-colors hover:opacity-80'
                  >
                    <div className='flex min-w-0 items-center gap-2.5'>
                      <IdCard className='size-4 shrink-0 text-muted-foreground/70' />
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
                    className='flex cursor-pointer items-center justify-between gap-2 border-b border-border/50 py-3.5 text-right transition-colors hover:opacity-80'
                  >
                    <div className='flex min-w-0 items-center gap-2.5'>
                      <Phone className='size-4 shrink-0 text-muted-foreground/70' />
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

                  {/* App & Identifier */}
                  {isDriver && (
                    <button
                      type='button'
                      onClick={() =>
                        employee.application_id && copyToClipboard(employee.application_id, 'appid')
                      }
                      className='flex cursor-pointer items-center justify-between gap-2 border-b border-border/50 py-3.5 text-right transition-colors hover:opacity-80'
                    >
                      <div className='flex min-w-0 items-center gap-2.5'>
                        {appVis.logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={appVis.logo}
                            alt={appVis.label}
                            className='size-6 shrink-0 rounded-lg border border-border/60 bg-white object-contain p-0.5'
                          />
                        ) : (
                          <Smartphone className='size-4 shrink-0 text-muted-foreground/70' />
                        )}
                        <div className='min-w-0'>
                          <span className='block text-[11px] font-medium text-muted-foreground'>
                            التطبيق والمعرّف
                          </span>
                          <span className='block truncate text-sm font-extrabold text-foreground'>
                            {appVis.label}
                            {employee.application_id ? (
                              <span className='ms-1.5 font-mono text-xs text-muted-foreground'>
                                ({employee.application_id})
                              </span>
                            ) : null}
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
                    <div className='flex items-center gap-2.5 border-b border-border/50 py-3.5'>
                      <Bike className='size-4 shrink-0 text-muted-foreground/70' />
                      <div className='min-w-0'>
                        <span className='block text-[11px] font-medium text-muted-foreground'>
                          المركبة المسندة
                        </span>
                        <span className='block truncate font-mono text-sm font-extrabold text-foreground'>
                          {employee.motorcycle_number || 'بدون مركبة'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Nationality */}
                  <div className='flex items-center gap-2.5 py-3.5'>
                    <Globe className='size-4 shrink-0 text-muted-foreground/70' />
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
                  <div className='flex items-center gap-2.5 py-3.5'>
                    <Calendar className='size-4 shrink-0 text-muted-foreground/70' />
                    <div className='min-w-0'>
                      <span className='block text-[11px] font-medium text-muted-foreground'>
                        تاريخ الميلاد
                      </span>
                      <span className='block truncate font-mono text-sm font-extrabold text-foreground'>
                        {employee.date_of_birth?.slice(0, 10) || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.section>

              {/* Recent 7-Day Activity Spark Bars (Drivers) */}
              {isDriver && monthStats.recentDays.length > 0 && (
                <motion.section
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(CARD_SURFACE, 'p-5')}
                >
                  <div className='mb-4 flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-2.5'>
                      <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                        <TrendingUp className='size-4' strokeWidth={2.2} />
                      </div>
                      <h2 className='text-[15px] font-extrabold text-foreground'>
                        آخر أيام العمل هذا الشهر
                      </h2>
                    </div>
                    <Link
                      href={`/dashboard/employee-orders?employeeId=${employee.id}`}
                      className='text-xs font-bold text-[#e15200] hover:underline dark:text-[#ff8d4c]'
                    >
                      عرض الكل
                    </Link>
                  </div>

                  <div className='grid grid-cols-7 items-end gap-2 pt-2'>
                    {monthStats.recentDays.map((day) => {
                      const heightPct = Math.max(
                        18,
                        Math.round((day.orders / monthStats.maxDayOrders) * 100)
                      );
                      return (
                        <div key={day.date} className='flex flex-col items-center gap-1.5'>
                          <span className='font-mono text-[11px] font-extrabold tabular-nums text-foreground'>
                            {day.orders}
                          </span>
                          <div className='flex h-20 w-full items-end justify-center rounded-xl bg-muted/50 p-1'>
                            <div
                              className='w-full rounded-lg bg-[#212121] transition-all dark:bg-[#f5f5f5]'
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className='font-mono text-[10px] font-semibold text-muted-foreground'>
                            {day.date.slice(5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </motion.section>
              )}
            </div>

            {/* Side Column (5 cols): Document Validity Progress + App Security */}
            <div className='flex flex-col gap-4 lg:col-span-5'>
              {/* Validity & Quick Preview Card */}
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className={cn(CARD_SURFACE, 'p-5')}
              >
                <div className='mb-4 flex items-center justify-between gap-2'>
                  <div className='flex items-center gap-2.5'>
                    <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                      <FileCheck className='size-4' strokeWidth={2.2} />
                    </div>
                    <h2 className='text-[15px] font-extrabold text-foreground'>
                      المستندات والصلاحية
                    </h2>
                  </div>
                  <button
                    type='button'
                    onClick={() => setActiveTab('documents')}
                    className='cursor-pointer text-xs font-bold text-muted-foreground hover:text-foreground'
                  >
                    عرض الصور
                  </button>
                </div>

                <div className='space-y-3'>
                  {docs.map((doc) => (
                    <div
                      key={doc.key}
                      className='rounded-2xl border border-border/80 bg-muted/30 p-3.5'
                    >
                      <div className='flex items-center justify-between gap-3'>
                        <div className='flex min-w-0 items-center gap-3'>
                          <button
                            type='button'
                            onClick={() =>
                              doc.src && setLightbox({ src: doc.src, alt: doc.label })
                            }
                            className={cn(
                              'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-background',
                              doc.src && 'cursor-pointer hover:opacity-85'
                            )}
                          >
                            {doc.src ? (
                              <EmployeeDocImage
                                src={doc.src}
                                alt={doc.label}
                                className='size-full object-cover'
                              />
                            ) : (
                              <FileCheck className='size-4 text-muted-foreground/45' />
                            )}
                          </button>
                          <div className='min-w-0'>
                            <p className='truncate text-xs font-extrabold text-foreground'>
                              {doc.label}
                            </p>
                            <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                              {doc.expiry || 'غير محدد'}
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                            doc.meta.badgeCls
                          )}
                        >
                          {doc.meta.label}
                        </span>
                      </div>

                      <div className='mt-3 space-y-1'>
                        <div className='h-1.5 w-full overflow-hidden rounded-full bg-background'>
                          <div
                            className={cn('h-full rounded-full transition-all', doc.meta.barCls)}
                            style={{ width: `${doc.meta.pct}%` }}
                          />
                        </div>
                        <p className='text-[11px] font-medium text-muted-foreground'>
                          {doc.meta.daysText}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.section>

              {/* App Access & Password Card */}
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className={cn(CARD_SURFACE, 'p-5')}
              >
                <div className='mb-3 flex items-center gap-2.5'>
                  <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
                    <KeyRound className='size-4' strokeWidth={2.2} />
                  </div>
                  <h2 className='text-[15px] font-extrabold text-foreground'>
                    الدخول وكلمة المرور
                  </h2>
                </div>
                <p className='mb-4 text-xs leading-relaxed text-muted-foreground'>
                  يُسجّل الموظف دخوله في التطبيق برقم الهوية أو الجوال، وكلمة المرور الافتراضية هي
                  رقم الهوية.
                </p>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setPasswordSheetOpen(true)}
                  className='h-10 w-full gap-2 rounded-full text-xs font-bold'
                >
                  <KeyRound className='size-3.5' />
                  <span>تعيين / إعادة تعيين كلمة المرور</span>
                </Button>
              </motion.section>
            </div>
          </div>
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
