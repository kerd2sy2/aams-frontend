'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import {
  Building2,
  Eye,
  EyeOff,
  Globe,
  Lock,
  LogOut,
  Moon,
  Phone,
  Shield,
  Sun
} from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';
import { authApi } from '@/lib/aams/services';
import { clearAuth, getAdminUser, setAdminUser } from '@/lib/aams/auth';
import { useLocale } from '@/components/layout/locale-provider';
import { startThemeTransition } from '@/lib/theme-transition';
import { cn } from '@/lib/utils';

function getFirstAndLastName(fullName?: string): string {
  const parts = (fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return parts.join(' ');
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

export default function ProfileViewPage() {
  const router = useRouter();
  const { locale, setLocale, dir } = useLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const cachedAdmin = getAdminUser();

  const { data: admin = cachedAdmin } = useQuery({
    queryKey: ['admin-me'],
    queryFn: async () => {
      const me = await authApi.me();
      if (me) setAdminUser(me);
      return me;
    },
    initialData: cachedAdmin || undefined
  });

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const changePasswordMutation = useMutation({
    mutationFn: (data: { new_password: string }) => authApi.changePassword(data),
    onSuccess: (res) => {
      toast.success(res.message || 'تم تحديث كلمة المرور بنجاح');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'تعذر تحديث كلمة المرور';
      toast.error(msg);
    }
  });

  const handleChangePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('كلمة المرور الجديدة وتأكيدها غير متطابقين');
      return;
    }
    changePasswordMutation.mutate({ new_password: newPassword });
  };

  const handleLogout = () => {
    clearAuth();
    router.replace('/login');
  };

  const displayName = admin?.name?.trim() || 'المستخدم';
  const userAvatar =
    admin?.avatar || admin?.google_avatar || admin?.employee?.personal_image || '';
  const roleLabel =
    admin?.role_obj?.display_name ||
    (admin?.role === 'ADMIN' || admin?.role === 'SUPER_ADMIN' ? 'مدير عام' : 'مشرف');
  const branchLabel = admin?.branch?.name || 'الإدارة العامة';

  return (
    <PageContainer>
      <div className='flex w-full flex-1 flex-col gap-5 pb-8' dir={dir}>
        {/* 1. Full-Width Identity Banner Card */}
        <section className='flex flex-col justify-between gap-5 rounded-[22px] border border-border bg-card p-5 sm:flex-row sm:items-center sm:p-6'>
          <div className='flex items-center gap-4 sm:gap-5'>
            <div className='flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[20px] bg-[#212121] text-2xl font-black text-white dark:bg-[#f5f5f5] dark:text-[#141416] sm:size-20'>
              {userAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={userAvatar} alt={displayName} className='size-full object-cover' />
              ) : (
                displayName.charAt(0).toUpperCase()
              )}
            </div>

            <div className='min-w-0 space-y-2'>
              <div className='flex flex-wrap items-center gap-2.5'>
                <h1 className='truncate text-xl font-black text-foreground sm:text-2xl'>
                  {displayName}
                </h1>
                <span className='inline-flex items-center gap-1.5 rounded-full bg-[#ffe2ce] px-3 py-1 text-xs font-bold text-[#212121] dark:bg-[#e15200]/20 dark:text-[#ff8d4c]'>
                  <Shield className='size-3.5' />
                  {roleLabel}
                </span>
              </div>

              <div className='flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-semibold text-muted-foreground'>
                <span className='inline-flex items-center gap-1.5'>
                  <Building2 className='size-4 text-foreground/75' />
                  {branchLabel}
                </span>
                {admin?.phone ? (
                  <span className='inline-flex items-center gap-1.5 font-mono' dir='ltr'>
                    <Phone className='size-4 text-foreground/75' />
                    {admin.phone}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Full-Width 2-Column Grid: Preferences + Password */}
        <div className='grid grid-cols-1 gap-5 lg:grid-cols-2'>
          {/* Preferences Card */}
          <section className='flex flex-col justify-between gap-6 rounded-[22px] border border-border bg-card p-5 sm:p-6'>
            <div className='space-y-3'>
              <div className='flex items-center gap-2.5'>
                <span className='flex size-9 items-center justify-center rounded-xl bg-[#ffe2ce] text-[#212121] dark:bg-[#e15200]/25 dark:text-[#f5f5f5]'>
                  <Globe className='size-4' />
                </span>
                <h2 className='text-base font-extrabold text-foreground'>اللغة</h2>
              </div>

              <div className='grid grid-cols-2 gap-2.5'>
                <button
                  type='button'
                  onClick={() => setLocale('ar')}
                  className={cn(
                    'flex h-12 cursor-pointer items-center justify-center rounded-2xl border text-sm font-bold transition-colors active:scale-[0.98]',
                    locale === 'ar'
                      ? 'border-[#212121] bg-[#212121] text-white dark:border-[#f5f5f5] dark:bg-[#f5f5f5] dark:text-[#141416]'
                      : 'border-border bg-muted/40 text-foreground hover:bg-muted'
                  )}
                >
                  العربية
                </button>
                <button
                  type='button'
                  onClick={() => setLocale('en')}
                  className={cn(
                    'flex h-12 cursor-pointer items-center justify-center rounded-2xl border text-sm font-bold transition-colors active:scale-[0.98]',
                    locale === 'en'
                      ? 'border-[#212121] bg-[#212121] text-white dark:border-[#f5f5f5] dark:bg-[#f5f5f5] dark:text-[#141416]'
                      : 'border-border bg-muted/40 text-foreground hover:bg-muted'
                  )}
                >
                  English
                </button>
              </div>
            </div>

            <div className='space-y-3 border-t border-border/70 pt-5'>
              <div className='flex items-center gap-2.5'>
                <span className='flex size-9 items-center justify-center rounded-xl bg-[#e0f2fe] text-[#212121] dark:bg-sky-500/20 dark:text-[#f5f5f5]'>
                  {resolvedTheme === 'dark' ? (
                    <Moon className='size-4' />
                  ) : (
                    <Sun className='size-4' />
                  )}
                </span>
                <h2 className='text-base font-extrabold text-foreground'>المظهر</h2>
              </div>

              <div className='grid grid-cols-2 gap-2.5'>
                <button
                  type='button'
                  onClick={(e) => startThemeTransition(() => setTheme('light'), e)}
                  className={cn(
                    'flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border text-sm font-bold transition-colors active:scale-[0.98]',
                    resolvedTheme !== 'dark'
                      ? 'border-[#212121] bg-[#212121] text-white dark:border-[#f5f5f5] dark:bg-[#f5f5f5] dark:text-[#141416]'
                      : 'border-border bg-muted/40 text-foreground hover:bg-muted'
                  )}
                >
                  <Sun className='size-4' />
                  <span>الوضع النهاري</span>
                </button>
                <button
                  type='button'
                  onClick={(e) => startThemeTransition(() => setTheme('dark'), e)}
                  className={cn(
                    'flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border text-sm font-bold transition-colors active:scale-[0.98]',
                    resolvedTheme === 'dark'
                      ? 'border-[#212121] bg-[#212121] text-white dark:border-[#f5f5f5] dark:bg-[#f5f5f5] dark:text-[#141416]'
                      : 'border-border bg-muted/40 text-foreground hover:bg-muted'
                  )}
                >
                  <Moon className='size-4' />
                  <span>الوضع الليلي</span>
                </button>
              </div>
            </div>
          </section>

          {/* Change Password Card */}
          <section className='flex flex-col justify-between rounded-[22px] border border-border bg-card p-5 sm:p-6'>
            <div>
              <div className='mb-5 flex items-center justify-between'>
                <div className='flex items-center gap-2.5'>
                  <span className='flex size-9 items-center justify-center rounded-xl bg-[#f3e8ff] text-[#212121] dark:bg-purple-500/20 dark:text-[#f5f5f5]'>
                    <Lock className='size-4' />
                  </span>
                  <h2 className='text-base font-extrabold text-foreground'>تغيير كلمة المرور</h2>
                </div>
                <button
                  type='button'
                  onClick={() => setShowPass(!showPass)}
                  className='inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground'
                >
                  {showPass ? <EyeOff className='size-4' /> : <Eye className='size-4' />}
                  <span>{showPass ? 'إخفاء' : 'إظهار'}</span>
                </button>
              </div>

              <form onSubmit={handleChangePasswordSubmit} className='space-y-4'>
                <div className='space-y-2'>
                  <Label className='text-xs font-bold'>كلمة المرور الجديدة</Label>
                  <Input
                    required
                    minLength={8}
                    type={showPass ? 'text' : 'password'}
                    placeholder='8 أحرف على الأقل'
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className='h-11 font-mono'
                    dir='ltr'
                  />
                </div>

                <div className='space-y-2'>
                  <Label className='text-xs font-bold'>تأكيد كلمة المرور</Label>
                  <Input
                    required
                    minLength={8}
                    type={showPass ? 'text' : 'password'}
                    placeholder='أعد كتابة كلمة المرور'
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className='h-11 font-mono'
                    dir='ltr'
                  />
                </div>

                <Button
                  type='submit'
                  variant='brand'
                  disabled={changePasswordMutation.isPending}
                  className='mt-2 h-11 w-full gap-2 font-bold'
                >
                  {changePasswordMutation.isPending && (
                    <Icons.spinner className='size-4 animate-spin' />
                  )}
                  تحديث كلمة المرور
                </Button>
              </form>
            </div>
          </section>
        </div>

        {/* 3. Full-Width Sign Out Button at Bottom */}
        <Button
          type='button'
          variant='destructive'
          onClick={handleLogout}
          className='h-12 w-full gap-2 rounded-2xl text-sm font-extrabold'
        >
          <LogOut className='size-4' />
          تسجيل الخروج
        </Button>
      </div>
    </PageContainer>
  );
}
