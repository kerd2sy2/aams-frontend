'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { SidebarTrigger } from '../ui/sidebar';
import SearchInput from '../search-input';
import { NotificationCenter } from '@/features/notifications/components/notification-center';
import { clearAuth, getAdminUser } from '@/lib/aams/auth';
import { resolveDashboardHref } from '@/config/page-titles';
import { startThemeTransition } from '@/lib/theme-transition';
import { useLocale } from './locale-provider';
import { Icons } from '../icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '../ui/dropdown-menu';

function getFirstAndLastName(fullName?: string): string {
  const parts = (fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return parts.join(' ');
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

export default function Header() {
  const router = useRouter();
  const { t, dir, locale, setLocale } = useLocale();
  const { setTheme, resolvedTheme } = useTheme();
  const [admin, setAdmin] = useState(() => getAdminUser());

  useEffect(() => {
    const handleUpdate = (e?: Event) => {
      const detail = (e as CustomEvent | undefined)?.detail;
      setAdmin(detail || getAdminUser());
    };
    window.addEventListener('admin_user_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('admin_user_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const displayName = getFirstAndLastName(admin?.name) || 'AAMS';
  const userAvatar =
    admin?.avatar || admin?.google_avatar || admin?.employee?.personal_image || '';
  const isGeneralMgr = !admin?.branch_id;
  const userSubtitle =
    admin?.role_obj?.display_name ||
    (isGeneralMgr ? t('General Manager') : admin?.branch?.name || '');

  const handleLogout = () => {
    clearAuth();
    router.replace('/login');
  };

  return (
    <div className='sticky top-0 z-30 bg-background px-3 pt-2.5 pb-1.5 sm:px-4 md:px-6'>
      <header className='flex h-14 shrink-0 items-center justify-between gap-3 rounded-[20px] border border-border/80 bg-card px-2.5 shadow-[0_6px_20px_-14px_rgba(33,33,33,0.16)] dark:shadow-none sm:px-3.5'>
        {/* Start (Right in RTL): Sidebar Toggle + Compact Smart Search */}
        <div className='flex min-w-0 flex-1 items-center gap-2'>
          <SidebarTrigger className='size-9 shrink-0 rounded-full text-[#212121] transition-transform active:scale-95 hover:bg-muted dark:text-[#f5f5f5]' />
          <div className='w-full max-w-[240px] sm:max-w-[290px]'>
            <SearchInput />
          </div>
        </div>

        {/* End: Notifications + Clean Profile Pill (Language & Theme live inside Profile menu) */}
        <div className='flex shrink-0 items-center gap-1.5'>
          <NotificationCenter />

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type='button'
                  className='flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border/80 bg-muted/40 py-1 pe-1 ps-1 transition-colors active:scale-[0.98] hover:bg-muted sm:pe-3'
                />
              }
            >
              <div className='flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#212121] text-xs font-extrabold text-white dark:bg-[#f5f5f5] dark:text-[#141416]'>
                {userAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={userAvatar} alt={displayName} className='size-full object-cover' />
                ) : (
                  displayName.charAt(0).toUpperCase()
                )}
              </div>
              <div className='hidden max-w-[130px] flex-col text-start leading-tight sm:flex'>
                <span className='truncate text-xs font-bold text-foreground'>{displayName}</span>
                {userSubtitle ? (
                  <span className='truncate text-[10px] font-medium text-muted-foreground'>
                    {userSubtitle}
                  </span>
                ) : null}
              </div>
              <Icons.chevronsDown className='hidden size-3.5 text-muted-foreground sm:block' />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' sideOffset={8} className='min-w-56' dir={dir}>
              <DropdownMenuGroup>
                <DropdownMenuItem
                  onClick={() => router.push(resolveDashboardHref('/dashboard/profile'))}
                  className='cursor-pointer gap-2.5 py-2'
                >
                  <Icons.user className='size-4 text-[#212121] dark:text-[#f5f5f5]' />
                  <span className='font-semibold'>{t('Profile')}</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuGroup>
                <DropdownMenuItem
                  onClick={(e) => {
                    const nextMode = resolvedTheme === 'dark' ? 'light' : 'dark';
                    startThemeTransition(() => setTheme(nextMode), e as unknown as React.MouseEvent);
                  }}
                  className='cursor-pointer justify-between gap-2.5 py-2'
                >
                  <span className='flex items-center gap-2.5'>
                    <Icons.brightness className='size-4 text-[#212121] dark:text-[#f5f5f5]' />
                    <span className='font-semibold'>
                      {resolvedTheme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
                    </span>
                  </span>
                  <span className='rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground'>
                    {resolvedTheme === 'dark' ? 'فاتح' : 'داكن'}
                  </span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
                  className='cursor-pointer justify-between gap-2.5 py-2'
                >
                  <span className='flex items-center gap-2.5'>
                    <Icons.language className='size-4 text-[#212121] dark:text-[#f5f5f5]' />
                    <span className='font-semibold'>اللغة</span>
                  </span>
                  <span className='rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground'>
                    {locale === 'ar' ? 'English' : 'العربية'}
                  </span>
                </DropdownMenuItem>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuGroup>
                <DropdownMenuItem
                  onClick={handleLogout}
                  className='cursor-pointer gap-2.5 py-2 text-destructive'
                >
                  <Icons.logout className='size-4' />
                  <span className='font-semibold'>{t('Sign out')}</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
    </div>
  );
}
