export type AppFilterKey = 'ALL' | 'KEETA' | 'NINJA' | 'HUNGER' | 'TOYOU';

export interface AppMeta {
  key: Exclude<AppFilterKey, 'ALL'> | 'OTHER';
  valueForForm: string;
  label: string;
  logo: string;
  badgeCls: string;
  fallbackChar: string;
}

export function normalizeAppCategory(
  appName?: string | null
): Exclude<AppFilterKey, 'ALL'> | 'OTHER' {
  const raw = String(appName || '').trim();
  const upper = raw.toUpperCase();
  if (upper.includes('KEETA') || raw.includes('كيتا')) return 'KEETA';
  if (upper.includes('NINJA') || raw.includes('نينجا')) return 'NINJA';
  if (upper.includes('HUNGER') || raw.includes('هنجر') || raw.includes('هنقر')) return 'HUNGER';
  if (upper.includes('TOYOU') || upper.includes('TOYO') || raw.includes('تو يو')) return 'TOYOU';
  return 'OTHER';
}

export function getAppMeta(appName?: string | null): AppMeta {
  const key = normalizeAppCategory(appName);
  if (key === 'KEETA') {
    return {
      key,
      valueForForm: 'keeta',
      label: 'كيتا',
      logo: '/keeta.png',
      badgeCls: 'border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10',
      fallbackChar: 'ك'
    };
  }
  if (key === 'HUNGER') {
    return {
      key,
      valueForForm: 'hungerstation',
      label: 'هنقرستيشن',
      logo: '/hungerstation.png',
      badgeCls: 'border-yellow-500/40 text-yellow-700 dark:text-yellow-300 bg-yellow-500/10',
      fallbackChar: 'هـ'
    };
  }
  if (key === 'TOYOU') {
    return {
      key,
      valueForForm: 'toyou',
      label: 'تو يو',
      logo: '/toyou.png',
      badgeCls: 'border-sky-500/40 text-sky-700 dark:text-sky-300 bg-sky-500/10',
      fallbackChar: 'ت'
    };
  }
  if (key === 'NINJA') {
    return {
      key,
      valueForForm: 'ninja',
      label: 'نينجا',
      logo: '/ninja.png',
      badgeCls: 'border-purple-500/40 text-purple-700 dark:text-purple-300 bg-purple-500/10',
      fallbackChar: 'ن'
    };
  }
  const clean = String(appName || '').trim();
  return {
    key: 'OTHER',
    valueForForm: clean.toLowerCase() || 'ninja',
    label: clean || 'تطبيق',
    logo: '/app-icon.png',
    badgeCls: 'border-border text-muted-foreground bg-muted/40',
    fallbackChar: 'ت'
  };
}
