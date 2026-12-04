'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/lib/aams/services';
import { useLocale } from '@/components/layout/locale-provider';

const DEFAULT_LOGO = '/logo.png';
const DEFAULT_SITE_NAME = 'AAMS';

type PageTitleEntry = { ar: string; en: string };

const EXACT_PAGE_TITLES: Record<string, PageTitleEntry> = {
  '/': { ar: 'الرئيسية', en: 'Home' },
  '/login': { ar: 'تسجيل الدخول', en: 'Login' },
  '/auth': { ar: 'المصادقة', en: 'Authentication' },
  '/privacy': { ar: 'سياسة الخصوصية', en: 'Privacy Policy' },
  '/privacy-policy': { ar: 'سياسة الخصوصية', en: 'Privacy Policy' },
  '/dashboard': { ar: 'لوحة التحكم', en: 'Dashboard' },
  '/dashboard/work': { ar: 'بدء وإنهاء العمل', en: 'Start & End Work' },
  '/dashboard/work/start': { ar: 'بدء العمل', en: 'Start Work' },
  '/dashboard/work/end': { ar: 'إنهاء العمل', en: 'End Work' },
  '/dashboard/work/manual-entry': { ar: 'إدخال الطلبات يدوياً', en: 'Manual Orders Entry' },
  '/dashboard/odometer-audits': { ar: 'مراجعة العدادات', en: 'Odometer Audits' },
  '/dashboard/identifiers': { ar: 'المعرفات', en: 'Identifiers' },
  '/dashboard/daily-report': { ar: 'التقرير اليومي', en: 'Daily Report' },
  '/dashboard/reports': { ar: 'تقرير الورديات', en: 'Shift Report' },
  '/dashboard/reports/keeta': { ar: 'تقرير كيتا', en: 'Keeta Report' },
  '/dashboard/reports/ninja': { ar: 'تقرير نينجا', en: 'Ninja Report' },
  '/dashboard/employee-orders': { ar: 'إجمالي طلبات الموظفين', en: 'Employee Total Orders' },
  '/dashboard/attendance': { ar: 'الحضور والانصراف', en: 'Attendance' },
  '/dashboard/vehicles': { ar: 'المركبات', en: 'Vehicles' },
  '/dashboard/oil-dispense': { ar: 'صرف الزيت', en: 'Oil Dispense' },
  '/dashboard/oil-setup': { ar: 'إعدادات الزيت', en: 'Oil Setup' },
  '/dashboard/maintenance-requests': { ar: 'طلبات الصيانة', en: 'Maintenance Requests' },
  '/dashboard/inventory': { ar: 'المخزون', en: 'Inventory' },
  '/dashboard/employees': { ar: 'الموظفين', en: 'Employees' },
  '/dashboard/employees/new': { ar: 'إضافة موظف', en: 'New Employee' },
  '/dashboard/employees/working': { ar: 'الموظفين في العمل', en: 'Working Employees' },
  '/dashboard/employees/finished': { ar: 'الموظفين المنهين للعمل', en: 'Finished Employees' },
  '/dashboard/employees/today': { ar: 'نشاط اليوم', en: 'Today Activity' },
  '/dashboard/leaves': { ar: 'الإجازات', en: 'Leaves' },
  '/dashboard/rewards': { ar: 'المكافآت الفورية', en: 'Instant Rewards' },
  '/dashboard/custody': { ar: 'العهد المالية', en: 'Custody' },
  '/dashboard/custody/logs': { ar: 'سجل العهد', en: 'Custody Logs' },
  '/dashboard/investigation': { ar: 'التحقيقات والطلبات', en: 'Investigations' },
  '/dashboard/investigation/approvals': { ar: 'اعتماد الطلبات', en: 'Approvals' },
  '/dashboard/investigation/advance': { ar: 'طلب سلفة', en: 'Advance Request' },
  '/dashboard/investigation/internet_advance': { ar: 'سلفة إنترنت', en: 'Internet Advance' },
  '/dashboard/investigation/supervisor_report': { ar: 'تقرير مشرف', en: 'Supervisor Report' },
  '/dashboard/investigation/absence': { ar: 'غياب', en: 'Absence' },
  '/dashboard/investigation/custody': { ar: 'سند استلام عهدة', en: 'Custody Receipt' },
  '/dashboard/advances-disbursement': { ar: 'صرف السلف', en: 'Advance Disbursement' },
  '/dashboard/violations': { ar: 'المخالفات', en: 'Violations' },
  '/dashboard/penalties': { ar: 'الجزاءات', en: 'Penalties' },
  '/dashboard/documents': { ar: 'المستندات', en: 'Documents' },
  '/dashboard/bank-accounts': { ar: 'الحسابات البنكية', en: 'Bank Accounts' },
  '/dashboard/tickets': { ar: 'تذاكر الدعم', en: 'Support Tickets' },
  '/dashboard/notifications': { ar: 'الإشعارات', en: 'Notifications' },
  '/dashboard/users': { ar: 'المستخدمين', en: 'Users' },
  '/dashboard/roles': { ar: 'الأدوار والصلاحيات', en: 'Roles & Permissions' },
  '/dashboard/settings': { ar: 'الإعدادات', en: 'Settings' },
  '/dashboard/server-performance': { ar: 'أداء السيرفر', en: 'Server Performance' },
  '/dashboard/archive': { ar: 'الأرشيف وسلة المحذوفات', en: 'Archive & Trash' },
  '/dashboard/audit-logs': { ar: 'سجل العمليات', en: 'Audit Logs' },
  '/dashboard/errors': { ar: 'سجل الأخطاء', en: 'Error Logs' },
  '/dashboard/profile': { ar: 'الملف الشخصي', en: 'Profile' }
};

