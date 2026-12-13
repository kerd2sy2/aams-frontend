import { apiClient } from './axios';
import {
  TargetDashboardSummary,
  IdentifierPerformance,
  IdentifierDetails,
  DriverPerformance,
  TargetAlertItem,
  TargetSettings,
  ImportBatchItem
} from '@/types/target';

const LOCAL_STORAGE_KEY = 'aams_identifiers_overrides_v1';
const DAILY_STATS_KEY = 'aams_daily_reports_stats_v1';

const resolveMediaOrigin = (): string => {
  const base = String(apiClient.defaults.baseURL || 'https://api.kerd2sy.com/api/v1');
  return base.replace(/\/api\/v1\/?$/, '');
};

const formatIdentifierAvatar = (url?: string | null): string => {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  return `${resolveMediaOrigin()}/${trimmed.replace(/^\/+/, '')}`;
};

export interface DailyReportCaptainRecord {
  date: string; // YYYY-MM-DD
  app: 'NINJA' | 'KEETA';
  identifier: string;
  captainName?: string;
  deliveredOrders: number;
  totalOrders: number;
  onlineDurationStr?: string;
  delayedOrders?: number;
  punctualityRate?: number;
  avgDeliveryMinutes?: number;
  totalDistanceKm?: number;
}

export function getDailyReportsHistory(): DailyReportCaptainRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DAILY_STATS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveDailyReportsBatch(
  records: DailyReportCaptainRecord[],
  fileName?: string
): Promise<any> {
  if (!records.length) return;

  // 1. Save to Local Storage immediately
  if (typeof window !== 'undefined') {
    try {
      const existing = getDailyReportsHistory();
      const incomingKeys = new Set(records.map((r) => `${r.date}_${r.app}_${r.identifier}`));
      const retained = existing.filter(
        (e) => !incomingKeys.has(`${e.date}_${e.app}_${e.identifier}`)
      );
      const updated = [...retained, ...records];
      localStorage.setItem(DAILY_STATS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save daily reports to localStorage', e);
    }
  }

  // 2. Persist to PostgreSQL backend database via /admin/target/import/confirm
  try {
    const reportDate = records[0]?.date || new Date().toISOString().split('T')[0];
    const appName = records[0]?.app || 'NINJA';
    const resolvedFileName =
      fileName || `${appName}_Daily_Report_${reportDate.replace(/-/g, '')}.xlsx`;

    const rows = records.map((r, idx) => ({
      serial: String(idx + 1),
      identifier: r.identifier,
      app: r.app,
      driver_name: r.captainName || `كابتن ${r.identifier}`,
      ninja_orders: r.app === 'NINJA' ? r.deliveredOrders : 0,
      keeta_orders: r.app === 'KEETA' ? r.deliveredOrders : 0,
      toyo_orders: 0,
      total_orders: r.deliveredOrders,
      plate_number: '',
      notes: r.onlineDurationStr ? `ساعات الاتصال: ${r.onlineDurationStr}` : '',
      is_duplicate: false
    }));

    const res = await apiClient.post('/admin/target/import/confirm', {
      file_name: resolvedFileName,
      order_date: reportDate,
      deduplication_action: 'REPLACE_DUPLICATES',
      rows
    });

    return res.data;
  } catch (err) {
    console.warn('Backend database sync for daily report fallback to localStorage:', err);
  }
}

export interface LocalOverride {
  name_ar?: string;
  name_en?: string;
  avatar?: string;
  mobile?: string;
  national_id?: string;
  code?: string;
  ninja_id?: string;
  app_name?: string;
  is_blocked?: boolean;
  blocked_reason?: string;
  employee_id?: string | null;
  monthly_target?: number;
}

export function getLocalOverrides(): Record<string, LocalOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalOverride(idOrCode: string, override: Partial<LocalOverride>) {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalOverrides();
    current[idOrCode] = {
      ...(current[idOrCode] || {}),
      ...override
    };
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(current));
  } catch (e) {
    console.error('Failed to save identifier override locally', e);
  }
}

