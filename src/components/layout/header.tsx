import React from 'react';
import { SidebarTrigger } from '../ui/sidebar';
import { Separator } from '../ui/separator';
import { Breadcrumbs } from '../breadcrumbs';
import SearchInput from '../search-input';
import { ThemeModeToggle } from '../themes/theme-mode-toggle';
import { LanguageToggle } from './language-toggle';
import { NotificationCenter } from '@/features/notifications/components/notification-center';

export default function Header() {
  return (
    <header className='sticky top-0 z-20 mx-3 mt-2.5 flex h-14 shrink-0 items-center justify-between gap-2 rounded-2xl border border-border/75 bg-card/80 px-2 shadow-[0_10px_28px_-22px_rgba(20,32,42,0.28)] backdrop-blur-xl dark:bg-[#141416]/85 md:mx-4'>
      <div className='flex items-center gap-2 px-2'>
        <SidebarTrigger className='rounded-xl hover:bg-[#e15200]/10 hover:text-[#e15200]' />
        <Separator orientation='vertical' className='mx-1 h-4 data-vertical:self-center' />
        <Breadcrumbs />
      </div>

      <div className='flex items-center gap-2 px-2'>
        <div className='hidden md:flex'>
          <SearchInput />
        </div>
        <LanguageToggle />
        <ThemeModeToggle />
        <NotificationCenter />
      </div>
    </header>
  );
}
