import { apiClient } from './axios';
import type { Employee } from '@/types/aams';

export type ScratchRewardStatus = 'PENDING' | 'SCRATCHED' | 'PAID';

export interface ScratchReward {
  id: string;
  branch_id?: string | null;
  employee_id: string;
  employee?: Employee | null;
  employee_name: string;
  amount: number;
  title: string;
  note?: string;
  status: ScratchRewardStatus;
  created_by_admin_id?: string | null;
  created_by_name?: string;
  scratched_at?: string | null;
  paid_by_admin_id?: string | null;
  paid_by_name?: string;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
}

export const rewardsApi = {
  list: async (params?: { status?: string; search?: string }) => {
    const res = await apiClient.get<{ data: ScratchReward[]; total: number }>('/rewards', {
      params
    });
    return res.data;
  },
  createBatch: async (payload: {
    employee_ids: string[];
    amount: number;
    title?: string;
    note?: string;
  }) => {
    const res = await apiClient.post<{ data: ScratchReward[]; count: number }>(
      '/rewards',
      payload
    );
    return res.data;
  },
  confirmPayout: async (id: string) => {
    const res = await apiClient.post<{ data: ScratchReward }>(`/rewards/${id}/confirm-payout`);
    return res.data;
  },
  remove: async (id: string) => {
    const res = await apiClient.delete<{ message: string }>(`/rewards/${id}`);
    return res.data;
  }
};
