import type { Locale } from '@/lib/i18n';

export type PageTitleEntry = {
  ar: string;
  en: string;
};

/**
 * Single Source of Truth for all dashboard page titles across:
 * 1. Sidebar navigation (app-sidebar.tsx)
 * 2. Page top headings (PageContainer & custom headers)
 * 3. Browser tab <title> (`{siteName} - {pageTitle}`)
 * 4. Breadcrumbs & KBar command search
 */
export const PAGE_TITLES: Record<string, PageTitleEntry> = {
  // Public / Auth
  '/': { ar: 'الرئيسية', en: 'Home' },
  '/login': { ar: 'تسجيل الدخول', en: 'Login' },
  '/auth': { ar: 'المصادقة', en: 'Authentication' },
  '/privacy': { ar: 'سياسة الخصوصية', en: 'Privacy Policy' },
  '/privacy-policy': { ar: 'سياسة الخصوصية', en: 'Privacy Policy' },

  // 1. التشغيل
  '/dashboard': { ar: 'لوحة التحكم', en: 'Dashboard' },
  '/dashboard/work': { ar: 'إدارة الورديات', en: 'Shift Operations' },
  '/dashboard/map': { ar: 'خريطة المناديب المباشرة', en: 'Live Delegates Map' },
  '/dashboard/work/start': { ar: 'بدء الوردية', en: 'Start Shift' },
  '/dashboard/work/end': { ar: 'إنهاء الوردية', en: 'End Shift' },
  '/dashboard/work/manual-entry': { ar: 'الإدخال اليدوي للطلبات', en: 'Manual Orders Entry' },
  '/dashboard/odometer-audits': {
    ar: 'الموافقات وتدقيق العدادات',
    en: 'Approvals & Odometer Audits'
  },
  '/dashboard/identifiers': { ar: 'معرفات التطبيقات', en: 'App Identifiers' },
  '/dashboard/identifiers-target': { ar: 'تارجت المعرّفات (460)', en: 'Identifiers Target (460)' },

  // 2. التقارير
  '/dashboard/daily-report': { ar: 'التقرير التشغيلي اليومي', en: 'Daily Operations Report' },
  '/dashboard/reports': { ar: 'تقرير الورديات', en: 'Shift Reports' },
  '/dashboard/reports/keeta': { ar: 'تقرير كيتا', en: 'Keeta Report' },
  '/dashboard/reports/ninja': { ar: 'تقرير نينجا', en: 'Ninja Report' },
  '/dashboard/employee-orders': { ar: 'ملخص طلبات المناديب', en: 'Delegate Orders Summary' },
  '/dashboard/attendance': { ar: 'الحضور والانصراف', en: 'Attendance' },

  // 3. الأسطول
  '/dashboard/vehicles': { ar: 'المركبات', en: 'Vehicles' },
  '/dashboard/oil-dispense': { ar: 'صرف الزيوت', en: 'Oil Dispense' },
  '/dashboard/oil-setup': { ar: 'إعدادات الزيوت', en: 'Oil Settings' },
  '/dashboard/maintenance-requests': { ar: 'طلبات الصيانة', en: 'Maintenance Requests' },
  '/dashboard/inventory': { ar: 'المخزون وقطع الغيار', en: 'Inventory' },

  // 4. الموارد البشرية والمالية
  '/dashboard/employees': { ar: 'قائمة الموظفين', en: 'Employees' },
  '/dashboard/employees/new': { ar: 'إضافة موظف جديد', en: 'New Employee' },
  '/dashboard/employees/working': { ar: 'المندوبون في الوردية', en: 'Active Delegates' },
  '/dashboard/employees/finished': { ar: 'المنهون للوردية', en: 'Finished Delegates' },
  '/dashboard/employees/today': { ar: 'نشاط اليوم', en: 'Today Activity' },
  '/dashboard/leaves': { ar: 'الإجازات', en: 'Leaves' },
  '/dashboard/rewards': { ar: 'المكافآت الفورية', en: 'Instant Rewards' },
  '/dashboard/custody': { ar: 'العهد المالية', en: 'Custody Overview' },
  '/dashboard/custody/logs': { ar: 'سجل حركات العهد', en: 'Custody Logs' },
  '/dashboard/investigation': { ar: 'الطلبات والتحقيقات', en: 'Requests & Investigations' },
  '/dashboard/investigation/approvals': { ar: 'اعتماد الطلبات', en: 'Approvals' },
  '/dashboard/advances-disbursement': { ar: 'صرف السلف', en: 'Advance Disbursement' },
  '/dashboard/investigation/advance': { ar: 'طلب سلفة', en: 'Advance Request' },
  '/dashboard/investigation/internet_advance': { ar: 'سلفة إنترنت', en: 'Internet Advance' },
  '/dashboard/investigation/supervisor_report': { ar: 'محضر مشرف', en: 'Supervisor Report' },
  '/dashboard/investigation/absence': { ar: 'إشعار غياب', en: 'Absence Notice' },
  '/dashboard/investigation/custody': { ar: 'سند استلام عهدة', en: 'Custody Receipt' },
  '/dashboard/violations': { ar: 'المخالفات', en: 'Violations' },
  '/dashboard/penalties': { ar: 'الجزاءات والخصومات', en: 'Penalties' },
  '/dashboard/documents': { ar: 'المستندات الرسمية', en: 'Documents' },
  '/dashboard/bank-accounts': { ar: 'الحسابات البنكية', en: 'Bank Accounts' },

  // 5. النظام
  '/dashboard/tickets': { ar: 'تذاكر الدعم', en: 'Support Tickets' },
  '/dashboard/notifications': { ar: 'الإشعارات', en: 'Notifications' },
  '/dashboard/users': { ar: 'مستخدمو النظام', en: 'System Users' },
  '/dashboard/roles': { ar: 'الأدوار والصلاحيات', en: 'Roles & Permissions' },
  '/dashboard/settings': { ar: 'إعدادات النظام', en: 'System Settings' },
  '/dashboard/server-performance': { ar: 'أداء السيرفر', en: 'Server Performance' },
  '/dashboard/archive': { ar: 'الأرشيف والمحذوفات', en: 'Archive & Trash' },
  '/dashboard/audit-logs': { ar: 'سجل النشاط والتدقيق', en: 'Audit Logs' },
  '/dashboard/errors': { ar: 'سجل الأخطاء', en: 'Error Logs' },
  '/dashboard/profile': { ar: 'الملف الشخصي', en: 'Profile' }
};