function resolvePageTitle(pathname: string, locale: 'ar' | 'en'): string {
  const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const exact = EXACT_PAGE_TITLES[cleanPath];
  if (exact) return exact[locale];

  if (/^\/dashboard\/employees\/[^/]+\/edit$/.test(cleanPath)) {
    return locale === 'en' ? 'Edit Employee' : 'تعديل موظف';
  }
  if (/^\/dashboard\/employees\/[^/]+\/card$/.test(cleanPath)) {
    return locale === 'en' ? 'Employee Card' : 'بطاقة الموظف';
  }
  if (/^\/dashboard\/employees\/[^/]+$/.test(cleanPath)) {
    return locale === 'en' ? 'Employee Profile' : 'ملف الموظف';
  }
  if (/^\/dashboard\/documents\/[^/]+$/.test(cleanPath)) {
    return locale === 'en' ? 'Document Details' : 'تفاصيل المستند';
  }
  if (/^\/dashboard\/investigation\/[^/]+\/[^/]+$/.test(cleanPath)) {
    return locale === 'en' ? 'Request Details' : 'تفاصيل الطلب';
  }
  if (/^\/dashboard\/investigation\/[^/]+$/.test(cleanPath)) {
    return locale === 'en' ? 'Investigations' : 'التحقيقات والطلبات';
  }
  if (/^\/dashboard\/profile\//.test(cleanPath)) {
    return locale === 'en' ? 'Profile' : 'الملف الشخصي';
  }
  if (/^\/doc\//.test(cleanPath)) {
    return locale === 'en' ? 'Document' : 'مستند';
  }

  return '';
}

export function useBrandSettings() {
  const { data } = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => settingsApi.getPublic(),
    staleTime: 5 * 60 * 1000
  });

  const logoUrl = data?.logo_url?.trim() || DEFAULT_LOGO;
  const siteName = data?.site_name?.trim() || DEFAULT_SITE_NAME;

  return {
    logoUrl,
    siteName,
    appDownloadUrl: data?.app_download_url?.trim() || '',
    raw: data
  };
}

export function BrandFaviconSync() {
  const { logoUrl, siteName } = useBrandSettings();
  const pathname = usePathname();
  const { locale } = useLocale();

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const pageTitle = resolvePageTitle(pathname || '/', locale);
    document.title = pageTitle ? `${siteName} - ${pageTitle}` : siteName;
  }, [siteName, pathname, locale]);

  useEffect(() => {
    if (typeof document === 'undefined' || !logoUrl) return;
    const existingIcons = Array.from(
      document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']")
    );
    let primary = existingIcons[0];
    // Remove duplicate icon tags injected by Next.js static favicon
    for (let i = 1; i < existingIcons.length; i++) {
      existingIcons[i].remove();
    }
    if (!primary) {
      primary = document.createElement('link');
      primary.rel = 'icon';
      document.head.appendChild(primary);
    }
    if (primary.getAttribute('href') !== logoUrl) {
      primary.href = logoUrl;
    }
  }, [logoUrl]);

  return null;
}
