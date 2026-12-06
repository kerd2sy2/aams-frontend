export const PENALTY_STATUS_LABELS: Record<
  string,
  {
    label: string;
    variant: 'default' | 'secondary' | 'destructive' | 'outline';
    className?: string;
  }
> = {
  RECORDED: { label: 'مسجل', variant: 'secondary' },
  PARTIAL: {
    label: 'مخصوم جزئياً',
    variant: 'outline',
    className: 'border-amber-500 text-amber-700 bg-amber-50 dark:bg-amber-950/30 font-semibold'
  },
  DEDUCTED: { label: 'تم الخصم بالكامل', variant: 'default' },
  DISPUTED: { label: 'معترض عليه', variant: 'outline' },
  PAID: { label: 'مسدد بالكامل', variant: 'default' }
};

export const PENALTY_REASONS = [
  'تأخير عن الدوام',
  'غياب بدون إذن',
  'عدم الالتزام بالزي الرسمي',
  'تلف أو فقدان عهدة',
  'إهمال في العمل أو تسليم الطلبات',
  'مخالفة تعليمات المشرف',
  'سوء التعامل مع العميل',
  'جزاء إداري عام',
  'خصم مالي مباشر',
  'جزاء آخر'
];
