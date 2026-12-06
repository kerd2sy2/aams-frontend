'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { ArchiveStats } from '@/types/aams';
import { ARCHIVE_CATEGORIES } from './archive-constants';

interface ArchiveStatsCardsProps {
  stats: ArchiveStats;
  activeTab: string;
  onSelectTab: (tab: string) => void;
}

export function ArchiveStatsCards({ stats, activeTab, onSelectTab }: ArchiveStatsCardsProps) {
  return (
    <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3'>
      {ARCHIVE_CATEGORIES.map((cat) => {
        const Icon = cat.icon;
        const isActive = activeTab === cat.key;
        return (
          <Card
            key={cat.key}
            onClick={() => onSelectTab(cat.key)}
            className={cn(
              'cursor-pointer transition-all hover:shadow-md border',
              isActive ? cat.activeCardClass : 'bg-card'
            )}
          >
            <CardContent className='p-4 space-y-2'>
              <div className='flex items-center justify-between'>
                <span className='text-xs font-bold text-muted-foreground'>{cat.cardLabel}</span>
                <div className={cn('p-1.5 rounded-lg', cat.iconBoxClass)}>
                  <Icon className='size-4' />
                </div>
              </div>
              <div className='text-2xl font-black text-foreground'>{cat.getCount(stats)}</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
