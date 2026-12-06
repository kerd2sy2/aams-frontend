export interface ViolationStatusMeta {
  label: string;
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
  className?: string;
}

export const STATUS_LABELS: Record<string, ViolationStatusMeta> = {
  RECORDED: { label: 'مسجلة', variant: 'secondary' },
  PARTIAL: {
    label: 'مخصومة جزئياً',
    variant: 'outline',
    className: 'border-amber-500 text-amber-700 bg-amber-50 dark:bg-amber-950/30 font-semibold'
  },
  DEDUCTED: { label: 'تم الخصم بالكامل', variant: 'default' },
  DISPUTED: { label: 'معترض عليها', variant: 'outline' },
  PAID: { label: 'مسددة بالكامل', variant: 'default' }
};

export const VIOLATION_REASONS = [
  { value: 'تجاوز سرعة', label: 'تجاوز سرعة' },
  { value: 'قطع إشارة', label: 'قطع إشارة' },
  { value: 'عدم ارتداء الخوذة الواقية', label: 'عدم ارتداء الخوذة الواقية' },
  { value: 'عدم ارتداء حزام الأمان', label: 'عدم ارتداء حزام الأمان' },
  { value: 'استخدام الجوال أثناء القيادة', label: 'استخدام الجوال أثناء القيادة' },
  { value: 'عكس اتجاه السير', label: 'عكس اتجاه السير' },
  { value: 'وقوف ممنوع', label: 'وقوف ممنوع' },
  { value: 'عدم حمل رخصة قيادة', label: 'عدم حمل رخصة قيادة' },
  { value: 'تأخير عن الدوام', label: 'تأخير عن الدوام (جزاء)' },
  { value: 'عدم الالتزام بالزي الرسمي', label: 'عدم الالتزام بالزي الرسمي (جزاء)' },
  { value: 'تلف أو فقدان عهدة', label: 'تلف أو فقدان عهدة (خصم)' },
  { value: 'جزاء إداري', label: 'جزاء إداري عام' },
  { value: 'خصم مباشر', label: 'خصم مالي مباشر' },
  { value: 'مخالفة أخرى', label: 'مخالفة أخرى' }
] as const;
