import React from 'react';
import {
  Users,
  Bike,
  Building2,
  FileText,
  Clock,
  Layers,
  Calendar,
  AlertCircle,
  MessageSquare,
  Wrench
} from 'lucide-react';
import type { ArchiveStats } from '@/types/aams';

export interface ArchiveTypeConfig {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  badgeClass: string;
}

export const TYPE_CONFIG: Record<string, ArchiveTypeConfig> = {
  employees: {
    label: 'المناديب والموظفين',
    icon: Users,
    color: 'text-blue-600 dark:text-blue-400',
    badgeClass:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800'
  },
  vehicles: {
    label: 'المركبات والدبابات',
    icon: Bike,
    color: 'text-amber-600 dark:text-amber-400',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
  },
  branches: {
    label: 'الفروع التشغيلية',
    icon: Building2,
    color: 'text-indigo-600 dark:text-indigo-400',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800'
  },
  documents: {
    label: 'المستندات والرخص',
    icon: FileText,
    color: 'text-emerald-600 dark:text-emerald-400',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
  },
  work_sessions: {
    label: 'شفتات وجلسات العمل',
    icon: Clock,
    color: 'text-purple-600 dark:text-purple-400',
    badgeClass:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800'
  },
  leave_requests: {
    label: 'طلبات الإجازات',
    icon: Calendar,
    color: 'text-teal-600 dark:text-teal-400',
    badgeClass:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800'
  },
  maintenance: {
    label: 'طلبات الصيانة',
    icon: Wrench,
    color: 'text-orange-600 dark:text-orange-400',
    badgeClass:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800'
  },
  violations: {
    label: 'المخالفات المرورية',
    icon: AlertCircle,
    color: 'text-rose-600 dark:text-rose-400',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
  },
  tickets: {
    label: 'تذاكر الدعم',
    icon: MessageSquare,
    color: 'text-cyan-600 dark:text-cyan-400',
    badgeClass:
      'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800'
  }
};

export interface ArchiveCategoryMeta {
  key: string;
  cardLabel: string;
  tabLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  activeCardClass: string;
  iconBoxClass: string;
  tabIconClass: string;
  getCount: (stats: ArchiveStats) => number;
}

export const ARCHIVE_CATEGORIES: ArchiveCategoryMeta[] = [
  {
    key: 'all',
    cardLabel: 'الإجمالي',
    tabLabel: 'الكل',
    icon: Layers,
    activeCardClass: 'border-primary ring-2 ring-primary/20 bg-primary/5',
    iconBoxClass: 'bg-primary/10 text-primary',
    tabIconClass: '',
    getCount: (s) => s.grand_total
  },
  {
    key: 'employees',
    cardLabel: 'المناديب',
    tabLabel: 'المناديب',
    icon: Users,
    activeCardClass: 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-500/5',
    iconBoxClass: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50',
    tabIconClass: 'text-blue-500',
    getCount: (s) => s.total_employees
  },
  {
    key: 'vehicles',
    cardLabel: 'المركبات',
    tabLabel: 'المركبات',
    icon: Bike,
    activeCardClass: 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-500/5',
    iconBoxClass: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50',
    tabIconClass: 'text-amber-500',
    getCount: (s) => s.total_vehicles
  },
  {
    key: 'branches',
    cardLabel: 'الفروع',
    tabLabel: 'الفروع',
    icon: Building2,
    activeCardClass: 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-500/5',
    iconBoxClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50',
    tabIconClass: 'text-indigo-500',
    getCount: (s) => s.total_branches
  },
  {
    key: 'documents',
    cardLabel: 'المستندات',
    tabLabel: 'المستندات',
    icon: FileText,
    activeCardClass: 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-500/5',
    iconBoxClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50',
    tabIconClass: 'text-emerald-500',
    getCount: (s) => s.total_documents
  },
  {
    key: 'leave_requests',
    cardLabel: 'الإجازات',
    tabLabel: 'الإجازات',
    icon: Calendar,
    activeCardClass: 'border-teal-500 ring-2 ring-teal-500/20 bg-teal-500/5',
    iconBoxClass: 'bg-teal-50 text-teal-600 dark:bg-teal-950/50',
    tabIconClass: 'text-teal-500',
    getCount: (s) => s.total_leaves || 0
  },
  {
    key: 'work_sessions',
    cardLabel: 'الشفتات',
    tabLabel: 'الشفتات',
    icon: Clock,
    activeCardClass: 'border-purple-500 ring-2 ring-purple-500/20 bg-purple-500/5',
    iconBoxClass: 'bg-purple-50 text-purple-600 dark:bg-purple-950/50',
    tabIconClass: 'text-purple-500',
    getCount: (s) => s.total_work_sessions
  },
  {
    key: 'maintenance',
    cardLabel: 'الصيانة',
    tabLabel: 'الصيانة',
    icon: Wrench,
    activeCardClass: 'border-orange-500 ring-2 ring-orange-500/20 bg-orange-500/5',
    iconBoxClass: 'bg-orange-50 text-orange-600 dark:bg-orange-950/50',
    tabIconClass: 'text-orange-500',
    getCount: (s) => s.total_maintenance || 0
  },
  {
    key: 'violations',
    cardLabel: 'المخالفات',
    tabLabel: 'المخالفات',
    icon: AlertCircle,
    activeCardClass: 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-500/5',
    iconBoxClass: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50',
    tabIconClass: 'text-rose-500',
    getCount: (s) => s.total_violations || 0
  },
  {
    key: 'tickets',
    cardLabel: 'التذاكر',
    tabLabel: 'التذاكر',
    icon: MessageSquare,
    activeCardClass: 'border-cyan-500 ring-2 ring-cyan-500/20 bg-cyan-500/5',
    iconBoxClass: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/50',
    tabIconClass: 'text-cyan-500',
    getCount: (s) => s.total_tickets || 0
  }
];
