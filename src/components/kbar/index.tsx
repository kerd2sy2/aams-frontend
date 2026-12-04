'use client';
import { navGroups } from '@/config/nav-config';
import { getNavItemTitle, resolveDashboardHref } from '@/config/page-titles';
import { useLocale } from '@/components/layout/locale-provider';
import { KBarAnimator, KBarPortal, KBarPositioner, KBarProvider, KBarSearch } from 'kbar';
import { Kbd } from '@/components/ui/kbd';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import RenderResults from './render-result';
import useThemeSwitching from './use-theme-switching';
import { useFilteredNavGroups } from '@/hooks/use-nav';

export default function KBar({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { locale } = useLocale();
  const filteredGroups = useFilteredNavGroups(navGroups);

  // These action are for the navigation
  const actions = useMemo(() => {
    const navigateTo = (url: string) => {
      router.push(resolveDashboardHref(url));
    };

    const allItems = filteredGroups.flatMap((group) => group.items);

    return allItems.flatMap((navItem) => {
      const parentAr = getNavItemTitle(navItem.url, navItem.title, 'ar');
      const parentEn = getNavItemTitle(navItem.url, navItem.title, 'en');
      const parentLabel = locale === 'en' ? parentEn : parentAr;

      const baseAction =
        navItem.url !== '#'
          ? {
              id: `${navItem.title.toLowerCase()}Action`,
              name: parentLabel,
              shortcut: navItem.shortcut,
              keywords: `${parentAr} ${parentEn} ${navItem.title}`.toLowerCase(),
              section: locale === 'en' ? 'Navigation' : 'التنقل',
              subtitle: locale === 'en' ? `Go to ${parentEn}` : `الانتقال إلى ${parentAr}`,
              perform: () => navigateTo(navItem.url)
            }
          : null;

      const childActions =
        navItem.items?.map((childItem) => {
          const childAr = getNavItemTitle(childItem.url, childItem.title, 'ar');
          const childEn = getNavItemTitle(childItem.url, childItem.title, 'en');
          const childLabel = locale === 'en' ? childEn : childAr;
          return {
            id: `${childItem.title.toLowerCase()}Action`,
            name: childLabel,
            shortcut: childItem.shortcut,
            keywords: `${childAr} ${childEn} ${childItem.title}`.toLowerCase(),
            section: parentLabel,
            subtitle: locale === 'en' ? `Go to ${childEn}` : `الانتقال إلى ${childAr}`,
            perform: () => navigateTo(childItem.url)
          };
        }) ?? [];

      return baseAction ? [baseAction, ...childActions] : childActions;
    });
  }, [router, filteredGroups, locale]);

  return (
    <KBarProvider actions={actions}>
      <KBarComponent>{children}</KBarComponent>
    </KBarProvider>
  );
}
const KBarComponent = ({ children }: { children: React.ReactNode }) => {
  useThemeSwitching();

  return (
    <>
      <KBarPortal>
        <KBarPositioner className='bg-black/10 supports-backdrop-filter:backdrop-blur-xs fixed inset-0 z-99999 flex items-start! justify-center p-4! pt-[14vh]!'>
          <KBarAnimator className='bg-popover text-popover-foreground ring-foreground/10 relative mx-auto w-full max-w-[600px] overflow-hidden rounded-xl shadow-lg ring-1'>
            <div className='bg-popover sticky top-0 z-10 border-b'>
              <KBarSearch className='placeholder:text-muted-foreground w-full border-none bg-transparent px-4 py-3.5 text-sm outline-hidden focus:ring-0 focus:outline-hidden' />
            </div>
            <div className='h-[400px]'>
              <RenderResults />
            </div>
            <div className='text-muted-foreground flex items-center gap-3 border-t px-3 py-2 text-xs'>
              <span className='flex items-center gap-1'>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> navigate
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>↵</Kbd> open
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>esc</Kbd> close
              </span>
            </div>
          </KBarAnimator>
        </KBarPositioner>
      </KBarPortal>
      {children}
    </>
  );
};
