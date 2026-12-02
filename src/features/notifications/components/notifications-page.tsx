'use client';

import { Icons } from '@/components/icons';
import { NotificationsEmptyState } from './notifications-empty-lottie';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { NotificationCard } from '@/components/ui/notification-card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { notificationApi, NotificationResponse } from '@/lib/aams/services';
import { ActionType, NotificationStatus } from '@/components/ui/notification-card';

const actionRoutes: Record<string, string> = {
  view: '/dashboard/workspaces',
  'view-product': '/dashboard/product',
  billing: '/dashboard/billing',
  open: '/dashboard/kanban',
  'open-chat': '/dashboard/chat'
};

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const { data: rawNotifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationApi.getAll(),
    refetchInterval: 5000,
    staleTime: 0,
    refetchOnWindowFocus: true
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationApi.markAsRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('تم تعيين جميع الإشعارات كمقروءة');
    }
  });

  const clearAllMutation = useMutation({
    mutationFn: () => notificationApi.clearAll(),
    onSuccess: () => {
      queryClient.setQueryData(['notifications'], []);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('تم مسح وأرشفة جميع الإشعارات');
    },
    onError: () => {
      toast.error('تعذر مسح الإشعارات');
    }
  });

  interface PageNotificationItem {
    id: string;
    title: string;
    body: string;
    type?: string;
    status: NotificationStatus;
    createdAt: string;
    actions: { id: string; label: string; type: ActionType }[];
  }

  const notifList: NotificationResponse[] = Array.isArray(rawNotifications)
    ? rawNotifications
    : Array.isArray((rawNotifications as any)?.data)
      ? (rawNotifications as any).data
      : [];

  const notifications: PageNotificationItem[] = notifList.map((n: NotificationResponse) => {
    let actions: { id: string; label: string; type: ActionType }[] = [];
    if (n.type === 'iqama_expiry') {
      actions = [{ id: 'view-employee', label: 'عرض الموظف', type: 'redirect' as ActionType }];
    } else if (
      n.type === 'WORK_START' ||
      n.type === 'WORK_END' ||
      n.type === 'WARNING' ||
      n.type === 'MOTORCYCLE_MISMATCH'
    ) {
      actions = [
        { id: 'view-audit', label: 'مراجعة وتدقيق العدادات', type: 'redirect' as ActionType }
      ];
    }

    return {
      id: n.id,
      title: n.title,
      body: n.body,
      type: n.type,
      status: n.status as NotificationStatus,
      createdAt: n.created_at,
      actions
    };
  });

  const count = notifications.filter((n: PageNotificationItem) => n.status === 'unread').length;

  const handleMarkAsRead = (id: string) => markAsReadMutation.mutate(id);
  const handleMarkAllAsRead = () => markAllAsReadMutation.mutate();

  const unreadNotifications = notifications.filter(
    (n: PageNotificationItem) => n.status === 'unread'
  );
  const readNotifications = notifications.filter((n: PageNotificationItem) => n.status === 'read');

  const renderList = (items: PageNotificationItem[]) => {
    if (items.length === 0) {
      return <NotificationsEmptyState />;
    }

    return (
      <div className='flex flex-col gap-2'>
        {items.map((notification: PageNotificationItem) => (
          <NotificationCard
            key={notification.id}
            id={notification.id}
            title={notification.title}
            body={notification.body}
            status={notification.status}
            createdAt={notification.createdAt}
            actions={notification.actions}
            onMarkAsRead={handleMarkAsRead}
            onAction={(notifId, actionId) => {
              handleMarkAsRead(notifId);
              if (actionId === 'view-audit') {
                router.push('/dashboard/odometer-audits');
              } else {
                router.push('/dashboard/employees');
              }
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <PageContainer
      pageTitle='الإشعارات'
      pageHeaderAction={
        notifications.length > 0 ? (
          <div className='flex flex-wrap items-center gap-2'>
            {count > 0 && (
              <Button
                variant='outline'
                size='sm'
                onClick={handleMarkAllAsRead}
                disabled={markAllAsReadMutation.isPending}
              >
                تعيين الكل كمقروء
              </Button>
            )}
            <Button
              variant='destructive'
              size='sm'
              onClick={() => clearAllMutation.mutate()}
              disabled={clearAllMutation.isPending}
              className='gap-1.5 font-bold'
            >
              {clearAllMutation.isPending ? (
                <Icons.spinner className='size-3.5 animate-spin' />
              ) : (
                <Icons.trash className='size-3.5' />
              )}
              مسح وأرشفة الكل
            </Button>
          </div>
        ) : undefined
      }
    >
      <Tabs defaultValue='all' dir='rtl'>
        <TabsList>
          <TabsTrigger value='all'>الكل ({notifications.length})</TabsTrigger>
          <TabsTrigger value='unread'>غير مقروء ({unreadNotifications.length})</TabsTrigger>
          <TabsTrigger value='read'>مقروء ({readNotifications.length})</TabsTrigger>
        </TabsList>
        <TabsContent value='all' className='mt-4'>
          {renderList(notifications)}
        </TabsContent>
        <TabsContent value='unread' className='mt-4'>
          {renderList(unreadNotifications)}
        </TabsContent>
        <TabsContent value='read' className='mt-4'>
          {renderList(readNotifications)}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
