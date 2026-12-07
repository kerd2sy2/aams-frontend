import { apiClient } from '../axios';

export type IdentifierTargetStatus = 'ACHIEVED' | 'ON_TRACK' | 'NEEDS_DOUBLE' | 'AT_RISK';

export interface IdentifierDriverShare {
  employee_id: string;
  name: string;
  phone?: string;
  key_number?: string;
  image_url?: string;
  orders: number;
  shifts: number;
  active_days: number;
  avg_per_day: number;
  share_pct: number;
  last_shift_date?: string;
}

export interface RecommendedPartner {
  employee_id: string;
  name: string;
  phone?: string;
  key_number?: string;
  image_url?: string;
  avg_per_day: number;
  month_orders: number;
  source_reason: 'ACHIEVED_ACCOUNT' | 'FREE_DRIVER' | 'AT_RISK_ACCOUNT' | string;
  source_reason_label: string;
  current_identifier_code?: string;
  combined_daily_avg: number;
  estimated_days_to_target: number;
  can_reach_target: boolean;
  recommendation_text: string;
}

export interface IdentifierMonthlyTargetItem {
  identifier_id: string;
  name: string;
  code: string;
  app_name: string;
  branch: string;
  image_url?: string;
  is_blocked: boolean;
  monthly_target: number;
  total_orders: number;
  remaining_orders: number;
  progress_pct: number;
  total_shifts: number;
  active_days: number;
  drivers_count: number;
  has_multiple_drivers: boolean;
  current_daily_avg: number;
  required_daily_avg: number;
  projected_orders: number;
  status: IdentifierTargetStatus;
  status_label: string;
  action_advice: string;
  primary_driver_name?: string;
  primary_driver_image?: string;
  drivers: IdentifierDriverShare[];
  recommended_partners?: RecommendedPartner[];
}

export interface MonthlyTargetSummary {
  month: string;
  target: number;
  working_days?: number;
  single_cap: number;
  double_cap: number;
  days_in_month: number;
  elapsed_days: number;
  remaining_days: number;
  total_identifiers: number;
  achieved_count: number;
  on_track_count: number;
  needs_double_count: number;
  at_risk_count: number;
  multi_driver_count: number;
  total_orders: number;
}

export interface MonthlyTargetResponse {
  summary: MonthlyTargetSummary;
  identifiers: IdentifierMonthlyTargetItem[];
}

export function resolveTargetMediaUrl(url?: string | null): string {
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
  const base = String(apiClient.defaults.baseURL || 'https://api.kerd2sy.com/api/v1');
  const origin = base.replace(/\/api\/v1\/?$/, '');
  return `${origin}/${trimmed.replace(/^\/+/, '')}`;
}

export async function fetchIdentifiersMonthlyTarget(params?: {
  month?: string;
  target?: number;
  workingDays?: number;
  singleCap?: number;
  doubleCap?: number;
}): Promise<MonthlyTargetResponse> {
  const query = new URLSearchParams();
  if (params?.month) query.set('month', params.month);
  if (params?.target) query.set('target', String(params.target));
  if (params?.workingDays) query.set('working_days', String(params.workingDays));
  if (params?.singleCap) query.set('single_cap', String(params.singleCap));
  if (params?.doubleCap) query.set('double_cap', String(params.doubleCap));
  query.set('_t', String(Date.now()));

  const { data } = await apiClient.get<MonthlyTargetResponse>(
    `/target/identifiers/monthly-target?${query.toString()}`
  );
  return data;
}
