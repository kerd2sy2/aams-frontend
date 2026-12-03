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
  Calendar,
  Check,
  Copy,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck,
  KeyRound,
  Lock,
  MessageCircle,
  Package,
  Trash2,
  User,
  X
} from 'lucide-react';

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

function formatAppName(appType?: string) {
  if (!appType) return '—';
  const a = appType.toLowerCase().trim();
  if (a === 'ninja' || a === 'نينجا') return 'نينجا';
  if (a === 'keeta' || a === 'كيتا') return 'كيتا';
  if (a === 'toyou' || a === 'تويو') return 'تو يو';
  if (a === 'hungerstation' || a === 'هنقرستيشن' || a === 'hunger') return 'هنقرستيشن';
  if (a === 'jahez' || a === 'جاهز') return 'جاهز';
  if (a === 'mrsool' || a === 'مرسول') return 'مرسول';
  if (a === 'shgardi' || a === 'شقردي') return 'شقردي';
  if (a === 'other' || a === 'عام') return 'عام';
  return appType;
}

function getWorkStatusPill(wsRaw?: string) {
  const ws = String(wsRaw || 'ACTIVE').toUpperCase();
  if (ws === 'SICK_LEAVE') {
    return {
      label: 'مريض / حادث',
      cls: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
    };
  }
  if (ws === 'DOC_ISSUE') {
    return {
      label: 'مشكلة رخصة / إقامة',
      cls: 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
    };
  }
  if (ws === 'ABSCONDED_RESIGNED') {
    return {
      label: 'هروب / استقالة',
      cls: 'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
    };
  }
  return {
    label: 'نشط (قوة أساسية)',
    cls: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
  };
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
  const passportImg = employee.passport_image || '';
  const vehicleRegImg = employee.vehicle_registration_image || '';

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

  const workStatusPill = getWorkStatusPill(
    (employee as { work_status?: string }).work_status
  );

  const docs = [
    { key: 'nid', label: 'الهوية الوطنية / الإقامة', src: nationalImg },
    { key: 'passport', label: 'جواز السفر', src: passportImg },
    ...(isDriver
      ? [
          { key: 'license', label: 'رخصة القيادة', src: licenseImg },
          { key: 'reg', label: 'استمارة المركبة', src: vehicleRegImg }
        ]
      : [])
  ];

  return (
    <PageContainer>
      <div className='flex w-full flex-col gap-4 pb-10' dir='rtl'>
        {/* Clean Single-Row Header Bar */}
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='flex min-w-0 items-center gap-3'>
            <Button
              type='button'
              variant='outline'
              size='icon'
              onClick={() => router.push('/dashboard/employees')}
              className='size-10 shrink-0 rounded-full'
              title='العودة للموظفين'
            >
              <ArrowRight className='size-4' />
            </Button>
            <div className='min-w-0'>
              <div className='flex flex-wrap items-center gap-2'>
                <h1 className='truncate text-lg font-black text-foreground md:text-xl'>
                  {employee.name}
                </h1>
                {isDriver && (
                  <span
                    className={cn(
                      'inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                      workStatusPill.cls
                    )}
                  >
                    {workStatusPill.label}
                  </span>
                )}
              </div>
              <p className='text-xs text-muted-foreground'>
                {roleLabel}
                {employee.branch?.name ? ` · ${employee.branch.name}` : ''}
                {employee.key_number ? ` · مفتاح #${employee.key_number}` : ''}
              </p>
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            {waUrl && (
              <a
                href={waUrl}
                target='_blank'
                rel='noopener noreferrer'
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'h-9 gap-1.5 rounded-full px-3.5 text-xs font-bold'
                )}
              >
                <MessageCircle className='size-3.5' />
                <span>واتساب</span>
              </a>
            )}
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
              className='size-9 rounded-full text-muted-foreground hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40'
              title='أرشفة الموظف'
            >
              <Trash2 className='size-3.5' />
            </Button>
          </div>
        </div>

        {/* 2-Column Clean Layout matching /dashboard */}
        <div className='grid grid-cols-1 items-start gap-4 lg:grid-cols-12'>
          {/* Main Column (8 cols) */}
          <div className='flex flex-col gap-4 lg:col-span-8'>
            {/* Profile & Key Info Card */}
            <section className='rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='flex flex-col items-center gap-5 sm:flex-row sm:items-start'>
                <div
                  onClick={() =>
                    personalImg && setLightbox({ src: personalImg, alt: employee.name })
                  }
                  className={cn(
                    'relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted',
                    personalImg && 'cursor-pointer'
                  )}
                >
                  {personalImg ? (
                    <EmployeeDocImage
                      src={personalImg}
                      alt={employee.name}
                      className='size-full object-cover'
                    />
                  ) : (
                    <User className='size-8 text-muted-foreground' />
                  )}
                </div>

                <div className='grid w-full flex-1 grid-cols-1 divide-y divide-border/50 sm:grid-cols-2 sm:gap-x-6 sm:divide-y-0'>
                  {/* National ID */}
                  <button
                    type='button'
                    onClick={() =>
                      employee.national_id && copyToClipboard(employee.national_id, 'nid')
                    }
                    className='flex cursor-pointer items-center justify-between border-b border-border/50 py-2.5 text-right transition-colors hover:opacity-80'
                  >
                    <div className='min-w-0'>
                      <span className='block text-[11px] text-muted-foreground'>
                        الهوية / الإقامة
                      </span>
                      <span className='block truncate font-mono text-sm font-bold text-foreground'>
                        {employee.national_id || '—'}
                      </span>
                    </div>
                    {copiedField === 'nid' ? (
                      <Check className='size-3.5 shrink-0 text-emerald-600' />
                    ) : (
                      <Copy className='size-3.5 shrink-0 text-muted-foreground/50' />
                    )}
                  </button>

                  {/* Phone */}
                  <button
                    type='button'
                    onClick={() => empPhone && copyToClipboard(empPhone, 'phone')}
                    className='flex cursor-pointer items-center justify-between border-b border-border/50 py-2.5 text-right transition-colors hover:opacity-80'
                  >
                    <div className='min-w-0'>
                      <span className='block text-[11px] text-muted-foreground'>رقم الجوال</span>
                      <span
                        className='block truncate font-mono text-sm font-bold text-foreground'
                        dir='ltr'
                      >
                        {empPhone || '—'}
                      </span>
                    </div>
                    {copiedField === 'phone' ? (
                      <Check className='size-3.5 shrink-0 text-emerald-600' />
                    ) : (
                      <Copy className='size-3.5 shrink-0 text-muted-foreground/50' />
                    )}
                  </button>

                  {/* App & Identifier */}
                  {isDriver && (
                    <button
                      type='button'
                      onClick={() =>
                        employee.application_id && copyToClipboard(employee.application_id, 'appid')
                      }
                      className='flex cursor-pointer items-center justify-between border-b border-border/50 py-2.5 text-right transition-colors hover:opacity-80'
                    >
                      <div className='min-w-0'>
                        <span className='block text-[11px] text-muted-foreground'>
                          التطبيق والمعرّف
                        </span>
                        <span className='block truncate text-sm font-bold text-foreground'>
                          {formatAppName(employee.application_type)}
                          {employee.application_id ? ` · ${employee.application_id}` : ''}
                        </span>
                      </div>
                      {copiedField === 'appid' ? (
                        <Check className='size-3.5 shrink-0 text-emerald-600' />
                      ) : (
                        <Copy className='size-3.5 shrink-0 text-muted-foreground/50' />
                      )}
                    </button>
                  )}

                  {/* Vehicle & Key */}
                  {isDriver && (
                    <div className='flex items-center justify-between border-b border-border/50 py-2.5'>
                      <div className='min-w-0'>
                        <span className='block text-[11px] text-muted-foreground'>
                          المركبة والمفتاح
                        </span>
                        <span className='block truncate font-mono text-sm font-bold text-foreground'>
                          {employee.motorcycle_number || '—'}
                          {employee.key_number ? ` · مفتاح ${employee.key_number}` : ''}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Shift */}
                  <div className='flex items-center justify-between py-2.5'>
                    <div className='min-w-0'>
                      <span className='block text-[11px] text-muted-foreground'>الوردية</span>
                      <span className='block truncate text-sm font-bold text-foreground'>
                        {employee.shift === 'evening'
                          ? 'مسائي'
                          : employee.shift === 'night'
                            ? 'ليلي'
                            : 'صباحي'}
                      </span>
                    </div>
                  </div>

                  {/* Document Expiry */}
                  <div className='flex items-center justify-between py-2.5'>
                    <div className='min-w-0'>
                      <span className='block text-[11px] text-muted-foreground'>
                        انتهاء الإقامة / الرخصة
                      </span>
                      <span className='block truncate font-mono text-sm font-bold text-foreground'>
                        {employee.iqama_expiration_date?.slice(0, 10) || '—'} /{' '}
                        {employee.license_expiration_date?.slice(0, 10) || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Official Attached Documents */}
            <section className='rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='mb-4 flex items-center gap-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                  <FileCheck className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>المستندات المرفقة</h2>
              </div>

              <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                {docs.map((doc) => (
                  <div key={doc.key} className='space-y-2'>
                    <div className='flex items-center justify-between text-xs font-bold'>
                      <span className='text-foreground'>{doc.label}</span>
                      {doc.src ? (
                        <span className='text-[11px] text-emerald-600 dark:text-emerald-400'>
                          مرفوع
                        </span>
                      ) : (
                        <span className='text-[11px] text-muted-foreground'>غير مرفوع</span>
                      )}
                    </div>
                    {doc.src ? (
                      <div
                        onClick={() => setLightbox({ src: doc.src, alt: doc.label })}
                        className='group relative flex h-40 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-muted/15'
                      >
                        <EmployeeDocImage
                          src={doc.src}
                          alt={doc.label}
                          className='size-full object-contain p-2 transition-transform group-hover:scale-105'
                        />
                        <div className='absolute inset-0 flex items-center justify-center gap-1 bg-black/40 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100'>
                          <ExternalLink className='size-4' />
                          <span>تكبير</span>
                        </div>
                      </div>
                    ) : (
                      <div className='flex h-40 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-border bg-muted/10 text-xs text-muted-foreground'>
                        <FileCheck className='size-6 opacity-35' />
                        <span>لا توجد صورة</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Side Column (4 cols) */}
          <div className='flex flex-col gap-4 lg:col-span-4'>
            {/* Identity & Dates Summary */}
            <section className='rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='mb-3 flex items-center gap-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                  <Calendar className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>تفاصيل إضافية</h2>
              </div>

              <div className='divide-y divide-border/50 text-sm'>
                <div className='flex items-center justify-between py-2.5'>
                  <span className='text-xs text-muted-foreground'>الجنسية</span>
                  <span className='font-bold text-foreground'>{employee.nationality || '—'}</span>
                </div>
                <div className='flex items-center justify-between py-2.5'>
                  <span className='text-xs text-muted-foreground'>تاريخ الميلاد</span>
                  <span className='font-mono text-xs font-bold text-foreground'>
                    {employee.date_of_birth?.slice(0, 10) || '—'}
                  </span>
                </div>
                <div className='flex items-center justify-between py-2.5'>
                  <span className='text-xs text-muted-foreground'>انتهاء الإقامة</span>
                  <span className='font-mono text-xs font-bold text-foreground'>
                    {employee.iqama_expiration_date?.slice(0, 10) || '—'}
                  </span>
                </div>
                {isDriver && (
                  <div className='flex items-center justify-between py-2.5'>
                    <span className='text-xs text-muted-foreground'>انتهاء الرخصة</span>
                    <span className='font-mono text-xs font-bold text-foreground'>
                      {employee.license_expiration_date?.slice(0, 10) || '—'}
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Password Reset Card */}
            <section className='rounded-[22px] border border-border bg-card p-5 shadow-[0_2px_10px_-4px_rgba(33,33,33,0.06)] dark:shadow-none'>
              <div className='mb-3 flex items-center gap-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/20 dark:text-[#f5f5f5]'>
                  <KeyRound className='size-4' strokeWidth={2.2} />
                </div>
                <h2 className='text-[15px] font-extrabold text-foreground'>كلمة مرور التطبيق</h2>
              </div>

              <div className='space-y-3'>
                <p className='text-xs text-muted-foreground'>
                  كلمة المرور الافتراضية هي رقم الهوية، ويمكنك تعيين كلمة مرور جديدة من هنا.
                </p>
                {lastResetPassword && (
                  <div className='flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs dark:border-emerald-900 dark:bg-emerald-950/30'>
                    <span className='font-mono font-bold text-emerald-800 dark:text-emerald-300'>
                      {lastResetPassword}
                    </span>
                    <button
                      type='button'
                      onClick={() => copyToClipboard(lastResetPassword, 'pwd')}
                      className='cursor-pointer text-emerald-700 hover:underline dark:text-emerald-300'
                    >
                      نسخ
                    </button>
                  </div>
                )}
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setPasswordSheetOpen(true)}
                  className='h-10 w-full gap-2 rounded-full text-xs font-bold'
                >
                  <Lock className='size-3.5' />
                  <span>تعيين / إعادة تعيين كلمة المرور</span>
                </Button>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Left-Sliding Sheet for Password Reset */}
      <Sheet open={passwordSheetOpen} onOpenChange={setPasswordSheetOpen}>
        <SheetContent side='left' showCloseButton={false} className='flex w-full flex-col sm:max-w-md' dir='rtl'>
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
            className='relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-card p-3'
          >
            <div className='mb-2 flex items-center justify-between gap-4 px-1'>
              <span className='text-sm font-bold text-foreground'>{lightbox.alt}</span>
              <button
                type='button'
                onClick={() => setLightbox(null)}
                className='flex size-8 cursor-pointer items-center justify-center rounded-lg bg-muted text-foreground hover:bg-muted/80'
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
