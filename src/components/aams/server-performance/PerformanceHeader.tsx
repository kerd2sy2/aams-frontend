'use client';

import { Button } from '@/components/ui/button';
import { Activity, Clock, Copy, RefreshCw, Zap } from 'lucide-react';
import { AUTO_REFRESH_OPTIONS } from './types';

interface PerformanceHeaderProps {
  autoRefreshInterval: number;
  onAutoRefreshChange: (val: number) => void;
  refreshing: boolean;
  onManualRefresh: () => void;
  testingPing: boolean;
  onRunPingTest: () => void;
  canCopyReport: boolean;
  onCopyReport: () => void;
}

export function PerformanceHeader({
  autoRefreshInterval,
  onAutoRefreshChange,
  refreshing,
  onManualRefresh,
  testingPing,
  onRunPingTest,
  canCopyReport,
  onCopyReport
}: PerformanceHeaderProps) {
  return (
    <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4'>
      <div>
        <div className='flex items-center gap-3'>
          <div className='p-2.5 rounded-xl bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400'>
            <Activity className='h-6 w-6' />
          </div>
          <div>
            <h1 className='text-2xl font-black tracking-tight text-foreground'>
              أداء وحالة السيرفر
            </h1>
            <p className='text-sm text-muted-foreground'>
              مراقبة حية فورية لموارد المعالج، الذاكرة، مجمع اتصالات قاعدة البيانات، وسرعة الاستجابة
            </p>
          </div>
        </div>
      </div>

      <div className='flex flex-wrap items-center gap-2'>
        <div className='flex items-center gap-1.5 bg-muted/60 p-1 rounded-lg border text-xs'>
          <Clock className='h-3.5 w-3.5 text-muted-foreground ml-1' />
          <span className='text-muted-foreground font-medium'>تحديث:</span>
          {AUTO_REFRESH_OPTIONS.map((opt) => (
            <button
              key={opt.val}
              onClick={() => onAutoRefreshChange(opt.val)}
              className={`px-2 py-1 rounded font-bold transition-all ${
                autoRefreshInterval === opt.val
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <Button
          variant='outline'
          size='sm'
          onClick={onManualRefresh}
          disabled={refreshing}
          className='gap-1.5'
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          تحديث الآن
        </Button>

        <Button
          variant='outline'
          size='sm'
          onClick={onRunPingTest}
          disabled={testingPing}
          className='gap-1.5'
        >
          <Zap className={`h-4 w-4 text-amber-500 ${testingPing ? 'animate-pulse' : ''}`} />
          فحص السرعة
        </Button>

        <Button
          variant='outline'
          size='sm'
          onClick={onCopyReport}
          disabled={!canCopyReport}
          className='gap-1.5'
        >
          <Copy className='h-4 w-4' />
          نسخ التقرير
        </Button>
      </div>
    </div>
  );
}