/**
 * Parent group / accordion labels used in sidebar navigation.
 */
export const NAV_PARENT_TITLES: Record<string, PageTitleEntry> = {
  Reports: { ar: 'التقارير', en: 'Reports' },
  'Fleet Management': { ar: 'إدارة الأسطول', en: 'Fleet Management' },
  Employees: { ar: 'شؤون الموظفين', en: 'Staff' },
  Custody: { ar: 'العهد المالية', en: 'Custody' },
  Investigations: { ar: 'الطلبات والتحقيقات', en: 'Requests & Investigations' },
  Violations: { ar: 'المخالفات والجزاءات', en: 'Violations & Penalties' },
  'Documents & Banking': { ar: 'المستندات والبنوك', en: 'Documents & Banking' },
  Administration: { ar: 'إدارة النظام', en: 'Administration' }
};

export const NAV_GROUP_LABELS: Record<string, PageTitleEntry> = {
  التشغيل: { ar: 'التشغيل', en: 'Operations' },
  التقارير: { ar: 'التقارير', en: 'Reports' },
  الأسطول: { ar: 'الأسطول', en: 'Fleet' },
  'الموارد البشرية والمالية': { ar: 'الموارد البشرية والمالية', en: 'HR & Finance' },
  النظام: { ar: 'النظام', en: 'System' }
};

export function isOpsHostClient(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return !['localhost', '127.0.0.1', 'aams.kerd2sy.com'].includes(host);
}

export function normalizeDashboardPath(path: string): string {
  if (!path) return '/';
  if (path === '/dashboard') return '/';
  if (path.startsWith('/dashboard/')) return path.slice('/dashboard'.length);
  return path;
}

export function resolveDashboardHref(path: string): string {
  return isOpsHostClient() ? normalizeDashboardPath(path) : path;
}

export function getPageTitle(pathname: string, locale: Locale = 'ar', isOpsHost = false): string {
  const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (isOpsHost && cleanPath === '/') {
    return PAGE_TITLES['/dashboard'][locale];
  }
  const exact = PAGE_TITLES[cleanPath] ?? PAGE_TITLES[`/dashboard${cleanPath}`];
  if (exact) return exact[locale];

  const normalized = cleanPath.startsWith('/dashboard/') ? cleanPath : `/dashboard${cleanPath}`;

  if (/^\/dashboard\/employees\/[^/]+\/edit$/.test(normalized)) {
    return locale === 'en' ? 'Edit Employee' : 'تعديل بيانات الموظف';
  }
  if (/^\/dashboard\/employees\/[^/]+\/card$/.test(normalized)) {
    return locale === 'en' ? 'Employee Card' : 'بطاقة الموظف';
  }
  if (/^\/dashboard\/employees\/[^/]+$/.test(normalized)) {
    return locale === 'en' ? 'Employee Profile' : 'ملف الموظف';
  }
  if (/^\/dashboard\/documents\/[^/]+$/.test(normalized)) {
    return locale === 'en' ? 'Document Details' : 'تفاصيل المستند';
  }
  if (/^\/dashboard\/investigation\/[^/]+\/[^/]+$/.test(normalized)) {
    return locale === 'en' ? 'Request Details' : 'تفاصيل الطلب';
  }
  if (/^\/dashboard\/investigation\/[^/]+$/.test(normalized)) {
    return locale === 'en' ? 'Requests & Investigations' : 'الطلبات والتحقيقات';
  }
  if (/^\/dashboard\/profile\//.test(normalized)) {
    return locale === 'en' ? 'Profile' : 'الملف الشخصي';
  }
  if (/^\/doc\//.test(cleanPath)) {
    return locale === 'en' ? 'Document' : 'مستند';
  }

  return '';
}

export function getNavItemTitle(url: string, fallbackTitle: string, locale: Locale = 'ar'): string {
  if (url && url !== '#') {
    const byRoute = PAGE_TITLES[url];
    if (byRoute) return byRoute[locale];
  }
  const byParent = NAV_PARENT_TITLES[fallbackTitle];
  if (byParent) return byParent[locale];
  return fallbackTitle;
}

export function getNavGroupLabel(label: string, locale: Locale = 'ar'): string {
  return NAV_GROUP_LABELS[label]?.[locale] ?? label;
}
