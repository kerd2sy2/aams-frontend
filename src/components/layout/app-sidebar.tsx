'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { navGroups } from '@/config/nav-config';
import { Icons } from '@/components/icons';
import { clearAuth, getAdminUser } from '@/lib/aams/auth';
import { settingsApi } from '@/lib/aams/services';
import { useLocale } from './locale-provider';
import type { NavItem, NavGroup } from '@/types';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { hasPermission, hasAnyPermission, isExecutiveAdmin } from '@/lib/aams/permissions';

function isAllowed(item: NavItem, admin: ReturnType<typeof getAdminUser>): boolean {
  if (!admin) return false;
  const roleUpper = (admin.role || '').toUpperCase();
  const isSuper = isExecutiveAdmin(admin);
  if (isSuper) return true;

  if (item.generalManagerOnly && admin.branch_id) return false;
  if (
    item.adminOnly &&
    roleUpper !== 'ADMIN' &&
    !(item.permission && hasPermission(item.permission, admin))
  )
    return false;

  if (item.permission) {
    return hasPermission(item.permission, admin);
  }
  if (item.permissions && item.permissions.length > 0) {
    return hasAnyPermission(item.permissions, admin);
  }
  return true;
}

function filterNavGroups(admin: ReturnType<typeof getAdminUser>): NavGroup[] {
  return navGroups
    .map((group) => {
      const items = group.items
        .map((item): NavItem | null => {
          if (item.items?.length) {
            const children = item.items.filter((child) => isAllowed(child, admin));
            if (children.length === 0) return null;
            return { ...item, items: children };
          }
          return isAllowed(item, admin) ? item : null;
        })
        .filter((item): item is NavItem => item !== null);

      return { ...group, items };
    })
    .filter((group) => group.items.length > 0);
}

