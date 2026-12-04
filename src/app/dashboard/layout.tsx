import { AuthGuard } from '@/components/aams/auth-guard';
import { BrandFaviconSync } from '@/hooks/use-brand-settings';
import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import { DashboardScrollReset } from '@/components/layout/dashboard-scroll-reset';
import { DashboardSearchProvider } from '@/components/layout/dashboard-search-context';
import Header from '@/components/layout/header';
import { InfoSidebar } from '@/components/layout/info-sidebar';
import { InfobarProvider } from '@/components/ui/infobar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { cookies } from 'next/headers';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get('sidebar_state')?.value !== 'false';
  return (
    <AuthGuard defaultSidebarOpen={defaultOpen}>
      <BrandFaviconSync />
      <KBar>
        <DashboardSearchProvider>
          <DashboardScrollReset />
          <SidebarProvider defaultOpen={defaultOpen}>
            <a
              href='#main-content'
              className='bg-background ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-50 focus:ring-2'
            >
              Skip to content
            </a>
            <AppSidebar />
            <SidebarInset
              id='main-content'
              tabIndex={-1}
              className='relative isolate scroll-mt-16 min-w-0 max-w-full overflow-x-clip bg-background'
            >
              <Header />
              <InfobarProvider defaultOpen={false}>
                {children}
                <InfoSidebar side='right' />
              </InfobarProvider>
            </SidebarInset>
          </SidebarProvider>
        </DashboardSearchProvider>
      </KBar>
    </AuthGuard>
  );
}
