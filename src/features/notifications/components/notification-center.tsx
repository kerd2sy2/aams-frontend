'use client';

import * as React from 'react';
import { Icons } from '@/components/icons';
import { NotificationsEmptyState } from './notifications-empty-lottie';
import { DashboardLink } from '@/components/aams/dashboard-link';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  NotificationCard,
  NotificationStatus,
  ActionType
} from '@/components/ui/notification-card';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationApi, NotificationResponse } from '@/lib/aams/services';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/components/layout/locale-provider';

const MAX_VISIBLE = 5;

const actionRoutes: Record<string, string> = {
  view: '/dashboard/workspaces',
  'view-product': '/dashboard/product',
  billing: '/dashboard/billing',
  open: '/dashboard/kanban',
  'open-chat': '/dashboard/chat'
};

export function NotificationCenter() {
  const [open, setOpen] = React.useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { t } = useLocale();
  const { data: rawNotifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationApi.getAll(),
    refetchInterval: 5000, // refresh every 5 seconds in real-time
    staleTime: 0,
    refetchOnWindowFocus: true
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationApi.markAsRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  });

  interface TransformedNotification {
    id: string;
    title: string;
    body: string;
    status: NotificationStatus;
    createdAt: string;
    actions: { id: string; label: string; type: ActionType }[];
  }

  const notifList: NotificationResponse[] = Array.isArray(rawNotifications)
    ? rawNotifications
    : Array.isArray((rawNotifications as any)?.data)
      ? (rawNotifications as any).data
      : [];

  const notifications: TransformedNotification[] = notifList.map((n: NotificationResponse) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    status: n.status as NotificationStatus,
    createdAt: n.created_at,
    actions:
      n.type === 'iqama_expiry'
        ? [{ id: 'view-employee', label: 'عرض الموظف', type: 'redirect' as ActionType }]
        : []
  }));

  const unreadCount = notifications.filter(
    (n: TransformedNotification) => n.status === 'unread'
  ).length;
  const count = unreadCount;
  const visibleNotifications = notifications.slice(0, MAX_VISIBLE);

  const handleMarkAsRead = (id: string) => markAsReadMutation.mutate(id);
  const handleMarkAllAsRead = () => markAllAsReadMutation.mutate();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant='ghost'
            size='icon'
            className='relative size-9 rounded-full text-[#212121] hover:bg-muted dark:text-[#f5f5f5]'
          />
        }
      >
        <Icons.notification className='h-4 w-4' />
        {count > 0 && (
          <span className='bg-[#e15200] text-white absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold'>
            {count > 9 ? '9+' : count}
          </span>
        )}
        <span className='sr-only'>{t('Notifications')}</span>
      </SheetTrigger>
      <SheetContent
        side='left'
        className='flex w-[calc(100vw-2rem)] max-w-[400px] flex-col gap-0 p-0 pt-safe pb-safe'
      >
        <SheetHeader className='flex flex-row items-center justify-between gap-2 border-b border-border/80 px-4 py-3.5'>
          <div className='flex items-center gap-2'>
            <SheetTitle className='text-sm font-extrabold text-foreground'>
              {t('Notifications')}
            </SheetTitle>
            {count > 0 && (
              <span className='rounded-full bg-[#ffe2ce] px-2 py-0.5 text-[11px] font-bold text-[#212121] dark:bg-[#e15200]/25 dark:text-[#ff8d4c]'>
                {count} {t('new')}
              </span>
            )}
          </div>
          {count > 0 && (
            <Button
              variant='ghost'
              size='sm'
              className='h-8 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground'
              onClick={handleMarkAllAsRead}
            >
              {t('Mark all as read')}
            </Button>
          )}
        </SheetHeader>

        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain'>
          {notifications.length === 0 ? (
            <NotificationsEmptyState compact />
          ) : (
            <div className='flex flex-col gap-1.5 p-3 pb-20'>
              {notifications.map((notification: TransformedNotification) => (
                <NotificationCard
                  key={notification.id}
                  id={notification.id}
                  title={notification.title}
                  body={notification.body}
                  status={notification.status}
                  createdAt={notification.createdAt}
                  actions={notification.actions}
                  onMarkAsRead={handleMarkAsRead}
                  onAction={(notifId) => {
                    handleMarkAsRead(notifId);
                    router.push('/dashboard/employees');
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Floating Clean 2/3-Width Arabic Button — Zero Glow, Zero Background Bar */}
        <div className='pointer-events-none absolute inset-x-0 bottom-5 z-20 flex justify-center px-4'>
          <DashboardLink
            href='/dashboard/notifications'
            onClick={() => setOpen(false)}
            style={{
              backgroundImage: 'linear-gradient(135deg, #ff8d4c 0%, #e15200 100%)'
            }}
            className='pointer-events-auto inline-flex h-10 w-2/3 items-center justify-center gap-2 rounded-full text-xs font-extrabold text-white shadow-md transition-transform hover:opacity-95 active:scale-[0.98]'
          >
            <span>عرض جميع الإشعارات</span>
          </DashboardLink>
        </div>
      </SheetContent>
    </Sheet>
  );
}
