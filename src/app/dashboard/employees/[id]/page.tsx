'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useOfflineQuery, clearOfflineMemoryCache } from '@/hooks/use-offline-query';
import { employeeApi } from '@/lib/aams/services';
import { DetailSkeleton } from '@/components/aams/skeletons';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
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
  Check,
  Copy,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck,
  IdCard,
  KeyRound,
  MessageCircle,
  Package,
  Phone,
  Smartphone,
  Trash2,
  User,
  X
} from 'lucide-react';

const DASHBOARD_CARD =
  'rounded-[22px] border border-border bg-card shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none';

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
      dot: 'bg-amber-500',
      cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
    };
  }
  if (ws === 'DOC_ISSUE') {
    return {
      label: 'مشكلة رخصة / إقامة',
      dot: 'bg-rose-500',
      cls: 'bg-rose-500/15 text-rose-800 dark:text-rose-300'
    };
  }
  if (ws === 'ABSCONDED_RESIGNED') {
    return {
      label: 'هروب / استقالة',
      dot: 'bg-slate-400',
      cls: 'bg-muted text-muted-foreground'
    };
  }
  return {
    label: 'نشط',
    dot: 'bg-emerald-500',
    cls: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
  };
}

function getExpiryStatus(dateStr?: string | null) {
  if (!dateStr) return null;
  const parsed = new Date(dateStr.slice(0, 10));
  if (Number.isNaN(parsed.getTime())) return null;
  const days = Math.ceil((parsed.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days < 0) {
    return { label: 'منتهية', cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' };
  }
  if (days <= 30) {
    return {
      label: `خلال ${days} يوم`,
      cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
    };
  }
  return { label: 'سارية', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' };
}

export default function EmployeeDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();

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
  const isDriver = !employee.job_role || employee.job_role === 'DRIVER';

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
  const iqamaStatus = getExpiryStatus(employee.iqama_expiration_date);
  const licenseStatus = getExpiryStatus(employee.license_expiration_date);

  const docs = [
    {
      key: 'nid',
      label: 'الهوية الوطنية / الإقامة',
      src: nationalImg,
      expiry: employee.iqama_expiration_date?.slice(0, 10) || '',
      status: iqamaStatus
    },
    ...(isDriver
      ? [
          {
            key: 'license',
            label: 'رخصة القيادة',
            src: licenseImg,
            expiry: employee.license_expiration_date?.slice(0, 10) || '',
            status: licenseStatus
          }
        ]
      : [])
  ];

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-4 pb-8' dir='rtl'>
        {/* Hero Profile Card with Integrated 4-Column Hairline KPI Strip */}
        <section className={cn(DASHBOARD_CARD, 'overflow-hidden')}>
          <div className='flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6'>
            <div className='flex min-w-0 items-center gap-4'>
              <Button
                type='button'
                variant='outline'
                size='icon'
                onClick={() => router.push('/dashboard/employees')}
                className='size-9 shrink-0 rounded-full'
                title='العودة للموظفين'
              >
                <ArrowRight className='size-4' />
              </Button>

              <button
                type='button'
                onClick={() => personalImg && setLightbox({ src: personalImg, alt: employee.name })}
                className={cn(
                  'relative flex size-16 shrink-0 items-center justify-center rounded-full border border-border bg-muted ring-4 ring-muted/60 sm:size-18',
                  personalImg && 'cursor-pointer transition-opacity hover:opacity-90'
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
                    <User className='size-7 text-muted-foreground' />
                  )}
                </span>
                {isDriver && (
                  <span
                    className={cn(
                      'absolute bottom-0.5 right-0.5 size-3.5 rounded-full ring-2 ring-card',
                      workStatus.dot
                    )}
                    title={workStatus.label}
                  />
                )}
              </button>

              <div className='min-w-0 space-y-1'>
                <div className='flex flex-wrap items-center gap-2'>
                  <h1 className='truncate text-lg font-black tracking-tight text-foreground sm:text-xl'>
                    {employee.name}
                  </h1>
                  {employee.key_number && (
                    <span className='inline-flex items-center rounded-full bg-[#ffe2ce] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#e15200] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'>
                      #{employee.key_number}
                    </span>
                  )}
                  {isDriver && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                        workStatus.cls
                      )}
                    >
                      <span className={cn('size-1.5 rounded-full', workStatus.dot)} />
                      {workStatus.label}
                    </span>
                  )}
                </div>
                <p className='truncate text-xs font-medium text-muted-foreground'>
                  {roleLabel}
                  {employee.branch?.name ? ` · ${employee.branch.name}` : ''}
                  {employee.nationality ? ` · ${employee.nationality}` : ''}
                </p>
              </div>
            </div>

            {/* Clean Uncluttered Action Group */}
            <div className='flex flex-wrap items-center gap-2'>
              {waUrl && (
                <a
                  href={waUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  title='مراسلة واتساب'
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'icon' }),
                    'size-9 rounded-full'
                  )}
                >
                  <MessageCircle className='size-4' />
                </a>
              )}
              <Button
                type='button'
                variant='outline'
                size='icon'
                onClick={() => setPasswordSheetOpen(true)}
                title='كلمة مرور التطبيق'
                className='size-9 rounded-full'
              >
                <KeyRound className='size-4' />
              </Button>
              <Link
                href={`/dashboard/employee-orders?employeeId=${employee.id}`}
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'h-9 gap-1.5 rounded-full px-3.5 text-xs font-bold'
                )}
              >
                <Package className='size-3.5' />
                <span>الطلبات</span>
              </Link>
              <Link
                href={`/dashboard/employees/${id}/edit`}
                className={cn(
                  buttonVariants({ variant: 'brand', size: 'sm' }),
                  'h-9 gap-1.5 rounded-full px-4 text-xs font-bold'
                )}
              >
                <Edit className='size-3.5' />
                <span>تعديل البيانات</span>
              </Link>
              <Button
                type='button'
                variant='outline'
                size='icon'
                onClick={() => setDeleteModalOpen(true)}
                title='أرشفة الموظف'
                className='size-9 rounded-full text-muted-foreground hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
              >
                <Trash2 className='size-3.5' />
              </Button>
            </div>
          </div>

          {lastResetPassword && (
            <div className='mx-5 mb-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs sm:mx-6'>
              <div className='flex items-center gap-2'>
                <span className='font-bold text-emerald-800 dark:text-emerald-300'>
                  كلمة المرور الجديدة:
                </span>
                <span className='font-mono font-extrabold text-emerald-900 dark:text-emerald-200'>
                  {lastResetPassword}
                </span>
              </div>
              <button
                type='button'
                onClick={() => copyToClipboard(lastResetPassword, 'pwd')}
                className='cursor-pointer rounded-full bg-background px-3 py-1 font-bold text-emerald-700 hover:opacity-80 dark:text-emerald-300'
              >
                {copiedField === 'pwd' ? 'تم النسخ' : 'نسخ'}
              </button>
            </div>
          )}

          {/* 4-Column Hairline Key Info Strip */}
          <div className='grid grid-cols-1 divide-y divide-border/60 border-t border-border/60 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0 lg:divide-x-reverse'>
            {/* 1. National ID */}
            <button
              type='button'
              onClick={() => employee.national_id && copyToClipboard(employee.national_id, 'nid')}
              className='flex cursor-pointer items-center justify-between gap-3 px-5 py-4 text-right transition-colors hover:bg-muted/30'
            >
              <div className='flex min-w-0 items-center gap-3'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                  <IdCard className='size-4' strokeWidth={2.2} />
                </div>
                <div className='min-w-0'>
                  <span className='block text-[11px] font-semibold text-muted-foreground'>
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

            {/* 2. Phone */}
            <button
              type='button'
              onClick={() => empPhone && copyToClipboard(empPhone, 'phone')}
              className='flex cursor-pointer items-center justify-between gap-3 px-5 py-4 text-right transition-colors hover:bg-muted/30'
            >
              <div className='flex min-w-0 items-center gap-3'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#dcfce7] text-[#212121] dark:bg-emerald-500/20 dark:text-[#f5f5f5]'>
                  <Phone className='size-4' strokeWidth={2.2} />
                </div>
                <div className='min-w-0'>
                  <span className='block text-[11px] font-semibold text-muted-foreground'>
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

            {/* 3. App & Identifier (or Branch for non-driver) */}
            {isDriver ? (
              <button
                type='button'
                onClick={() =>
                  employee.application_id && copyToClipboard(employee.application_id, 'appid')
                }
                className='flex cursor-pointer items-center justify-between gap-3 px-5 py-4 text-right transition-colors hover:bg-muted/30'
              >
                <div className='flex min-w-0 items-center gap-3'>
                  {appVis.logo ? (
                    <div className='flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-white p-1.5'>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={appVis.logo}
                        alt={appVis.label}
                        className='size-full object-contain'
                      />
                    </div>
                  ) : (
                    <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                      <Smartphone className='size-4' strokeWidth={2.2} />
                    </div>
                  )}
                  <div className='min-w-0'>
                    <span className='block text-[11px] font-semibold text-muted-foreground'>
                      {appVis.label !== '—' ? `معرّف ${appVis.label}` : 'التطبيق والمعرّف'}
                    </span>
                    <span className='block truncate font-mono text-sm font-extrabold text-foreground'>
                      {employee.application_id || appVis.label}
                    </span>
                  </div>
                </div>
                {copiedField === 'appid' ? (
                  <Check className='size-4 shrink-0 text-emerald-600' />
                ) : (
                  <Copy className='size-3.5 shrink-0 text-muted-foreground/45' />
                )}
              </button>
            ) : (
              <div className='flex items-center gap-3 px-5 py-4'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                  <User className='size-4' strokeWidth={2.2} />
                </div>
                <div className='min-w-0'>
                  <span className='block text-[11px] font-semibold text-muted-foreground'>
                    القسم والوظيفة
                  </span>
                  <span className='block truncate text-sm font-extrabold text-foreground'>
                    {roleLabel}
                  </span>
                </div>
              </div>
            )}

            {/* 4. Vehicle & Shift */}
            <div className='flex items-center justify-between gap-3 px-5 py-4'>
              <div className='flex min-w-0 items-center gap-3'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                  <Bike className='size-4' strokeWidth={2.2} />
                </div>
                <div className='min-w-0'>
                  <span className='block text-[11px] font-semibold text-muted-foreground'>
                    {isDriver ? 'المركبة والوردية' : 'الوردية'}
                  </span>
                  <span className='block truncate font-mono text-sm font-extrabold text-foreground'>
                    {isDriver && employee.motorcycle_number
                      ? `${employee.motorcycle_number} · ${shiftLabel}`
                      : shiftLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Workspace: Documents with Live Validity (7 cols) + Personal Details List (5 cols) */}
        <div className='grid grid-cols-1 items-start gap-4 lg:grid-cols-12'>
          {/* Official Documents Card */}
          <section className={cn(DASHBOARD_CARD, 'p-5 lg:col-span-7')}>
            <div className='mb-4 flex items-center justify-between gap-3'>
              <div className='flex items-center gap-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                  <FileCheck className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>المستندات الرسمية</h2>
              </div>
              <span className='text-xs font-medium text-muted-foreground'>
                اضغط على المستند للتكبير
              </span>
            </div>

            <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
              {docs.map((doc) => (
                <div
                  key={doc.key}
                  className='flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-muted/30'
                >
                  {doc.src ? (
                    <button
                      type='button'
                      onClick={() => setLightbox({ src: doc.src, alt: doc.label })}
                      className='group relative flex h-48 w-full cursor-pointer items-center justify-center overflow-hidden bg-background'
                    >
                      <EmployeeDocImage
                        src={doc.src}
                        alt={doc.label}
                        className='size-full object-contain p-2.5 transition-transform duration-200 group-hover:scale-105'
                      />
                      <div className='absolute inset-0 flex items-center justify-center gap-1.5 bg-black/45 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100'>
                        <ExternalLink className='size-4' />
                        <span>تكبير الصورة</span>
                      </div>
                    </button>
                  ) : (
                    <div className='flex h-48 flex-col items-center justify-center gap-1.5 bg-background/60 text-xs text-muted-foreground'>
                      <FileCheck className='size-6 opacity-30' />
                      <span>لم يتم رفع الصورة</span>
                    </div>
                  )}

                  <div className='flex items-center justify-between gap-2 border-t border-border/60 px-3.5 py-3'>
                    <div className='min-w-0'>
                      <p className='truncate text-xs font-extrabold text-foreground'>{doc.label}</p>
                      <p className='mt-0.5 font-mono text-[11px] text-muted-foreground'>
                        {doc.expiry ? `ينتهي: ${doc.expiry}` : 'تاريخ الانتهاء غير محدد'}
                      </p>
                    </div>
                    {doc.status && (
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                          doc.status.cls
                        )}
                      >
                        {doc.status.label}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Clean Key-Value Personal & Account Card */}
          <section className={cn(DASHBOARD_CARD, 'p-5 lg:col-span-5')}>
            <div className='mb-3 flex items-center gap-2.5'>
              <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                <User className='size-4' strokeWidth={2.2} />
              </div>
              <h2 className='text-[15px] font-extrabold text-foreground'>المعلومات الشخصية</h2>
            </div>

            <div className='divide-y divide-border/50 text-sm'>
              <div className='flex items-center justify-between py-3'>
                <span className='text-xs font-semibold text-muted-foreground'>الفرع</span>
                <span className='text-xs font-extrabold text-foreground'>
                  {employee.branch?.name || 'بدون فرع (عام)'}
                </span>
              </div>
              <div className='flex items-center justify-between py-3'>
                <span className='text-xs font-semibold text-muted-foreground'>الوظيفة</span>
                <span className='text-xs font-extrabold text-foreground'>{roleLabel}</span>
              </div>
              <div className='flex items-center justify-between py-3'>
                <span className='text-xs font-semibold text-muted-foreground'>الجنسية</span>
                <span className='text-xs font-extrabold text-foreground'>
                  {employee.nationality || '—'}
                </span>
              </div>
              <div className='flex items-center justify-between py-3'>
                <span className='text-xs font-semibold text-muted-foreground'>تاريخ الميلاد</span>
                <span className='font-mono text-xs font-extrabold text-foreground'>
                  {employee.date_of_birth?.slice(0, 10) || '—'}
                </span>
              </div>
              <div className='flex items-center justify-between py-3'>
                <span className='text-xs font-semibold text-muted-foreground'>الوردية</span>
                <span className='text-xs font-extrabold text-foreground'>{shiftLabel}</span>
              </div>
              {isDriver && (
                <div className='flex items-center justify-between py-3'>
                  <span className='text-xs font-semibold text-muted-foreground'>رقم المفتاح</span>
                  <span className='font-mono text-xs font-extrabold text-foreground'>
                    {employee.key_number ? `#${employee.key_number}` : '—'}
                  </span>
                </div>
              )}
            </div>

            <div className='mt-4 border-t border-border/60 pt-4'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setPasswordSheetOpen(true)}
                className='h-10 w-full gap-2 rounded-full text-xs font-bold'
              >
                <KeyRound className='size-3.5' />
                <span>تعيين / إعادة تعيين كلمة مرور التطبيق</span>
              </Button>
            </div>
          </section>
        </div>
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