export default function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t, dir } = useLocale();
  const [admin, setAdmin] = React.useState(() => getAdminUser());

  React.useEffect(() => {
    setAdmin(getAdminUser());
  }, [pathname]);

  React.useEffect(() => {
    const handleUpdate = (e?: any) => {
      setAdmin(e?.detail || getAdminUser());
    };
    window.addEventListener('admin_user_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('admin_user_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const { data: settings } = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => settingsApi.get(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false
  });

  const brandName = settings?.site_name || 'AAMS';
  const brandLogo = settings?.logo_url || '/logo.png';
  const isGeneralMgr = !admin?.branch_id;
  const groups = React.useMemo(() => filterNavGroups(admin), [admin]);

  // Helper to find which parent dropdown contains the active route
  const getActiveParentTitle = React.useCallback(
    (grps: NavGroup[]) => {
      for (const group of grps) {
        for (const item of group.items) {
          if (item.items?.length) {
            const hasActiveChild = item.items.some(
              (child) => pathname === child.url || pathname.startsWith(`${child.url}/`)
            );
            if (hasActiveChild) {
              return item.title;
            }
          }
        }
      }
      return null;
    },
    [pathname]
  );

  // Accordion state: keep active dropdown open while browsing other dropdowns
  const [openDropdowns, setOpenDropdowns] = React.useState<Record<string, boolean>>(() => {
    const activeParent = getActiveParentTitle(groups);
    return activeParent ? { [activeParent]: true } : {};
  });

  // When pathname changes (user actually navigated to a new page), switch active dropdown
  React.useEffect(() => {
    const activeParent = getActiveParentTitle(groups);
    if (activeParent) {
      setOpenDropdowns({ [activeParent]: true });
    }
  }, [pathname, groups, getActiveParentTitle]);

  const toggleDropdown = React.useCallback((title: string, open: boolean) => {
    setOpenDropdowns((prev) => ({
      ...prev,
      [title]: open
    }));
  }, []);

  function handleLogout() {
    clearAuth();
    router.replace('/login');
  }

  return (
    <Sidebar
      variant='floating'
      collapsible='icon'
      side={dir === 'rtl' ? 'right' : 'left'}
      className='p-2.5 [&_[data-slot=sidebar-inner]]:rounded-[22px] [&_[data-slot=sidebar-inner]]:border [&_[data-slot=sidebar-inner]]:border-border/80 [&_[data-slot=sidebar-inner]]:bg-sidebar [&_[data-slot=sidebar-inner]]:shadow-[0_18px_42px_-26px_rgba(20,32,42,0.28)] [&_[data-slot=sidebar-inner]]:backdrop-blur-xl dark:[&_[data-slot=sidebar-inner]]:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.85)]'
    >
      <SidebarHeader className='p-3 pb-2'>
        <SidebarMenu>
          <SidebarMenuItem>
            <Link
              href='/dashboard'
              className='flex items-center gap-2.5 rounded-2xl bg-gradient-to-l from-[#ff8d4c]/12 via-[#e15200]/8 to-transparent p-2 transition-colors hover:from-[#ff8d4c]/20 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1.5'
            >
              <div className='flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#ff8d4c] to-[#e15200] p-1.5 text-white shadow-[0_8px_18px_-6px_rgba(225,82,0,0.65)]'>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={brandLogo} alt={brandName} className='size-full object-contain' />
              </div>
              <div className='grid flex-1 text-start leading-tight group-data-[collapsible=icon]:hidden'>
                <span className='truncate text-sm font-extrabold tracking-tight'>{brandName}</span>
                <span className='mt-0.5 inline-flex items-center gap-1.5 truncate text-[11px] font-semibold text-[#e15200] dark:text-[#ff8d4c]'>
                  <span className='size-1.5 rounded-full bg-emerald-500' />
                  {isGeneralMgr ? t('General Manager') : admin?.branch?.name || t('Branch')}
                </span>
              </div>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className='overflow-x-hidden px-1.5'>
        {groups.map((group, groupIdx) => (
          <SidebarGroup key={group.label || `group-${groupIdx}`} className='py-1'>
            {group.label ? (
              <SidebarGroupLabel className='px-2.5 text-[11px] font-bold tracking-wide text-muted-foreground/80'>
                {t(group.label)}
              </SidebarGroupLabel>
            ) : null}
            <SidebarGroupContent className='flex flex-col gap-1'>
              <SidebarMenu className='gap-1'>
                {group.items.map((item) => {
                  const Icon = item.icon ? Icons[item.icon] : Icons.logo;
                  const hasChildren = Boolean(item.items?.length);

                  if (hasChildren) {
                    const isOpen = Boolean(openDropdowns[item.title]);
                    return (
                      <CollapsibleNavItem
                        key={item.title}
                        item={item}
                        pathname={pathname}
                        isOpen={isOpen}
                        onOpenChange={(open) => {
                          toggleDropdown(item.title, open);
                        }}
                        t={t}
                        Icon={Icon}
                      />
                    );
                  }

                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        render={<Link href={item.url} aria-label={t(item.title)} />}
                        tooltip={t(item.title)}
                        isActive={pathname === item.url}
                        className='h-9 rounded-xl px-2.5 font-semibold transition-all hover:bg-[#e15200]/10 hover:text-[#e15200] dark:hover:text-[#ff8d4c] data-[active=true]:bg-gradient-to-l data-[active=true]:from-[#ff8d4c] data-[active=true]:to-[#e15200] data-[active=true]:font-bold data-[active=true]:text-white data-[active=true]:shadow-[0_8px_18px_-8px_rgba(225,82,0,0.68)]'
                      >
                        <Icon />
                        <span>{t(item.title)}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarSeparator className='mx-3 opacity-60' />
      <SidebarFooter className='p-2.5'>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size='lg'
                    className='rounded-2xl bg-muted/60 px-2.5 transition-colors hover:bg-[#e15200]/10'
                  />
                }
              >
                <div className='flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff8d4c] to-[#e15200] text-sm font-extrabold text-white shadow-xs'>
                  {(admin?.name || brandName).charAt(0).toUpperCase()}
                </div>
                <div className='grid flex-1 text-start text-sm leading-tight'>
                  <span className='truncate font-bold'>{admin?.name || brandName}</span>
                  <span className='text-muted-foreground truncate text-xs'>
                    {admin?.email || ''}
                  </span>
                </div>
                <Icons.chevronsDown className='ms-auto size-4 text-muted-foreground' />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align='end'
                side='top'
                sideOffset={4}
                className='min-w-56'
                dir='rtl'
              >
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => router.push('/dashboard/profile')}
                    className='cursor-pointer gap-2'
                  >
                    <Icons.user className='size-4 text-muted-foreground' />
                    <span>{t('Profile')}</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className='cursor-pointer gap-2 text-destructive'
                  >
                    <Icons.logout className='size-4' />
                    <span>{t('Sign out')}</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

/* ------------------------------------------------------------------ */
/* Collapsible nav item — controlled single open accordion behavior   */
/* ------------------------------------------------------------------ */
function CollapsibleNavItem({
  item,
  pathname,
  isOpen,
  onOpenChange,
  t,
  Icon
}: {
  item: NavItem;
  pathname: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  t: (key: string, fallback?: string) => string;
  Icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Collapsible open={isOpen} onOpenChange={onOpenChange} render={<SidebarMenuItem />}>
      <CollapsibleTrigger
        render={
          <SidebarMenuButton
            tooltip={t(item.title)}
            className='group/collapsible h-9 cursor-pointer rounded-xl px-2.5 font-semibold transition-colors hover:bg-[#e15200]/10 hover:text-[#e15200] dark:hover:text-[#ff8d4c]'
          />
        }
      >
        <Icon />
        <span>{t(item.title)}</span>
        <Icons.chevronRight className='ms-auto transition-transform duration-200 group-data-panel-open/collapsible:rotate-90 rtl:group-data-panel-open/collapsible:-rotate-90' />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub className='border-border/70'>
          {item.items!.map((child) => (
            <SidebarMenuSubItem key={child.title}>
              <SidebarMenuSubButton
                render={<Link href={child.url} aria-label={t(child.title)} />}
                isActive={pathname === child.url}
                className='rounded-lg transition-colors hover:bg-[#e15200]/10 hover:text-[#e15200] dark:hover:text-[#ff8d4c] data-[active=true]:bg-[#e15200]/14 data-[active=true]:font-bold data-[active=true]:text-[#e15200] dark:data-[active=true]:text-[#ff8d4c]'
              >
                <span>{t(child.title)}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  );
}
