'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { navGroups } from '@/config/nav-config';
import { getNavItemTitle } from '@/config/page-titles';
import { Icons } from '@/components/icons';
import { getAdminUser } from '@/lib/aams/auth';
import { useLocale } from './locale-provider';
import type { NavItem, NavGroup } from '@/types';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar
} from '@/components/ui/sidebar';
import { hasPermission, hasAnyPermission, isExecutiveAdmin } from '@/lib/aams/permissions';

const ACTIVE_ICON_STYLE: React.CSSProperties = {
  backgroundImage: 'linear-gradient(135deg, #ff8d4c 0%, #e15200 100%)'
};

function isAllowed(item: NavItem, admin: ReturnType<typeof getAdminUser>): boolean {
  if (!admin) return false;
  const roleUpper = (admin.role || '').toUpperCase();
  if (isExecutiveAdmin(admin)) return true;

  if (item.generalManagerOnly && admin.branch_id) return false;
  if (
    item.adminOnly &&
    roleUpper !== 'ADMIN' &&
    !(item.permission && hasPermission(item.permission, admin))
  ) {
    return false;
  }

  if (item.permission) return hasPermission(item.permission, admin);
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

function normalizeDashboardPath(path: string): string {
  if (path === '/dashboard') return '/';
  if (path.startsWith('/dashboard/')) return path.slice('/dashboard'.length);
  return path;
}

function isRouteActive(pathname: string, url: string, allUrls: string[] = []): boolean {
  const normPath = normalizeDashboardPath(pathname);
  const normUrl = normalizeDashboardPath(url);
  if (normUrl === '/work') {
    return normPath === '/work' || normPath === '/work/start' || normPath === '/work/end';
  }
  if (normPath === normUrl) return true;
  if (normUrl === '/' || !normPath.startsWith(`${normUrl}/`)) return false;
  const hasMoreSpecificMatch = allUrls.some((other) => {
    const normOther = normalizeDashboardPath(other);
    return (
      normOther !== normUrl &&
      normOther.length > normUrl.length &&
      normOther.startsWith(`${normUrl}/`) &&
      (normPath === normOther || normPath.startsWith(`${normOther}/`))
    );
  });
  return !hasMoreSpecificMatch;
}

export default function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { dir, locale } = useLocale();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const isCollapsed = state === 'collapsed' && !isMobile;
  const [admin, setAdmin] = React.useState(() => getAdminUser());

  const resolveTargetUrl = React.useCallback((url: string) => {
    if (
      typeof window !== 'undefined' &&
      window.location.hostname.toLowerCase() ===
        (process.env.NEXT_PUBLIC_OPS_HOST || 'ops.kerd2sy.com').toLowerCase()
    ) {
      return normalizeDashboardPath(url);
    }
    return url;
  }, []);

  const navigateTo = React.useCallback(
    (url: string) => {
      if (!url || url === '#') return;
      const target = resolveTargetUrl(url);
      if (pathname === target) return;
      router.push(target);
    },
    [pathname, router, resolveTargetUrl]
  );

  const prefetchUrl = React.useCallback(
    (url: string) => {
      if (!url || url === '#') return;
      router.prefetch(resolveTargetUrl(url));
    },
    [router, resolveTargetUrl]
  );

  // Close mobile drawer automatically whenever the user navigates to a new route
  React.useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [pathname, isMobile, setOpenMobile]);

  React.useEffect(() => {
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

  const groups = React.useMemo(() => filterNavGroups(admin), [admin]);

  const topLevelItems = React.useMemo(() => {
    const out: NavItem[] = [];
    for (const g of groups) {
      for (const item of g.items) {
        out.push(item);
      }
    }
    return out;
  }, [groups]);

  const allNavUrls = React.useMemo(() => {
    const urls: string[] = [];
    for (const item of topLevelItems) {
      if (item.url && item.url !== '#') urls.push(item.url);
      if (item.items?.length) {
        for (const child of item.items) {
          if (child.url && child.url !== '#') urls.push(child.url);
        }
      }
    }
    return urls;
  }, [topLevelItems]);

  const activeParentTitle = React.useMemo(() => {
    for (const group of groups) {
      for (const item of group.items) {
        if (item.items?.some((child) => isRouteActive(pathname, child.url, allNavUrls))) {
          return item.title;
        }
      }
    }
    return null;
  }, [groups, pathname, allNavUrls]);

  const [openDropdown, setOpenDropdown] = React.useState<string | null>(() => activeParentTitle);

  React.useEffect(() => {
    setOpenDropdown(activeParentTitle);
  }, [activeParentTitle]);

  return (
    <Sidebar
      variant='floating'
      collapsible='icon'
      side={dir === 'rtl' ? 'right' : 'left'}
      className='p-2.5 [&_[data-slot=sidebar-inner]]:rounded-[20px] [&_[data-slot=sidebar-inner]]:border [&_[data-slot=sidebar-inner]]:border-border/80 [&_[data-slot=sidebar-inner]]:bg-sidebar [&_[data-slot=sidebar-inner]]:shadow-sm'
    >
      {/* Unified DOM & exact geometry: 68px collapsed -> 48px inner -> 6px px-1.5 -> 36px row -> 4px px-1 -> 28px icon */}
      <SidebarContent className='overflow-x-hidden px-1.5 py-2.5'>
        <SidebarGroup className='p-0'>
          <SidebarGroupContent>
            <SidebarMenu className='gap-1'>
              {topLevelItems.map((item) => {
                const Icon = item.icon ? Icons[item.icon] : Icons.logo;
                const hasChildren = Boolean(item.items?.length);

                if (hasChildren) {
                  const isOpen = openDropdown === item.title;
                  return (
                    <CollapsibleNavItem
                      key={item.title}
                      item={item}
                      pathname={pathname}
                      allNavUrls={allNavUrls}
                      isOpen={isOpen}
                      isCollapsed={isCollapsed}
                      onOpen={() => setOpenDropdown(item.title)}
                      onToggle={() =>
                        setOpenDropdown((prev) => (prev === item.title ? null : item.title))
                      }
                      onNavigate={navigateTo}
                      onPrefetch={prefetchUrl}
                      locale={locale}
                      Icon={Icon}
                    />
                  );
                }

                const isItemActive = isRouteActive(pathname, item.url, allNavUrls);
                const itemLabel = getNavItemTitle(item.url, item.title, locale);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      type='button'
                      aria-label={itemLabel}
                      onMouseEnter={() => prefetchUrl(item.url)}
                      onClick={() => {
                        setOpenDropdown(null);
                        navigateTo(item.url);
                      }}
                      tooltip={itemLabel}
                      isActive={isItemActive}
                      className={`h-9! w-full! cursor-pointer justify-start! gap-2.5 overflow-hidden rounded-xl px-1! font-semibold text-[#212121] transition-colors duration-150 hover:bg-foreground/[0.05] dark:text-[#f5f5f5] ${
                        isItemActive
                          ? isCollapsed
                            ? 'bg-transparent!'
                            : 'bg-muted/80! font-extrabold text-[#212121]! dark:bg-white/10! dark:text-white!'
                          : ''
                      }`}
                    >
                      <span
                        style={isItemActive ? ACTIVE_ICON_STYLE : undefined}
                        className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ${
                          isItemActive ? 'text-white' : 'text-[#212121] dark:text-[#f5f5f5]'
                        }`}
                      >
                        <Icon className='size-4 shrink-0' />
                      </span>
                      <span
                        className={`truncate whitespace-nowrap transition-opacity duration-150 ${
                          isCollapsed ? 'pointer-events-none opacity-0' : 'opacity-100'
                        }`}
                      >
                        {itemLabel}
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

/* ------------------------------------------------------------------ */
/* Unified Collapsible nav item — zero DOM swap on collapse/expand    */
/* ------------------------------------------------------------------ */
const CollapsibleNavItem = React.memo(function CollapsibleNavItem({
  item,
  pathname,
  allNavUrls,
  isOpen,
  isCollapsed,
  onOpen,
  onToggle,
  onNavigate,
  onPrefetch,
  locale,
  Icon
}: {
  item: NavItem;
  pathname: string;
  allNavUrls: string[];
  isOpen: boolean;
  isCollapsed: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onNavigate: (url: string) => void;
  onPrefetch: (url: string) => void;
  locale: 'ar' | 'en';
  Icon: React.ComponentType<{ className?: string }>;
}) {
  const children = item.items!;
  const [firstChild, ...restChildren] = children;
  const FirstIcon = firstChild.icon ? Icons[firstChild.icon] : Icon;
  const isFirstActive = isRouteActive(pathname, firstChild.url, allNavUrls);
  const hasActiveChild = children.some((c) => isRouteActive(pathname, c.url, allNavUrls));

  const highlightMain = isCollapsed
    ? isFirstActive || (hasActiveChild && !isOpen)
    : hasActiveChild;

  const sectionTitle = getNavItemTitle(item.url, item.title, locale);
  const firstTitle = getNavItemTitle(firstChild.url, firstChild.title, locale);
  const collapsedTooltip =
    !isOpen && sectionTitle !== firstTitle ? `${sectionTitle} — ${firstTitle}` : firstTitle;

  const DisplayIcon = isCollapsed ? FirstIcon : Icon;
  const showCollapsedSub = isCollapsed && isOpen && restChildren.length > 0;

  return (
    <SidebarMenuItem>
      <div
        className={`rounded-xl transition-colors duration-200 ${
          showCollapsedSub ? 'bg-foreground/[0.045] py-0.5 dark:bg-white/[0.055]' : ''
        }`}
      >
        {isCollapsed ? (
          <SidebarMenuButton
            type='button'
            aria-label={firstTitle}
            onMouseEnter={() => onPrefetch(firstChild.url)}
            onClick={() => {
              if (!isOpen && restChildren.length > 0) {
                onOpen();
                return;
              }
              onNavigate(firstChild.url);
            }}
            tooltip={collapsedTooltip}
            isActive={highlightMain}
            className='h-9! w-full! cursor-pointer justify-start! gap-2.5 overflow-hidden rounded-xl px-1! transition-colors duration-150 hover:bg-foreground/[0.06] data-[active=true]:bg-transparent!'
          >
            <span
              style={highlightMain ? ACTIVE_ICON_STYLE : undefined}
              className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ${
                highlightMain ? 'text-white' : 'text-[#212121] dark:text-[#f5f5f5]'
              }`}
            >
              <DisplayIcon className='size-4 shrink-0' />
            </span>
          </SidebarMenuButton>
        ) : (
          <SidebarMenuButton
            type='button'
            onClick={onToggle}
            tooltip={sectionTitle}
            isActive={hasActiveChild}
            aria-expanded={isOpen}
            className={`h-9! w-full! cursor-pointer justify-start! gap-2.5 overflow-hidden rounded-xl px-1! font-semibold text-[#212121] transition-colors duration-150 hover:bg-foreground/[0.05] dark:text-[#f5f5f5] ${
              hasActiveChild
                ? 'bg-muted/80! font-extrabold text-[#212121]! dark:bg-white/10! dark:text-white!'
                : ''
            }`}
          >
            <span
              style={hasActiveChild ? ACTIVE_ICON_STYLE : undefined}
              className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ${
                hasActiveChild ? 'text-white' : 'text-[#212121] dark:text-[#f5f5f5]'
              }`}
            >
              <DisplayIcon className='size-4 shrink-0' />
            </span>
            <span className='truncate whitespace-nowrap'>{sectionTitle}</span>
            <Icons.chevronRight
              className={`ms-auto me-1 size-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isOpen ? 'rotate-90' : 'rtl:rotate-180'
              }`}
            />
          </SidebarMenuButton>
        )}

        {/* Sub-items container — smooth CSS grid-row accordion in both modes */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOpen ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className='overflow-hidden'>
            {isCollapsed ? (
              restChildren.length > 0 ? (
                <div className='mt-0.5 flex flex-col gap-0.5'>
                  {restChildren.map((child) => {
                    const ChildIcon = child.icon ? Icons[child.icon] : Icon;
                    const isChildActive = isRouteActive(pathname, child.url, allNavUrls);
                    const childLabel = getNavItemTitle(child.url, child.title, locale);

                    return (
                      <SidebarMenuButton
                        key={`${child.url}-${child.title}`}
                        type='button'
                        aria-label={childLabel}
                        onMouseEnter={() => onPrefetch(child.url)}
                        onClick={() => onNavigate(child.url)}
                        tooltip={childLabel}
                        isActive={isChildActive}
                        tabIndex={isOpen ? 0 : -1}
                        className='h-8! w-full! cursor-pointer justify-start! overflow-hidden rounded-lg px-1! transition-colors duration-150 hover:bg-foreground/[0.06] data-[active=true]:bg-transparent!'
                      >
                        <span
                          style={isChildActive ? ACTIVE_ICON_STYLE : undefined}
                          className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ${
                            isChildActive
                              ? 'text-white'
                              : 'text-[#212121]/80 dark:text-[#f5f5f5]/80'
                          }`}
                        >
                          <ChildIcon className='size-3.5 shrink-0' />
                        </span>
                      </SidebarMenuButton>
                    );
                  })}
                </div>
              ) : null
            ) : (
              <SidebarMenuSub className='border-border/70'>
                {children.map((child) => {
                  const childLabel = getNavItemTitle(child.url, child.title, locale);
                  return (
                    <SidebarMenuSubItem key={child.title}>
                      <SidebarMenuSubButton
                        render={
                          <button
                            type='button'
                            aria-label={childLabel}
                            onMouseEnter={() => onPrefetch(child.url)}
                            onClick={() => onNavigate(child.url)}
                          />
                        }
                        isActive={isRouteActive(pathname, child.url, allNavUrls)}
                        tabIndex={isOpen ? 0 : -1}
                        className='w-full cursor-pointer rounded-lg text-start transition-colors duration-150 hover:bg-foreground/[0.05] hover:text-foreground data-[active=true]:bg-foreground/[0.08] data-[active=true]:font-bold data-[active=true]:text-foreground'
                      >
                        <span className='truncate whitespace-nowrap'>{childLabel}</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  );
                })}
              </SidebarMenuSub>
            )}
          </div>
        </div>
      </div>
    </SidebarMenuItem>
  );
});
