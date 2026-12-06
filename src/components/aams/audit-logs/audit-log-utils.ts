import { Icons, type Icon } from '@/components/icons';

export function getActionColor(action: string): {
  icon: Icon;
  iconBg: string;
  iconFg: string;
  gradient: string;
} {
  const a = action.toLowerCase();
  if (a.includes('login') || a.includes('دخول')) {
    return {
      icon: Icons.login,
      iconBg: 'bg-emerald-100 dark:bg-emerald-950/50',
      iconFg: 'text-emerald-600 dark:text-emerald-400',
      gradient: 'from-emerald-500 to-teal-600'
    };
  }
  if (a.includes('delete') || a.includes('حذف') || a.includes('مسح')) {
    return {
      icon: Icons.trash,
      iconBg: 'bg-rose-100 dark:bg-rose-950/50',
      iconFg: 'text-rose-600 dark:text-rose-400',
      gradient: 'from-rose-500 to-pink-600'
    };
  }
  if (a.includes('create') || a.includes('add') || a.includes('إضافة')) {
    return {
      icon: Icons.plusCircle,
      iconBg: 'bg-blue-100 dark:bg-blue-950/50',
      iconFg: 'text-blue-600 dark:text-blue-400',
      gradient: 'from-blue-500 to-indigo-600'
    };
  }
  if (a.includes('update') || a.includes('edit') || a.includes('تعديل')) {
    return {
      icon: Icons.edit,
      iconBg: 'bg-amber-100 dark:bg-amber-950/50',
      iconFg: 'text-amber-600 dark:text-amber-400',
      gradient: 'from-amber-500 to-orange-600'
    };
  }
  return {
    icon: Icons.fileText,
    iconBg: 'bg-slate-100 dark:bg-slate-800',
    iconFg: 'text-slate-500 dark:text-slate-400',
    gradient: 'from-slate-400 to-slate-600'
  };
}
