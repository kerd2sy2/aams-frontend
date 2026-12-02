'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';

const ROUTE_LABELS_AR: Array<[string, string]> = [
  ['/dashboard/employees', 'الموظفين'],
  ['/dashboard/identifiers', 'المعرفات'],
  ['/dashboard/daily-report', 'التقرير اليومي'],
  ['/dashboard/reports', 'كشف الشفتات'],
  ['/dashboard/employee-orders', 'طلبات المناديب'],
  ['/dashboard/attendance', 'الحضور والغياب'],
  ['/dashboard/odometer-audits', 'الموافقات'],
  ['/dashboard/work/manual-entry', 'إدخال طلبات'],
  ['/dashboard/work', 'البدء والإنهاء'],
  ['/dashboard/vehicles', 'المركبات'],
  ['/dashboard/fuel-logs', 'سجلات الوقود'],
  ['/dashboard/oil-dispense', 'صرف الزيت'],
  ['/dashboard/oil-setup', 'إعدادات الزيت'],
  ['/dashboard/maintenance-requests', 'طلبات الصيانة'],
  ['/dashboard/inventory', 'المخزون'],
  ['/dashboard/custody/logs', 'سجل العهدة'],
  ['/dashboard/custody', 'العُهد المالية'],
  ['/dashboard/advances-disbursement', 'صرف السلف'],
  ['/dashboard/investigation', 'التحقيقات والموافقات'],
  ['/dashboard/leaves', 'الإجازات'],
  ['/dashboard/violations', 'المخالفات'],
  ['/dashboard/penalties', 'الجزاءات'],
  ['/dashboard/documents', 'المستندات'],
  ['/dashboard/bank-accounts', 'الحسابات البنكية'],
  ['/dashboard/tickets', 'تذاكر الدعم'],
  ['/dashboard/broadcast-notifications', 'الإشعارات'],
  ['/dashboard/users', 'المستخدمين'],
  ['/dashboard/roles', 'الأدوار والصلاحيات'],
  ['/dashboard/audit-logs', 'سجل التدقيق'],
  ['/dashboard/archive', 'الأرشيف'],
  ['/dashboard/errors', 'سجل الأخطاء'],
  ['/dashboard/work', 'الورديات']
];

function getRouteLabel(pathname: string): string {
  for (const [prefix, label] of ROUTE_LABELS_AR) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return label;
    }
  }
  return 'لوحة التحكم';
}

interface DashboardSearchContextValue {
  query: string;
  setQuery: React.Dispatch<React.SetStateAction<string>>;
  pageLabel: string;
  placeholder: string;
  hasPageSearch: boolean;
  registerPageSearch: (customPlaceholder?: string) => () => void;
}

const DashboardSearchContext = React.createContext<DashboardSearchContextValue | null>(null);

export function DashboardSearchProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [query, setQuery] = React.useState('');
  const [customPlaceholder, setCustomPlaceholder] = React.useState<string | null>(null);
  const [hasPageSearch, setHasPageSearch] = React.useState(false);

  // Automatically clear search query whenever navigating to another page
  React.useEffect(() => {
    setQuery('');
  }, [pathname]);

  const registerPageSearch = React.useCallback((placeholder?: string) => {
    setHasPageSearch(true);
    setCustomPlaceholder(placeholder || null);
    return () => {
      setHasPageSearch(false);
      setCustomPlaceholder(null);
    };
  }, []);

  const pageLabel = React.useMemo(() => getRouteLabel(pathname), [pathname]);
  const placeholder = customPlaceholder || `ابحث في ${pageLabel}...`;

  const value = React.useMemo<DashboardSearchContextValue>(
    () => ({
      query,
      setQuery,
      pageLabel,
      placeholder,
      hasPageSearch,
      registerPageSearch
    }),
    [query, pageLabel, placeholder, hasPageSearch, registerPageSearch]
  );

  return (
    <DashboardSearchContext.Provider value={value}>{children}</DashboardSearchContext.Provider>
  );
}

export function useDashboardSearch() {
  const ctx = React.useContext(DashboardSearchContext);
  if (!ctx) {
    return {
      query: '',
      setQuery: (() => {}) as React.Dispatch<React.SetStateAction<string>>,
      pageLabel: 'لوحة التحكم',
      placeholder: 'بحث...',
      hasPageSearch: false,
      registerPageSearch: () => () => {}
    };
  }
  return ctx;
}

/**
 * Connect any dashboard page directly to the Smart Header Search bar.
 * Removes the need for duplicate search inputs inside the page body.
 */
export function usePageSearch(customPlaceholder?: string) {
  const { query, setQuery, registerPageSearch } = useDashboardSearch();

  React.useEffect(() => {
    return registerPageSearch(customPlaceholder);
  }, [registerPageSearch, customPlaceholder]);

  return [query, setQuery] as const;
}
