import type { ScratchRewardStatus } from '@/lib/aams/rewards-api';

export const BANKNOTE_DENOMINATIONS = [5, 10, 20, 100, 200, 500] as const;

export function getBanknoteSrc(val: number): string | null {
  const rounded = Math.round(Number(val || 0));
  if ((BANKNOTE_DENOMINATIONS as readonly number[]).includes(rounded)) {
    return `/banknote/${rounded}.png`;
  }
  return null;
}

export const REWARD_STATUS_META: Record<
  ScratchRewardStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: 'بانتظار الخربشة',
    badgeClass: 'bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300'
  },
  SCRATCHED: {
    label: 'تم الكشف — جاهز للصرف',
    badgeClass: 'bg-[#e15200]/15 text-[#e15200] hover:bg-[#e15200]/15 dark:text-[#ff8d4c]'
  },
  PAID: {
    label: 'تم الصرف',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
  }
};
