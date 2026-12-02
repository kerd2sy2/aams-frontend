import { AuthGuard } from '@/components/aams/auth-guard';
import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { InfoSidebar } from '@/components/layout/info-sidebar';
import { InfobarProvider } from '@/components/ui/infobar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';

export const metadata: Metadata = {
  title: 'AAMS — نظام متابعة المندوبين',
  description: 'لوحة تحكم نظام متابعة وإدارة مناديب التوصيل',
  robots: {
    index: false,
    follow: false
  }
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get('sidebar_state')?.value !== 'false';
  return (
    <AuthGuard>
      <KBar>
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
            className='relative isolate scroll-mt-16 min-w-0 max-w-full overflow-x-hidden bg-background'
          >
            {/* Subtle AAMS Mobile-Inspired Ambient Glow across ALL Dashboard pages */}
            <div
              aria-hidden='true'
              className='pointer-events-none fixed inset-0 -z-10 overflow-hidden'
            >
              <div className='absolute -top-32 right-[8%] h-96 w-96 rounded-full bg-[#ff8d4c]/12 blur-[120px] dark:bg-[#e15200]/14' />
              <div className='absolute bottom-0 left-[12%] h-80 w-80 rounded-full bg-[#ffe2ce]/35 blur-[110px] dark:bg-[#ff8d4c]/8' />
            </div>
            <Header />
            <InfobarProvider defaultOpen={false}>
              {children}
              <InfoSidebar side='right' />
            </InfobarProvider>
          </SidebarInset>
        </SidebarProvider>
      </KBar>
    </AuthGuard>
  );
}