export const targetWebApi = {
  // 1. Dashboard Summary
  getDashboard: async (month?: string): Promise<TargetDashboardSummary> => {
    const url = month
      ? `/target/dashboard?month=${encodeURIComponent(month)}`
      : `/target/dashboard`;
    const res = await apiClient.get<TargetDashboardSummary>(url);
    return res.data;
  },

  // 2. Identifiers
  listIdentifiers: async (params?: {
    search?: string;
    status?: string;
    month?: string;
  }): Promise<IdentifierPerformance[]> => {
    const q = new URLSearchParams();
    if (params?.search) q.append('search', params.search);
    if (params?.status) q.append('status', params.status);
    if (params?.month) q.append('month', params.month);

    let backendList: IdentifierPerformance[] = [];
    try {
      const res = await apiClient.get<IdentifierPerformance[]>(
        `/target/identifiers?${q.toString()}`
      );
      backendList = Array.isArray(res.data) ? res.data : [];
    } catch {
      backendList = [];
    }

    // Use live PostgreSQL identifiers directly (fresh Ninja + Keeta with permanent photos)
    const combined: IdentifierPerformance[] = backendList.map((b: any) => {
      const accStatus = String(
        b.account_status || (b.is_active ? 'ACTIVE' : 'SUSPENDED_PERM')
      ).toUpperCase();
      const isBlocked =
        !b.is_active ||
        accStatus === 'BLOCKED' ||
        accStatus === 'SUSPENDED_PERM' ||
        accStatus === 'SUSPENDED_TEMP';
      const code = String(b.code || '').trim();
      const rawApp = String(b.app_name || '')
        .trim()
        .toUpperCase();
      const appUpper =
        rawApp.includes('KEETA') || rawApp.includes('كيتا')
          ? 'KEETA'
          : rawApp.includes('HUNGER') || rawApp.includes('هنجر') || rawApp.includes('هنقر')
            ? 'HUNGER'
            : rawApp.includes('TOYOU') || rawApp.includes('TOYO') || rawApp.includes('تو يو')
              ? 'TOYOU'
              : rawApp.includes('NINJA') || rawApp.includes('نينجا')
                ? 'NINJA'
                : rawApp || 'NINJA';

      return {
        ...b,
        id: String(b.id),
        name: b.name || code,
        name_ar: b.name || '',
        name_en: b.name_en || '',
        avatar: formatIdentifierAvatar(b.image_url || b.avatar),
        image_url: b.image_url || '',
        code,
        ninja_id: code,
        app_name: appUpper,
        account_status: accStatus,
        is_blocked: isBlocked,
        is_active: !isBlocked,
        blocked_reason: isBlocked ? (appUpper === 'KEETA' ? 'مقيّد' : 'موقوف') : '',
        monthly_target: b.monthly_target || 460
      } as IdentifierPerformance;
    });

    // Sort: PRIMARY first -> ACTIVE -> SUSPENDED_PERM
    const rankStatus = (item: any) => {
      const st = String(item.account_status || '').toUpperCase();
      if (st === 'PRIMARY') return 0;
      if (!item.is_blocked) return 1;
      return 2;
    };
    combined.sort((a, b) => rankStatus(a) - rankStatus(b));

    // Read uploaded daily reports stats (from Ninja & Keeta daily reports)
    const dailyHistory = getDailyReportsHistory();

    // Apply uploaded report stats to all live items
    const finalResult = combined.map((item) => {
      const identCode = String(item.code || item.ninja_id || '').trim();

      const captainDailyRecords = dailyHistory.filter(
        (d) => String(d.identifier).trim() === identCode
      );

      let totalReportDelivered = 0;
      let latestTodayDelivered = item.today_orders || 0;

      if (captainDailyRecords.length > 0) {
        totalReportDelivered = captainDailyRecords.reduce(
          (sum, r) => sum + (r.deliveredOrders || 0),
          0
        );
        captainDailyRecords.sort((a, b) => b.date.localeCompare(a.date));
        latestTodayDelivered = captainDailyRecords[0].deliveredOrders || 0;
      }

      const totalDelivered = Math.max(item.month_orders || 0, totalReportDelivered);
      const targetMonthly = item.monthly_target || 460;
      const achievementPercent = targetMonthly > 0 ? (totalDelivered / targetMonthly) * 100 : 0;

      return {
        ...item,
        monthly_target: targetMonthly,
        today_orders: latestTodayDelivered,
        month_orders: totalDelivered,
        achievement_percent: +achievementPercent.toFixed(1)
      };
    });

    return finalResult;
  },

  getIdentifierDetails: async (id: string, month?: string): Promise<IdentifierDetails> => {
    const url = month
      ? `/target/identifiers/${id}?month=${encodeURIComponent(month)}`
      : `/target/identifiers/${id}`;
    const res = await apiClient.get<IdentifierDetails>(url);
    return res.data;
  },

  createIdentifier: async (data: {
    name: string;
    name_ar?: string;
    name_en?: string;
    ninja_id?: string;
    national_id?: string;
    mobile?: string;
    code?: string;
    app_name?: string;
    image_url?: string;
    avatar?: string;
    employee_id?: string | null;
    monthly_target?: number;
    daily_target?: number;
    is_blocked?: boolean;
    blocked_reason?: string;
  }): Promise<IdentifierPerformance> => {
    const res = await apiClient.post<IdentifierPerformance>('/target/identifiers', data);
    return res.data;
  },

  updateIdentifier: async (
    id: string,
    data: {
      name?: string;
      name_ar?: string;
      name_en?: string;
      ninja_id?: string;
      national_id?: string;
      mobile?: string;
      code?: string;
      app_name?: string;
      image_url?: string;
      avatar?: string;
      employee_id?: string | null;
      monthly_target?: number;
      daily_target?: number;
      is_active?: boolean;
      is_blocked?: boolean;
      blocked_reason?: string;
    }
  ): Promise<IdentifierPerformance> => {
    saveLocalOverride(id, {
      name_ar: data.name_ar,
      name_en: data.name_en,
      is_blocked: data.is_blocked,
      blocked_reason: data.blocked_reason,
      employee_id: data.employee_id,
      monthly_target: data.monthly_target
    });

    try {
      const res = await apiClient.put<IdentifierPerformance>(`/target/identifiers/${id}`, data);
      return res.data;
    } catch {
      return {
        id,
        name: data.name_ar || data.name || '',
        name_ar: data.name_ar,
        name_en: data.name_en,
        is_blocked: data.is_blocked,
        blocked_reason: data.blocked_reason,
        employee_id: data.employee_id,
        monthly_target: data.monthly_target || 460,
        today_orders: 0,
        week_orders: 0,
        month_orders: 0,
        achievement_percent: 0,
        daily_average: 0,
        daily_required: 18,
        remaining_days: 30,
        status: 'ON_TRACK',
        projected_monthly_orders: 0,
        is_qualified: true,
        is_active: !data.is_blocked
      } as IdentifierPerformance;
    }
  },

  toggleBlockIdentifier: async (
    id: string,
    is_blocked: boolean,
    reason?: string,
    currentItem?: Partial<IdentifierPerformance>
  ): Promise<any> => {
    saveLocalOverride(id, {
      is_blocked,
      blocked_reason: reason
    });

    try {
      const res = await apiClient.patch(`/target/identifiers/${id}/block`, {
        is_blocked,
        is_active: !is_blocked,
        account_status: is_blocked ? 'SUSPENDED_PERM' : 'ACTIVE',
        reason
      });
      return res.data;
    } catch {
      const res = await apiClient.put(`/target/identifiers/${id}`, {
        name: currentItem?.name_ar || currentItem?.name || undefined,
        code: currentItem?.code || currentItem?.ninja_id || undefined,
        app_name: currentItem?.app_name || undefined,
        image_url:
          (currentItem as { image_url?: string } | undefined)?.image_url ||
          currentItem?.avatar ||
          undefined,
        monthly_target: currentItem?.monthly_target || undefined,
        is_blocked,
        is_active: !is_blocked,
        account_status: is_blocked ? 'SUSPENDED_PERM' : 'ACTIVE',
        blocked_reason: reason
      });
      return res.data;
    }
  },

  linkIdentifierToEmployee: async (
    identifierId: string,
    employeeId: string | null,
    mode: 'replace' | 'add' | 'remove' = 'replace'
  ): Promise<{ success: boolean; message?: string }> => {
    if (mode === 'replace') {
      saveLocalOverride(identifierId, {
        employee_id: employeeId
      });
    }

    const res = await apiClient.patch(`/target/identifiers/${identifierId}/link-employee`, {
      employee_id: employeeId,
      mode
    });
    return res.data;
  },

  // 3. Drivers
  listDrivers: async (params?: {
    search?: string;
    month?: string;
  }): Promise<DriverPerformance[]> => {
    const q = new URLSearchParams();
    if (params?.search) q.append('search', params.search);
    if (params?.month) q.append('month', params.month);

    const res = await apiClient.get<DriverPerformance[]>(`/target/drivers?${q.toString()}`);
    return Array.isArray(res.data) ? res.data : [];
  },

  // 4. Alerts
  listAlerts: async (params?: {
    date?: string;
    unresolved_only?: boolean;
  }): Promise<TargetAlertItem[]> => {
    const q = new URLSearchParams();
    if (params?.date) q.append('date', params.date);
    if (params?.unresolved_only) q.append('unresolved_only', 'true');

    const res = await apiClient.get<TargetAlertItem[]>(`/target/alerts?${q.toString()}`);
    return Array.isArray(res.data) ? res.data : [];
  },

  resolveAlert: async (id: string): Promise<any> => {
    const res = await apiClient.patch(`/target/alerts/${id}/resolve`);
    return res.data;
  },

  // 5. Settings
  getTargetSettings: async (): Promise<TargetSettings> => {
    const res = await apiClient.get<TargetSettings>('/target/settings');
    return res.data;
  },

  updateTargetSettings: async (settings: TargetSettings): Promise<any> => {
    const res = await apiClient.put('/target/settings', settings);
    return res.data;
  },

  // 6. Batches & Daily Sheets
  listBatches: async (): Promise<ImportBatchItem[]> => {
    const res = await apiClient.get<ImportBatchItem[]>('/target/batches');
    return Array.isArray(res.data) ? res.data : [];
  },

  deleteBatch: async (id: string): Promise<any> => {
    const res = await apiClient.delete(`/target/batches/${id}`);
    return res.data;
  },

  deleteSheetByDate: async (orderDate: string): Promise<any> => {
    const res = await apiClient.delete(`/target/batches/date/${orderDate}`);
    return res.data;
  }
};
